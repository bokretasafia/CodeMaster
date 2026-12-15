import datetime as dt
from collections import defaultdict

from django.conf import settings
from django.db.models import Avg, Count, Max, Q, Sum
from django.db.models.functions import TruncDate
from django.utils import timezone
from rest_framework import serializers
from rest_framework.exceptions import NotFound
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.ai import generators
from apps.core.constants import TYPE_LABELS
from apps.courses.models import Chapter, Course, Resource
from apps.exercises.models import Exercise, Submission
from apps.exercises.views import IsMentor
from . import services
from .gamification import BADGES, award_xp, xp_today
from .models import Certificate, Challenge, UserBadge, UserSkill, XPEvent
from .paths import PATHS


# ------------------------------------------------------------------ weak areas / recommendations
def weak_chapters(user, limit=3):
    rows = (Submission.objects.filter(user=user).values("exercise__chapter").annotate(avg=Avg("score"), n=Count("id")).filter(n__gte=1).order_by("avg"))
    ids = [r["exercise__chapter"] for r in rows if r["avg"] < 75][:limit]
    chapters = {c.id: c for c in Chapter.objects.filter(id__in=ids).select_related("course")}
    avg = {r["exercise__chapter"]: round(r["avg"]) for r in rows}
    return [(chapters[i], avg[i]) for i in ids if i in chapters]


def recommendations(user):
    recs = []
    if not user.placement_completed:
        recs.append({"kind": "placement", "title": "Take the placement quiz", "subtitle": "Find your level and get a personalised start.", "link": "/assessment"})
    course = user.preferred_course or Course.objects.filter(is_published=True).first()
    if course:
        ch = services.next_chapter(user, course)
        if ch:
            pm = services.progress_map(user, [ch])[ch.id]
            recs.append({"kind": "continue", "title": f"Continue: {ch.title}", "subtitle": f"{course.name}, {pm['percent']}% complete", "link": f"/courses/{course.slug}/{ch.id}"})
            if pm["quiz_best"] is None:
                recs.append({"kind": "quiz", "title": "Take the chapter quiz", "subtitle": "A 5-question check tunes the difficulty for you.", "link": f"/courses/{course.slug}/{ch.id}/quiz"})
    for ch, avg in weak_chapters(user, 1):
        recs.append({"kind": "weak", "title": f"Strengthen: {ch.title}", "subtitle": f"Your average there is {avg}%. Review the notes, then retry.", "link": f"/courses/{ch.course.slug}/{ch.id}/revision"})
    today = timezone.localdate().isoformat()
    ch_open = Challenge.objects.filter(user=user, kind="daily", period_key=today, completed=False).first()
    recs.append({"kind": "challenge", "title": "Today's challenge" + (" is waiting" if ch_open else ""), "subtitle": "Earn bonus XP and keep your streak alive.", "link": "/challenges"})
    if user.last_activity_date == timezone.localdate() - dt.timedelta(days=1) and user.current_streak:
        recs.insert(0, {"kind": "streak", "title": f"Keep your {user.current_streak}-day streak!", "subtitle": "Do any exercise today.", "link": "/challenges"})
    return recs[:5]


def rank_of(user, scope="all"):
    if scope == "weekly":
        since = timezone.now() - dt.timedelta(days=7)
        mine = XPEvent.objects.filter(user=user, created_at__gte=since).aggregate(s=Sum("amount"))["s"] or 0
        higher = (XPEvent.objects.filter(created_at__gte=since).values("user").annotate(s=Sum("amount")).filter(s__gt=mine).count())
        return higher + 1, mine
    if scope == "streak":
        return User.objects.filter(current_streak__gt=user.current_streak).count() + 1, user.current_streak
    return User.objects.filter(xp__gt=user.xp).count() + 1, user.xp


# ------------------------------------------------------------------ dashboard
class DashboardView(APIView):
    def get(self, request):
        user = request.user
        courses = list(Course.objects.filter(is_published=True).prefetch_related("chapters"))
        chapters = [c for co in courses for c in co.chapters.all()]
        pm = services.progress_map(user, chapters)
        skills = {s.course_id: s for s in UserSkill.objects.filter(user=user)}
        rank, _ = rank_of(user, "all")
        badges = list(UserBadge.objects.filter(user=user).values_list("code", flat=True))
        return Response({
            "user": {"username": user.username, "xp": user.xp, "streak": user.current_streak, "longest_streak": user.longest_streak, "level": user.programming_level,
                     "xp_today": xp_today(user), "daily_goal": user.daily_xp_goal, "rank": rank, "placement_completed": user.placement_completed},
            "courses": [{"slug": c.slug, "name": c.name, "color": c.color, "language": c.runner_language,
                         "progress": services.course_percent(pm, c.chapters.all()), "skill_level": skills[c.id].level if c.id in skills else None,
                         "chapters": [{"id": ch.id, "order": ch.order, "title": ch.title, "percent": pm[ch.id]["percent"]} for ch in c.chapters.all()]} for c in courses],
            "recommendations": recommendations(user),
            "badges": [{"code": b, "name": BADGES[b][0], "icon": BADGES[b][2]} for b in badges if b in BADGES][-6:],
        })


