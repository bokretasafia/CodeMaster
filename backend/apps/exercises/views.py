from django.conf import settings
from django.db.models import Q
from rest_framework import serializers
from rest_framework.exceptions import NotFound, PermissionDenied
from rest_framework.permissions import BasePermission
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.courses.models import Chapter
from apps.learning import services
from apps.learning.gamification import award_xp
from apps.learning.models import Challenge
from . import evaluation
from .generation import exercises_for_user
from .models import Exercise, Submission
from .serializers import ExerciseDetailSerializer, ExerciseListSerializer, stats_for
from .validators import InvalidExercise, validate

CODE_ANSWERS_ARE_BIG = 30000


class IsMentor(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_mentor)


def get_exercise(request, pk):
    ex = Exercise.objects.select_related("chapter__course").filter(pk=pk).first()
    if not ex:
        raise NotFound("Exercise not found.")
    visible = (ex.status == "approved" and (ex.for_user_id in (None, request.user.id))) or ex.author_id == request.user.id or request.user.is_mentor
    if not visible:
        raise NotFound("Exercise not found.")
    return ex


class ChapterExercisesView(APIView):
    def get(self, request, chapter_id):
        chapter = Chapter.objects.select_related("course").filter(pk=chapter_id).first()
        if not chapter:
            raise NotFound("Chapter not found.")
        qs = exercises_for_user(request.user, chapter)
        q = request.query_params
        if q.get("type"):
            qs = qs.filter(type=q["type"])
        if q.get("difficulty"):
            qs = qs.filter(difficulty=q["difficulty"])
        items = list(qs)
        stats = stats_for(request.user, [e.id for e in items])
        if q.get("status") == "completed":
            items = [e for e in items if (stats.get(e.id, (None,))[0] or -1) >= settings.PASS_SCORE]
        elif q.get("status") == "todo":
            items = [e for e in items if (stats.get(e.id, (None,))[0] or -1) < settings.PASS_SCORE]
        services.mark_visited(request.user, chapter)
        return Response({"chapter": {"id": chapter.id, "title": chapter.title, "course": chapter.course.name, "course_slug": chapter.course.slug},
                         "level": services.effective_level(request.user, chapter),
                         "exercises": ExerciseListSerializer(items, many=True, context={"stats": stats}).data})


class ExplorerView(APIView):
    """Exercise explorer across the whole platform (only what has been generated for the learner's levels)."""

    def get(self, request):
        q = request.query_params
        qs = Exercise.objects.filter(status="approved", for_user__isnull=True).exclude(origin="challenge").select_related("chapter__course")
        if q.get("course"):
            qs = qs.filter(chapter__course__slug=q["course"])
        if q.get("type"):
            qs = qs.filter(type=q["type"])
        if q.get("difficulty"):
            qs = qs.filter(difficulty=q["difficulty"])
        if q.get("q"):
            qs = qs.filter(Q(name__icontains=q["q"]) | Q(description__icontains=q["q"]))
        items = [e for e in qs.order_by("chapter__course__order", "chapter__order", "order")[:300]
                 if e.level in ("", services.effective_level(request.user, e.chapter))][:120]
        stats = stats_for(request.user, [e.id for e in items])
        data = ExerciseListSerializer(items, many=True, context={"stats": stats}).data
        for row, e in zip(data, items):
            row["course"] = e.chapter.course.name
            row["chapter_title"] = e.chapter.title
        return Response(data)


class ExerciseDetailView(APIView):
    def get(self, request, pk):
        ex = get_exercise(request, pk)
        return Response(ExerciseDetailSerializer(ex, context={"stats": stats_for(request.user, [ex.id]), "request": request}).data)


class HintView(APIView):
    def get(self, request, pk):
        ex = get_exercise(request, pk)
        n = max(1, min(int(request.query_params.get("n", 1)), len(ex.hints or []) or 1))
        hints = ex.hints or ["Re-read the instructions and test small pieces of your code."]
        return Response({"hint": hints[n - 1], "n": n, "total": len(hints)})


class TestView(APIView):
    """'Run' button on code exercises: run only the visible tests, no grading."""
    throttle_scope = "run"

    def post(self, request, pk):
        ex = get_exercise(request, pk)
        if ex.type not in ("complete_code", "write_code", "spot_error"):
            raise serializers.ValidationError("This exercise has no tests.")
        code = str(request.data.get("code", ""))[:CODE_ANSWERS_ARE_BIG]
        return Response(evaluation.run_visible_tests(ex, code))


