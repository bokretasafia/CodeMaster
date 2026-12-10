import random
from datetime import timedelta

from django.conf import settings
from django.utils import timezone
from rest_framework import serializers
from rest_framework.exceptions import NotFound
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.ai import generators
from apps.courses.seed_curriculum import STARTERS
from apps.learning.gamification import award_xp
from apps.sandbox.runner import EXT, norm_lang, run_tests
from .models import InterviewAttempt, InterviewProblem, InterviewSession

GRACE = 15  # seconds


def problem_public(p, language):
    return {"id": p.id, "slug": p.slug, "title": p.title, "difficulty": p.difficulty, "topics": p.topics, "description": p.description, "minutes": p.minutes,
            "examples": [t for t in p.tests if not t.get("hidden")][:2], "starter_code": STARTERS.get(language, "")}


def deadline(s):
    return s.started_at + timedelta(minutes=s.minutes) if s.minutes else None


def seconds_left(s):
    d = deadline(s)
    return max(0, int((d - timezone.now()).total_seconds())) if d else None


def best_attempts(s):
    best = {}
    for a in s.attempts.all():
        ratio = a.passed / a.total if a.total else 0
        if a.problem_id not in best or ratio > best[a.problem_id][0]:
            best[a.problem_id] = (ratio, a)
    return best


def session_dict(s):
    best = best_attempts(s)
    return {"id": s.id, "status": s.status, "language": s.language, "minutes": s.minutes, "started_at": s.started_at, "seconds_left": seconds_left(s) if s.status == "active" else 0,
            "score": s.score, "report": s.report,
            "problems": [{**problem_public(p, s.language), "best": {"passed": best[p.id][1].passed, "total": best[p.id][1].total} if p.id in best else None}
                         for p in s.problems.all()]}


def finish(s):
    if s.status == "finished":
        return s
    best = best_attempts(s)
    problems = list(s.problems.all())
    per, total_ratio, xp = [], 0, 0
    for p in problems:
        ratio, a = best.get(p.id, (0, None))
        total_ratio += ratio
        row = {"problem": p.title, "passed": a.passed if a else 0, "total": a.total if a else len(p.tests), "attempted": bool(a)}
        if a and a.passed:
            fb = generators.interview_feedback(a.language, p.title, a.code, a.passed, a.total)
            row["feedback"] = fb or {"time_complexity": "", "space_complexity": "", "feedback": f"You passed {a.passed} of {a.total} tests." + ("" if ratio == 1 else " Re-check edge cases."), "improvement": ""}
        per.append(row)
        xp += round(20 * ratio)
    score = round(100 * total_ratio / len(problems)) if problems else 0
    s.status, s.finished_at, s.score = "finished", timezone.now(), score
    s.report = {"problems": per, "xp": xp}
    s.save()
    if xp:
        award_xp(s.user, xp + (25 if score >= 70 else 0), "interview", s.id)
    if score >= 70:
        from apps.learning.gamification import _earn
        _earn(s.user, "interview_ready")
    return s


def get_session(request, pk):
    s = InterviewSession.objects.filter(pk=pk, user=request.user).first()
    if not s:
        raise NotFound("Session not found.")
    if s.status == "active" and s.minutes and timezone.now() > deadline(s) + timedelta(seconds=GRACE):
        finish(s)
    return s


class ProblemListView(APIView):
    def get(self, request):
        qs = InterviewProblem.objects.all()
        if request.query_params.get("difficulty"):
            qs = qs.filter(difficulty=request.query_params["difficulty"])
        data = [{"id": p.id, "slug": p.slug, "title": p.title, "difficulty": p.difficulty, "topics": p.topics, "minutes": p.minutes} for p in qs]
        if request.query_params.get("topic"):
            data = [d for d in data if request.query_params["topic"] in d["topics"]]
        return Response(data)


class SessionListCreateView(APIView):
    def get(self, request):
        return Response([{"id": s.id, "status": s.status, "score": s.score, "started_at": s.started_at, "language": s.language, "minutes": s.minutes, "problems": s.problems.count()}
                         for s in InterviewSession.objects.filter(user=request.user)[:20]])

    def post(self, request):
        d = request.data
        lang = norm_lang(d.get("language", "python"))
        if lang not in EXT:
            raise serializers.ValidationError({"language": "Unsupported language."})
        count = max(1, min(int(d.get("count", 2) or 2), 5))
        minutes = int(d.get("minutes", 30) or 0)
        if minutes < 0 or minutes > 180:
            raise serializers.ValidationError({"minutes": "Use 0 (untimed practice) or up to 180 minutes."})
        if InterviewSession.objects.filter(user=request.user, status="active").exists():
            for s in InterviewSession.objects.filter(user=request.user, status="active"):
                if s.minutes and timezone.now() > deadline(s) + timedelta(seconds=GRACE):
                    finish(s)
            if InterviewSession.objects.filter(user=request.user, status="active").exists():
                raise serializers.ValidationError("Finish your current test before starting a new one.")
        qs = InterviewProblem.objects.all()
        if d.get("difficulty") in ("easy", "medium", "hard"):
            qs = qs.filter(difficulty=d["difficulty"])
        pool = [p for p in qs if not d.get("topic") or d["topic"] in p.topics]
        if not pool:
            raise serializers.ValidationError("No problems match those filters.")
        picks = random.sample(pool, min(count, len(pool)))
        s = InterviewSession.objects.create(user=request.user, language=lang, minutes=minutes)
        s.problems.set(picks)
        return Response(session_dict(s), status=201)


class SessionDetailView(APIView):
    def get(self, request, pk):
        return Response(session_dict(get_session(request, pk)))


class SessionSubmitView(APIView):
    throttle_scope = "run"

    def post(self, request, pk):
        s = get_session(request, pk)
        if s.status != "active":
            raise serializers.ValidationError("This test is already finished.")
        p = s.problems.filter(pk=request.data.get("problem_id")).first()
        if not p:
            raise serializers.ValidationError({"problem_id": "Not part of this test."})
        code = str(request.data.get("code", ""))[:settings.EXEC_MAX_CODE]
        lang = norm_lang(request.data.get("language", s.language))
        res = run_tests(lang, code, p.tests)
        if res.get("unavailable"):
            raise serializers.ValidationError(res.get("error") or "Execution unavailable for this language.")
        InterviewAttempt.objects.create(session=s, problem=p, code=code, language=lang, passed=res["passed"], total=res["total"],
                                        time_ms=sum(r.get("time_ms", 0) for r in res["results"]))
        return Response({"passed": res["passed"], "total": res["total"], "compile_error": res.get("compile_error"),
                         "results": res["results"], "seconds_left": seconds_left(s)})


class SessionFinishView(APIView):
    def post(self, request, pk):
        s = get_session(request, pk)
        finish(s)
        return Response(session_dict(s))