# ------------------------------------------------------------------ progress report
class ProgressReportView(APIView):
    def get(self, request):
        user = request.user
        subs = Submission.objects.filter(user=user)
        courses = list(Course.objects.filter(is_published=True).prefetch_related("chapters"))
        chapters = [c for co in courses for c in co.chapters.all()]
        pm = services.progress_map(user, chapters)
        ch_avg = {r["exercise__chapter"]: round(r["a"]) for r in subs.values("exercise__chapter").annotate(a=Avg("score"))}
        skills = {s.course_id: s for s in UserSkill.objects.filter(user=user)}
        per_course = [{"slug": c.slug, "name": c.name, "progress": services.course_percent(pm, c.chapters.all()),
                       "skill_level": skills[c.id].level if c.id in skills else None, "ability": round(skills[c.id].ability * 100) if c.id in skills else None,
                       "chapters": [{"id": ch.id, "title": ch.title, "percent": pm[ch.id]["percent"], "avg_score": ch_avg.get(ch.id), "quiz_best": pm[ch.id]["quiz_best"]}
                                    for ch in c.chapters.all()]} for c in courses]
        by_type = [{"type": r["exercise__type"], "label": TYPE_LABELS.get(r["exercise__type"]), "attempts": r["n"], "avg_score": round(r["a"]),
                    "pass_rate": round(100 * r["p"] / r["n"])} for r in subs.values("exercise__type").annotate(n=Count("id"), a=Avg("score"), p=Count("id", filter=Q(passed=True)))]
        since = timezone.now() - dt.timedelta(days=29)
        xp_by_day = {r["d"]: r["s"] for r in XPEvent.objects.filter(user=user, created_at__gte=since).annotate(d=TruncDate("created_at")).values("d").annotate(s=Sum("amount"))}
        sub_by_day = {r["d"]: (r["n"], r["a"]) for r in subs.filter(created_at__gte=since).annotate(d=TruncDate("created_at")).values("d").annotate(n=Count("id"), a=Avg("score"))}
        today = timezone.localdate()
        timeline = []
        for i in range(29, -1, -1):
            d = today - dt.timedelta(days=i)
            n, a = sub_by_day.get(d, (0, None))
            timeline.append({"date": d.isoformat(), "xp": xp_by_day.get(d, 0), "submissions": n, "avg_score": round(a) if a is not None else None})
        passed_ex = subs.filter(passed=True).values("exercise").distinct().count()
        first_pass = subs.filter(passed=True, attempt_no=1).count()
        attempts_to_pass = subs.filter(passed=True).values("exercise").annotate(m=Min_attempt()).values_list("m", flat=True)
        att = list(attempts_to_pass)
        secs = subs.exclude(seconds_spent__isnull=True).aggregate(a=Avg("seconds_spent"), s=Sum("seconds_spent"))
        my_avg = subs.aggregate(a=Avg("score"))["a"]
        all_avg = Submission.objects.aggregate(a=Avg("score"))["a"]
        total_users = User.objects.count()
        below = User.objects.filter(xp__lt=user.xp).count()
        rank, _ = rank_of(user, "all")
        weak = [{"chapter_id": c.id, "title": c.title, "course": c.course.name, "avg_score": a} for c, a in weak_chapters(user, 5)]
        earned = {b.code: b.earned_at for b in UserBadge.objects.filter(user=user)}
        return Response({
            "totals": {"xp": user.xp, "streak": user.current_streak, "longest_streak": user.longest_streak, "exercises_completed": passed_ex, "attempts": subs.count(),
                       "avg_score": round(my_avg) if my_avg is not None else None, "chapters_completed": sum(1 for v in pm.values() if v["percent"] >= 100),
                       "minutes_spent": round((secs["s"] or 0) / 60)},
            "per_course": per_course, "by_type": by_type, "timeline": timeline,
            "efficiency": {"first_try_pass_rate": round(100 * first_pass / max(passed_ex, 1)) if passed_ex else None,
                           "avg_attempts_to_pass": round(sum(att) / len(att), 1) if att else None, "avg_seconds_per_attempt": round(secs["a"]) if secs["a"] else None},
            "benchmark": {"your_avg_score": round(my_avg) if my_avg is not None else None, "community_avg_score": round(all_avg) if all_avg is not None else None,
                          "xp_percentile": round(100 * below / total_users) if total_users else 0, "rank": rank, "learners": total_users},
            "weak_areas": weak,
            "badges": [{"code": k, "name": v[0], "description": v[1], "icon": v[2], "earned_at": earned.get(k)} for k, v in BADGES.items()],
            "certificates": [{"course": c.course.name, "code": str(c.code), "issued_at": c.issued_at} for c in Certificate.objects.filter(user=user).select_related("course")],
        })