class SubmitView(APIView):
    throttle_scope = "ai"

    def post(self, request, pk):
        ex = get_exercise(request, pk)
        answer = request.data.get("answer")
        if not isinstance(answer, dict):
            raise serializers.ValidationError({"answer": "Answer must be an object."})
        for v in answer.values():
            if isinstance(v, str) and len(v) > CODE_ANSWERS_ARE_BIG:
                raise serializers.ValidationError({"answer": "Answer is too long."})
        user = request.user
        prev = Submission.objects.filter(user=user, exercise=ex)
        attempt_no = prev.count() + 1
        prev_best = max([s.score for s in prev], default=-1)
        already_passed = prev.filter(passed=True).exists()
        res = evaluation.evaluate(ex, answer, use_ai=request.data.get("use_ai", True) is not False)
        details = res.get("details") or {}
        if not res["passed"] and attempt_no < 3 and ex.type in ("mcq", "true_false", "match", "identify_error", "predict_output"):
            details = {k: v for k, v in details.items() if k not in ("correct_index", "answer", "correct", "correct_line", "correct_type", "expected")}
        sub = Submission.objects.create(user=user, exercise=ex, answer=answer, score=res["score"], passed=res["passed"], attempt_no=attempt_no,
                                        feedback={"message": res["message"], "details": details}, seconds_spent=request.data.get("seconds_spent") if isinstance(request.data.get("seconds_spent"), int) else None)
        xp = {"xp": 0, "badges": []}
        if res["passed"] and not already_passed:
            amount = 10 * ex.difficulty + (5 if attempt_no == 1 else 0) + (5 if res["score"] == 100 else 0)
            xp = award_xp(user, amount, "exercise", ex.id)
        elif res["score"] > prev_best and res["score"] > 0:
            xp = award_xp(user, 1, "improve", ex.id)
        else:
            from apps.learning.gamification import touch_streak
            touch_streak(user)
        services.update_ability(user, ex, res["score"])
        ch = Challenge.objects.filter(user=user, exercise=ex, completed=False).first()
        if ch and res["passed"]:
            ch.completed = True
            ch.save(update_fields=["completed"])
            bonus = award_xp(user, ch.bonus_xp, "challenge", ch.id)
            xp = {"xp": xp["xp"] + bonus["xp"], "badges": xp["badges"] + bonus["badges"]}
        pm = services.progress_map(user, [ex.chapter])[ex.chapter_id]
        if pm["percent"] >= 100:
            from apps.learning.gamification import _earn
            if _earn(user, "chapter_master"):
                xp["badges"] = xp["badges"] + ["chapter_master"]
        reveal = res["passed"] or attempt_no >= 3
        out = {"id": sub.id, "score": res["score"], "passed": res["passed"], "message": res["message"], "details": details, "attempt_no": attempt_no,
               "xp_gained": xp["xp"], "new_badges": xp["badges"], "chapter_progress": pm, "best_score": max(prev_best, res["score"]),
               "explanation": ex.explanation if reveal else "", "solution": (ex.payload.get("solution") if reveal else None)}
        if not res["passed"] and ex.hints:
            out["next_hint"] = ex.hints[min(attempt_no - 1, len(ex.hints) - 1)]
        return Response(out)


class SubmissionsView(APIView):
    def get(self, request, pk):
        ex = get_exercise(request, pk)
        subs = Submission.objects.filter(user=request.user, exercise=ex)[:20]
        return Response([{"id": s.id, "score": s.score, "passed": s.passed, "attempt_no": s.attempt_no, "created_at": s.created_at,
                          "message": s.feedback.get("message", "")} for s in subs])


# ---------------------------------------------------------------- community exercises (future-work item in README)
class CommunitySubmitView(APIView):
    def post(self, request):
        chapter = Chapter.objects.filter(pk=request.data.get("chapter_id")).first()
        if not chapter:
            raise serializers.ValidationError({"chapter_id": "Choose a chapter."})
        if Exercise.objects.filter(author=request.user, status="pending").count() >= 10:
            raise serializers.ValidationError("You already have 10 exercises waiting for review.")
        raw = {k: request.data.get(k) for k in ("type", "name", "difficulty", "description", "hints", "payload", "explanation")}
        if raw["type"] not in ("mcq", "true_false", "match", "predict_output", "write_code", "identify_error"):
            raise serializers.ValidationError({"type": "This exercise type cannot be submitted by the community yet."})
        try:
            ex = validate(raw)
        except (InvalidExercise, ValueError, TypeError) as e:
            raise serializers.ValidationError({"payload": f"Invalid exercise: {e}"})
        ex["payload"]["language"] = chapter.course.runner_language
        obj = Exercise.objects.create(chapter=chapter, name=ex["name"], type=ex["type"], difficulty=ex["difficulty"], description=ex["description"],
                                      hints=ex["hints"], payload=ex["payload"], explanation=ex["explanation"], origin="community", status="pending",
                                      author=request.user, verified=False, level="")
        return Response({"id": obj.id, "status": obj.status, "message": "Thanks! A mentor will review your exercise."}, status=201)


class MyCommunityView(APIView):
    def get(self, request):
        return Response([{"id": e.id, "name": e.name, "type": e.type, "status": e.status, "review_note": e.review_note, "chapter": e.chapter.title}
                         for e in Exercise.objects.filter(author=request.user).select_related("chapter")[:50]])


class MentorPendingView(APIView):
    permission_classes = [IsMentor]

    def get(self, request):
        return Response([{"id": e.id, "name": e.name, "type": e.type, "difficulty": e.difficulty, "description": e.description, "payload": e.payload,
                          "chapter": f"{e.chapter.course.name} · {e.chapter.title}", "author": e.author.username if e.author else ""}
                         for e in Exercise.objects.filter(status="pending").select_related("chapter__course", "author")[:100]])


class MentorReviewView(APIView):
    permission_classes = [IsMentor]

    def post(self, request, pk):
        ex = Exercise.objects.filter(pk=pk, status="pending").first()
        if not ex:
            raise NotFound("Nothing to review.")
        approve = bool(request.data.get("approve"))
        ex.status = "approved" if approve else "rejected"
        ex.review_note = str(request.data.get("note", ""))[:200]
        ex.save()
        if approve and ex.author:
            award_xp(ex.author, 25, "community", ex.id)
        return Response({"id": ex.id, "status": ex.status})
