from django.db import IntegrityError, transaction
from django.utils.text import slugify
from rest_framework import serializers
from rest_framework.exceptions import NotFound
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.ai import generators, offline, prompts as P
from apps.ai.client import AIUnavailable, gemini
from apps.exercises.generation import exercises_for_user
from apps.exercises.models import Exercise, Submission
from apps.exercises.views import IsMentor
from apps.learning import services
from apps.learning.gamification import award_xp
from apps.learning.models import Certificate, ChapterState
from .models import Chapter, ChapterContent, Course, Favorite, Resource, RevisionNote


def course_dict(c, pm_all, fav_ids, cert_ids, skills):
    chapters = list(c.chapters.all())
    sk = skills.get(c.id)
    return {"id": c.id, "slug": c.slug, "name": c.name, "description": c.description, "color": c.color, "language": c.runner_language,
            "chapters_count": len(chapters), "est_hours": c.est_hours, "progress": services.course_percent(pm_all, chapters),
            "is_favorite": c.id in fav_ids, "has_certificate": c.id in cert_ids, "skill_level": sk.level if sk else None}


def _ctx(user, courses):
    from apps.learning.models import UserSkill
    chapters = [ch for c in courses for ch in c.chapters.all()]
    return (services.progress_map(user, chapters),
            set(Favorite.objects.filter(user=user, course__isnull=False).values_list("course_id", flat=True)),
            set(Certificate.objects.filter(user=user).values_list("course_id", flat=True)),
            {s.course_id: s for s in UserSkill.objects.filter(user=user)})


class CourseListView(APIView):
    def get(self, request):
        qs = Course.objects.filter(is_published=True).prefetch_related("chapters")
        if request.query_params.get("q"):
            qs = qs.filter(name__icontains=request.query_params["q"])
        courses = list(qs)
        ctx = _ctx(request.user, courses)
        data = [course_dict(c, *ctx) for c in courses]
        if request.query_params.get("favorites") == "1":
            data = [d for d in data if d["is_favorite"]]
        return Response(data)


class CourseDetailView(APIView):
    def get(self, request, slug):
        c = Course.objects.filter(slug=slug, is_published=True).prefetch_related("chapters").first()
        if not c:
            raise NotFound("Course not found.")
        ctx = _ctx(request.user, [c])
        pm = ctx[0]
        data = course_dict(c, *ctx)
        resume = services.next_chapter(request.user, c)
        started = any(pm[ch.id]["percent"] > 0 or pm[ch.id]["last_visited"] for ch in c.chapters.all())
        data.update(
            chapters=[{"id": ch.id, "order": ch.order, "title": ch.title, "summary": ch.summary, **{k: pm[ch.id][k] for k in ("percent", "completed", "total", "lecture_done", "level")}}
                      for ch in c.chapters.all()],
            resume_chapter_id=resume.id if resume else None, started=started,
            resources=[{"slug": r.slug, "title": r.title} for r in c.resources.all()[:4]])
        return Response(data)


class CourseFavoriteView(APIView):
    def post(self, request, slug):
        c = Course.objects.filter(slug=slug).first()
        if not c:
            raise NotFound("Course not found.")
        fav = Favorite.objects.filter(user=request.user, course=c)
        if fav.exists():
            fav.delete()
            return Response({"is_favorite": False})
        Favorite.objects.create(user=request.user, course=c)
        return Response({"is_favorite": True})


class ChapterSaveView(APIView):
    def post(self, request, pk):
        ch = Chapter.objects.filter(pk=pk).first()
        if not ch:
            raise NotFound("Chapter not found.")
        fav = Favorite.objects.filter(user=request.user, chapter=ch)
        if fav.exists():
            fav.delete()
            return Response({"is_saved": False})
        Favorite.objects.create(user=request.user, chapter=ch)
        return Response({"is_saved": True})


class FavoritesView(APIView):
    def get(self, request):
        favs = Favorite.objects.filter(user=request.user).select_related("course", "chapter__course")
        courses = [f.course for f in favs if f.course]
        chapters = [f.chapter for f in favs if f.chapter]
        pm = services.progress_map(request.user, chapters)
        return Response({"courses": [{"slug": c.slug, "name": c.name} for c in courses],
                         "chapters": [{"id": ch.id, "title": ch.title, "course": ch.course.name, "course_slug": ch.course.slug, "percent": pm[ch.id]["percent"]} for ch in chapters]})


def get_chapter(pk):
    ch = Chapter.objects.select_related("course").filter(pk=pk, course__is_published=True).first()
    if not ch:
        raise NotFound("Chapter not found.")
    return ch


class ChapterDetailView(APIView):
    def get(self, request, pk):
        ch = get_chapter(pk)
        st = services.mark_visited(request.user, ch)
        pm = services.progress_map(request.user, [ch])[ch.id]
        sib = list(ch.course.chapters.values_list("id", flat=True))
        i = sib.index(ch.id)
        return Response({"id": ch.id, "order": ch.order, "title": ch.title, "summary": ch.summary, "topics": ch.topics,
                         "course": {"id": ch.course.id, "slug": ch.course.slug, "name": ch.course.name, "language": ch.course.runner_language},
                         "prev_id": sib[i - 1] if i > 0 else None, "next_id": sib[i + 1] if i < len(sib) - 1 else None,
                         "progress": pm, "is_saved": Favorite.objects.filter(user=request.user, chapter=ch).exists(),
                         "quiz_taken": st.quiz_best is not None})