def Min_attempt():
    from django.db.models import Min
    return Min("attempt_no")


# ------------------------------------------------------------------ leaderboard
class LeaderboardView(APIView):
    def get(self, request):
        scope = request.query_params.get("scope", "weekly")
        if scope not in ("weekly", "all", "streak"):
            scope = "weekly"
        if scope == "weekly":
            since = timezone.now() - dt.timedelta(days=7)
            rows = list(XPEvent.objects.filter(created_at__gte=since).values("user").annotate(v=Sum("amount")).order_by("-v")[:20])
            users = User.objects.in_bulk([r["user"] for r in rows])
            entries = [(users[r["user"]], r["v"]) for r in rows if r["user"] in users]
        elif scope == "all":
            entries = [(u, u.xp) for u in User.objects.filter(xp__gt=0).order_by("-xp")[:20]]
        else:
            entries = [(u, u.current_streak) for u in User.objects.filter(current_streak__gt=0).order_by("-current_streak", "-xp")[:20]]
        rank, value = rank_of(request.user, scope)
        return Response({"scope": scope, "entries": [{"rank": i + 1, "username": u.username, "value": v, "streak": u.current_streak, "level": u.programming_level,
                                                      "avatar": request.build_absolute_uri(p) if (p := u.avatar_url_path()) else None, "is_me": u.id == request.user.id}
                                                     for i, (u, v) in enumerate(entries)],
                         "me": {"rank": rank, "value": value, "streak": request.user.current_streak, "longest_streak": request.user.longest_streak}})


# ------------------------------------------------------------------ learning path
class LearningPathView(APIView):
    def get(self, request):
        user = request.user
        goal = request.query_params.get("goal") or user.goal
        if goal not in PATHS:
            goal = "beginner_to_advanced"
        from apps.collab.models import PairRoom
        from apps.interview.models import InterviewSession
        from apps.sandbox.models import Snippet
        used = {"snippets": Snippet.objects.filter(user=user).exists(), "interview": InterviewSession.objects.filter(user=user, status="finished").exists(),
                "optimizer": False, "debugger": False, "http": False, "sql": False, "challenges": Challenge.objects.filter(user=user, completed=True).exists()}
        courses = {c.slug: c for c in Course.objects.prefetch_related("chapters")}
        steps, current_set = [], False
        for i, s in enumerate(PATHS[goal]):
            step = dict(s, index=i)
            if s["kind"] == "chapters":
                c = courses.get(s["course"])
                chs = [ch for ch in (c.chapters.all() if c else []) if s["from"] <= ch.order <= s["to"]]
                pm = services.progress_map(user, chs) if chs else {}
                pct = round(sum(pm[ch.id]["percent"] for ch in chs) / len(chs)) if chs else 0
                first_open = next((ch for ch in chs if pm[ch.id]["percent"] < 100), chs[0] if chs else None)
                step.update(progress=pct, course_name=c.name if c else s["course"], link=f"/courses/{s['course']}/{first_open.id}" if first_open else f"/courses/{s['course']}",
                            done=pct >= 80)
            elif s["kind"] == "article":
                step.update(progress=0, done=False, link=f"/resources/{s['slug']}")
            else:
                done = bool(used.get(s.get("uses")))
                step.update(progress=100 if done else 0, done=done, link=s["path"])
            step["status"] = "done" if step["done"] else ("current" if not current_set else "upcoming")
            current_set = current_set or not step["done"]
            steps.append(step)
        done_n = sum(1 for s in steps if s["done"])
        hint = None
        if user.programming_level in ("Intermediate", "Advanced") and steps and steps[0]["status"] == "current":
            hint = f"Your level is {user.programming_level}: you can skim the first step and take its chapter quizzes to skip ahead."
        return Response({"goal": goal, "goals": [{"key": k, "label": l} for k, l in User.GOALS], "steps": steps, "progress": round(100 * done_n / len(steps)), "hint": hint})

    def post(self, request):
        goal = request.data.get("goal")
        if goal not in PATHS:
            raise serializers.ValidationError({"goal": "Unknown goal."})
        request.user.goal = goal
        request.user.save(update_fields=["goal"])
        return Response({"goal": goal})


