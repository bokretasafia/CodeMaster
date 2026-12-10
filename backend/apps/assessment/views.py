from django.db import transaction
from rest_framework import serializers
from rest_framework.exceptions import NotFound
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.ai import generators, offline
from apps.courses.models import Chapter, Course
from apps.learning import services
from apps.learning.gamification import award_xp
from apps.learning.models import ChapterState
from .models import Quiz, QuizAttempt

WEIGHT = {"Beginner": 1, "Intermediate": 2, "Advanced": 3}
TEXT_Q = {"kind": "text", "concept": 0, "level": "Beginner", "question": "In your own words: what is the difference between a compiler and an interpreter?",
          "keywords": ["translate", "line", "machine", "whole", "run", "execute", "source", "binary", "before"], "min_hits": 2,
          "explanation": "A compiler translates the whole program to machine code before it runs; an interpreter executes the source code line by line."}


def level_from_pct(p):
    return "Beginner" if p < 40 else "Intermediate" if p < 75 else "Advanced"


def build_placement(course):
    qs = generators.quiz(course, 8, "(placement test covering variables, control flow, loops, functions, collections, OOP and error handling)",
                         "Mix: 3 Beginner, 3 Intermediate, 2 Advanced. At least 2 questions must show a short code snippet and ask for its output.")
    source = "ai"
    if not qs:
        qs, source = offline.quiz_questions(course, [0, 1, 2, 3, 4, 5, 6, 8]), "template"
    return qs + [TEXT_Q], source


def build_chapter_quiz(chapter):
    qs = generators.quiz(chapter.course, 5, f'(chapter "{chapter.title}": {", ".join(chapter.topics)})', "Mix: 2 Beginner, 2 Intermediate, 1 Advanced.")
    source = "ai"
    if not qs:
        qs, source = offline.chapter_quiz(chapter.course, chapter.concept_key), "template"
    return qs[:5], source


def public_quiz(quiz):
    out = []
    for i, q in enumerate(quiz.questions):
        item = {"index": i, "kind": q["kind"], "question": q["question"], "level": q.get("level", "Beginner")}
        if q["kind"] == "mcq":
            item.update(options=q["options"], code=q.get("code") or "", language=q.get("language", ""))
        out.append(item)
    return out


class PlacementView(APIView):
    def get(self, request):
        course = Course.objects.filter(slug=request.query_params.get("course")).first()
        if not course:
            raise serializers.ValidationError({"course": "Choose a course."})
        quiz = Quiz.objects.filter(course=course, kind="placement").order_by("-id").first()
        if not quiz:
            qs, source = build_placement(course)
            with transaction.atomic():
                quiz = Quiz.objects.create(course=course, kind="placement", questions=qs, source=source)
        return Response({"id": quiz.id, "title": f"{course.name} placement quiz", "course": {"slug": course.slug, "name": course.name},
                         "questions": public_quiz(quiz)})


class ChapterQuizView(APIView):
    def get(self, request, chapter_id):
        ch = Chapter.objects.select_related("course").filter(pk=chapter_id).first()
        if not ch:
            raise NotFound("Chapter not found.")
        quiz = Quiz.objects.filter(chapter=ch, kind="chapter").order_by("-id").first()
        if not quiz:
            qs, source = build_chapter_quiz(ch)
            quiz = Quiz.objects.create(course=ch.course, chapter=ch, kind="chapter", questions=qs, source=source)
        last = QuizAttempt.objects.filter(user=request.user, quiz=quiz).first()
        return Response({"id": quiz.id, "title": f"{ch.title} — chapter quiz", "chapter": {"id": ch.id, "title": ch.title, "course_slug": ch.course.slug},
                         "questions": public_quiz(quiz), "last_score": last.score if last else None})


class SubmitQuizView(APIView):
    throttle_scope = "ai"

    def post(self, request, pk):
        quiz = Quiz.objects.select_related("course", "chapter").filter(pk=pk).first()
        if not quiz:
            raise NotFound("Quiz not found.")
        answers = request.data.get("answers")
        if not isinstance(answers, list) or len(answers) != len(quiz.questions):
            raise serializers.ValidationError({"answers": f"Provide {len(quiz.questions)} answers (use null to skip)."})
        got = tot = 0
        review, missed = [], []
        for q, a in zip(quiz.questions, answers):
            w = WEIGHT.get(q.get("level", "Beginner"), 1)
            if q["kind"] == "mcq":
                ok = a == q["correct_index"]
            else:
                text = str(a or "").lower()
                ok = sum(1 for k in q["keywords"] if k in text) >= q.get("min_hits", 2)
            tot += w
            got += w * ok
            if not ok:
                missed.append(q.get("concept", 0))
            item = {"question": q["question"], "correct": ok, "explanation": q.get("explanation", ""), "level": q.get("level")}
            if q["kind"] == "mcq":
                item.update(chosen=a, correct_index=q["correct_index"], options=q["options"])
            review.append(item)
        pct = round(100 * got / tot) if tot else 0
        level = level_from_pct(pct)
        user = request.user
        QuizAttempt.objects.create(user=user, quiz=quiz, score=pct, level_result=level, answers=answers)
        extra = {}
        gained = {"xp": 0, "badges": []}
        first = QuizAttempt.objects.filter(user=user, quiz=quiz).count() == 1
        if quiz.kind == "placement":
            user.programming_level = level
            user.placement_completed = True
            user.save(update_fields=["programming_level", "placement_completed"])
            sk = services.skill_for(user, quiz.course)
            sk.ability = round(0.1 + 0.8 * pct / 100, 3)
            sk.save()
            weak = sorted(set(m for m in missed if isinstance(m, int)))
            start_order = (weak[0] + 1) if weak and level != "Advanced" else (1 if level == "Beginner" else 3 if level == "Intermediate" else 6)
            start = quiz.course.chapters.filter(order__gte=start_order).first() or quiz.course.chapters.first()
            extra = {"recommended_chapter_id": start.id if start else None, "recommended_chapter_title": start.title if start else None,
                     "course_slug": quiz.course.slug, "level_updated": True}
        else:
            st, _ = ChapterState.objects.get_or_create(user=user, chapter=quiz.chapter)
            st.quiz_best = max(st.quiz_best or 0, pct)
            st.quiz_level = level
            st.save()
            extra = {"chapter_level": level,
                     "message": {"Beginner": "We'll start from the fundamentals and add extra guidance.",
                                 "Intermediate": "Great base! Exercises are set to a medium difficulty.",
                                 "Advanced": "Excellent! Exercises are set to a challenging level."}[level]}
        if first:
            gained = award_xp(user, 10 if quiz.kind == "chapter" else 20, "quiz", quiz.id)
        return Response({"score": pct, "level": level, "correct": sum(1 for r in review if r["correct"]), "total": len(review), "review": review,
                         "xp_gained": gained["xp"], "new_badges": gained["badges"], **extra})


class AssessmentStatusView(APIView):
    def get(self, request):
        out = []
        for c in Course.objects.filter(is_published=True):
            a = QuizAttempt.objects.filter(user=request.user, quiz__course=c, quiz__kind="placement").first()
            out.append({"course_slug": c.slug, "course": c.name, "done": bool(a), "score": a.score if a else None, "level": a.level_result if a else None})
        return Response({"placement_completed": request.user.placement_completed, "courses": out})