class LectureView(APIView):
    def get(self, request, pk):
        ch = get_chapter(pk)
        user = request.user
        level = services.effective_level(user, ch)
        english = "simple" if user.english_level == "Beginner" else "standard"
        obj = ChapterContent.objects.filter(chapter=ch, level=level, english=english).first()
        if not obj:
            text = generators.lecture(ch, level, user.english_level)
            source = "ai"
            if not text:
                text, source = offline.lecture_markdown(ch, level, english), "template"
            try:
                with transaction.atomic():
                    obj = ChapterContent.objects.create(chapter=ch, level=level, english=english, markdown=text, source=source)
            except IntegrityError:
                obj = ChapterContent.objects.get(chapter=ch, level=level, english=english)
        services.mark_visited(user, ch)
        st = ChapterState.objects.filter(user=user, chapter=ch).first()
        return Response({"markdown": obj.markdown, "source": obj.source, "level": level, "english": english,
                         "lecture_done": bool(st and st.lecture_done), "title": ch.title, "course_slug": ch.course.slug})


class LectureCompleteView(APIView):
    def post(self, request, pk):
        ch = get_chapter(pk)
        st, _ = ChapterState.objects.get_or_create(user=request.user, chapter=ch)
        gained = {"xp": 0, "badges": []}
        if not st.lecture_done:
            st.lecture_done = True
            st.save(update_fields=["lecture_done"])
            gained = award_xp(request.user, 5, "lecture", ch.id)
        return Response({"lecture_done": True, "xp_gained": gained["xp"], "new_badges": gained["badges"],
                         "progress": services.progress_map(request.user, [ch])[ch.id]})


class RevisionView(APIView):
    def get(self, request, pk):
        ch = get_chapter(pk)
        note = RevisionNote.objects.filter(chapter=ch).first()
        if not note:
            d, source = generators.revision(ch), "ai"
            if not d:
                d, source = offline.revision_note(ch), "template"
            try:
                with transaction.atomic():
                    note = RevisionNote.objects.create(chapter=ch, summary_md=d["summary_md"], key_concepts=d["key_concepts"], snippets=d["snippets"], source=source)
            except IntegrityError:
                note = RevisionNote.objects.get(chapter=ch)
        exs = list(exercises_for_user(request.user, ch))
        best = dict(Submission.objects.filter(user=request.user, exercise__in=exs).values_list("exercise_id", "score"))
        exs.sort(key=lambda e: best.get(e.id, -1))   # weakest / untouched first
        return Response({"chapter": {"id": ch.id, "title": ch.title, "course": ch.course.name}, "summary_md": note.summary_md,
                         "key_concepts": note.key_concepts, "snippets": note.snippets, "source": note.source,
                         "related": {"exercises": [{"id": e.id, "name": e.name, "type": e.type, "best_score": best.get(e.id)} for e in exs[:5]],
                                     "resources": [{"slug": r.slug, "title": r.title} for r in ch.course.resources.all()[:3]]}})


# ---------------------------------------------------------------- resources (articles)
class ResourceSerializer(serializers.ModelSerializer):
    course_slug = serializers.SerializerMethodField()

    class Meta:
        model = Resource
        fields = ["slug", "title", "summary", "tags", "author", "reading_minutes", "course_slug", "created_at"]

    def get_course_slug(self, o):
        return o.course.slug if o.course_id else None


class ResourceListView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        qs = Resource.objects.select_related("course")
        q = request.query_params
        if q.get("q"):
            qs = qs.filter(title__icontains=q["q"]) | qs.filter(summary__icontains=q["q"])
        if q.get("course"):
            qs = qs.filter(course__slug=q["course"])
        data = ResourceSerializer(qs.distinct(), many=True).data
        if q.get("tag"):
            data = [d for d in data if q["tag"] in d["tags"]]
        return Response(data)


class ResourceDetailView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request, slug):
        r = Resource.objects.filter(slug=slug).select_related("course").first()
        if not r:
            raise NotFound("Article not found.")
        return Response({**ResourceSerializer(r).data, "body_md": r.body_md})


class ResourceCreateView(APIView):
    permission_classes = [IsMentor]

    def post(self, request):
        d = request.data
        title = str(d.get("title", "")).strip()
        body = str(d.get("body_md", "")).strip()
        if not title:
            raise serializers.ValidationError({"title": "Title required."})
        if not body and d.get("generate"):
            try:
                body = gemini.generate(P.ARTICLE.format(title=title), temperature=0.6, max_tokens=2500, kind="article")
            except AIUnavailable:
                raise serializers.ValidationError("AI is unavailable right now; write the article body manually.")
        if len(body) < 50:
            raise serializers.ValidationError({"body_md": "Article body is too short."})
        slug, n = slugify(title)[:60] or "article", 1
        base = slug
        while Resource.objects.filter(slug=slug).exists():
            n += 1
            slug = f"{base}-{n}"
        course = Course.objects.filter(slug=d.get("course_slug")).first()
        r = Resource.objects.create(slug=slug, title=title, summary=str(d.get("summary") or body[:200]).replace("#", "")[:300], body_md=body, course=course,
                                    tags=d.get("tags") if isinstance(d.get("tags"), list) else [], author=request.user.username,
                                    reading_minutes=max(1, len(body.split()) // 200))
        return Response(ResourceSerializer(r).data, status=201)