# ------------------------------------------------------------------ personalised challenges
def _challenge_dict(c, best):
    e = c.exercise
    return {"id": c.id, "kind": c.kind, "exercise_id": e.id, "name": e.name, "type": e.type, "difficulty": e.difficulty, "reason": c.reason, "bonus_xp": c.bonus_xp,
            "completed": c.completed, "best_score": best.get(e.id), "chapter_id": e.chapter_id, "course": e.chapter.course.name}


def _pick_existing(user, chapter, n=1, exclude=()):
    from apps.exercises.generation import exercises_for_user
    exs = list(exercises_for_user(user, chapter).exclude(id__in=list(exclude)))
    best = dict(Submission.objects.filter(user=user, exercise__in=exs).values_list("exercise_id").annotate(b=Max("score")))
    exs.sort(key=lambda e: (best.get(e.id, -1) >= settings.PASS_SCORE, best.get(e.id, -1), -e.difficulty))
    return exs[:n]


def _target_chapter(user):
    weak = weak_chapters(user, 1)
    if weak:
        return weak[0][0], f"Your average in “{weak[0][0].title}” is {weak[0][1]}%"
    course = user.preferred_course or Course.objects.filter(is_published=True).first()
    ch = services.next_chapter(user, course) if course else None
    return ch, "Based on where you are in your course"


def ensure_challenges(user):
    today = timezone.localdate()
    dkey, wkey = today.isoformat(), f"{today.isocalendar()[0]}-W{today.isocalendar()[1]:02d}"
    if not Challenge.objects.filter(user=user, kind="daily", period_key=dkey).exists():
        ch, why = _target_chapter(user)
        if ch:
            ex = None
            sk = services.skill_for(user, ch.course)
            diff = max(1, min(5, round(1 + 4 * sk.ability)))
            gen = generators.challenge(ch.course, ", ".join(ch.topics[:2]), user.get_goal_display(), diff)
            if gen:
                ex = Exercise.objects.create(chapter=ch, name=gen["name"], type="write_code", difficulty=gen["difficulty"], description=gen["description"], hints=gen["hints"],
                                             payload=gen["payload"], explanation=gen["explanation"], origin="challenge", for_user=user, verified=gen.get("verified", False))
                why += ". Generated by AI for you"
            else:
                picks = _pick_existing(user, ch, 1)
                ex = picks[0] if picks else None
            if ex:
                Challenge.objects.create(user=user, kind="daily", period_key=dkey, exercise=ex, reason=why, bonus_xp=20)
    if not Challenge.objects.filter(user=user, kind="weekly", period_key=wkey).exists():
        used = set(Challenge.objects.filter(user=user, period_key=dkey).values_list("exercise_id", flat=True))
        for ch, avg in (weak_chapters(user, 3) or [(_target_chapter(user)[0], None)]):
            if not ch:
                continue
            for ex in _pick_existing(user, ch, 1, used):
                used.add(ex.id)
                Challenge.objects.create(user=user, kind="weekly", period_key=wkey, exercise=ex, bonus_xp=40,
                                         reason=f"Weak spot: {ch.title}" + (f" ({avg}%)" if avg is not None else ""))
    return dkey, wkey


class ChallengesView(APIView):
    def get(self, request):
        dkey, wkey = ensure_challenges(request.user)
        qs = Challenge.objects.filter(user=request.user).filter(Q(kind="daily", period_key=dkey) | Q(kind="weekly", period_key=wkey)).select_related("exercise__chapter__course")
        best = dict(Submission.objects.filter(user=request.user, exercise__in=[c.exercise for c in qs]).values_list("exercise_id").annotate(b=Max("score")))
        return Response({"daily": [_challenge_dict(c, best) for c in qs if c.kind == "daily"], "weekly": [_challenge_dict(c, best) for c in qs if c.kind == "weekly"],
                         "completed_total": Challenge.objects.filter(user=request.user, completed=True).count()})


class NewChallengeView(APIView):
    throttle_scope = "ai"

    def post(self, request):
        dkey, _ = ensure_challenges(request.user)
        if Challenge.objects.filter(user=request.user, kind="daily", period_key=dkey).count() >= 3:
            raise serializers.ValidationError("You already have 3 challenges for today. Come back tomorrow!")
        ch, why = _target_chapter(request.user)
        if not ch:
            raise serializers.ValidationError("Start a course first.")
        sk = services.skill_for(request.user, ch.course)
        diff = max(1, min(5, round(1 + 4 * sk.ability) + 1))
        gen = generators.challenge(ch.course, ", ".join(ch.topics[:2]), request.user.get_goal_display(), diff)
        if gen:
            ex = Exercise.objects.create(chapter=ch, name=gen["name"], type="write_code", difficulty=gen["difficulty"], description=gen["description"], hints=gen["hints"],
                                         payload=gen["payload"], explanation=gen["explanation"], origin="challenge", for_user=request.user, verified=gen.get("verified", False))
            why += ". Generated by AI for you"
        else:
            used = set(Challenge.objects.filter(user=request.user).values_list("exercise_id", flat=True))
            picks = _pick_existing(request.user, ch, 1, used)
            if not picks:
                raise serializers.ValidationError("No new challenge is available right now.")
            ex = picks[0]
        c = Challenge.objects.create(user=request.user, kind="daily", period_key=dkey, exercise=ex, reason=why, bonus_xp=15)
        return Response(_challenge_dict(c, {}), status=201)


# ------------------------------------------------------------------ certificates
def eligibility(user, course):
    chapters = list(course.chapters.all())
    pm = services.progress_map(user, chapters)
    pct = services.course_percent(pm, chapters)
    low = [c.title for c in chapters if pm[c.id]["percent"] < 60]
    return pct, low, pct >= 90 and not low


class CertificatesView(APIView):
    def get(self, request):
        return Response([{"course": c.course.name, "slug": c.course.slug, "code": str(c.code), "score": c.score, "issued_at": c.issued_at, "holder": request.user.username}
                         for c in Certificate.objects.filter(user=request.user).select_related("course")])


class ClaimCertificateView(APIView):
    def post(self, request, slug):
        course = Course.objects.filter(slug=slug).prefetch_related("chapters").first()
        if not course:
            raise NotFound("Course not found.")
        pct, low, ok = eligibility(request.user, course)
        if not ok:
            raise serializers.ValidationError(f"Complete at least 90% of the course with every chapter above 60% to earn the certificate (you are at {pct}%)."
                                              + (f" Chapters to finish: {', '.join(low[:3])}." if low else ""))
        cert, created = Certificate.objects.get_or_create(user=request.user, course=course, defaults={"score": pct})
        out = {"code": str(cert.code), "course": course.name, "score": cert.score, "issued_at": cert.issued_at, "holder": request.user.username, "new": created}
        if created:
            g = award_xp(request.user, 100, "certificate", course.id)
            out.update(xp_gained=g["xp"], new_badges=g["badges"])
        return Response(out, status=201 if created else 200)


class CertificateEligibilityView(APIView):
    def get(self, request, slug):
        course = Course.objects.filter(slug=slug).prefetch_related("chapters").first()
        if not course:
            raise NotFound("Course not found.")
        pct, low, ok = eligibility(request.user, course)
        return Response({"percent": pct, "eligible": ok, "chapters_below_60": low})


class VerifyCertificateView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request, code):
        try:
            cert = Certificate.objects.select_related("user", "course").get(code=code)
        except (Certificate.DoesNotExist, ValueError, Exception):
            raise NotFound("Certificate not found.")
        return Response({"valid": True, "holder": cert.user.username, "course": cert.course.name, "score": cert.score, "issued_at": cert.issued_at, "code": str(cert.code)})


# ------------------------------------------------------------------ mentor dashboard
class MentorStudentsView(APIView):
    permission_classes = [IsMentor]

    def get(self, request):
        students = list(User.objects.filter(role="student").order_by("-xp")[:200])
        courses = list(Course.objects.prefetch_related("chapters"))
        chapters = [c for co in courses for c in co.chapters.all()]
        out = []
        for u in students:
            pm = services.progress_map(u, chapters)
            sub = Submission.objects.filter(user=u).aggregate(n=Count("id"), a=Avg("score"), last=Max("created_at"))
            out.append({"id": u.id, "username": u.username, "email": u.email, "level": u.programming_level, "xp": u.xp, "streak": u.current_streak,
                        "attempts": sub["n"], "avg_score": round(sub["a"]) if sub["a"] is not None else None, "last_active": sub["last"],
                        "courses": [{"slug": c.slug, "progress": services.course_percent(pm, c.chapters.all())} for c in courses],
                        "needs_attention": bool(sub["a"] is not None and sub["a"] < 50 and sub["n"] >= 5)})
        return Response({"students": out, "totals": {"students": len(out), "active_7d": sum(1 for s in out if s["last_active"] and s["last_active"] > timezone.now() - dt.timedelta(days=7))}})
