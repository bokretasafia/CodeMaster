import random

from django.db.models import Count, Max
from rest_framework import serializers

from apps.core.constants import TYPE_LABELS
from .evaluation import visible_tests
from .models import Exercise, Submission


def public_payload(ex):
    """Payload without answers/solutions/hidden tests."""
    p, t = ex.payload, ex.type
    lang = p.get("language") or ex.chapter.course.runner_language
    if t in ("complete_code", "spot_error", "write_code"):
        out = {"language": lang, "visible_tests": visible_tests(p.get("tests") or []), "hidden_tests": sum(1 for x in p.get("tests", []) if x.get("hidden"))}
        out["code"] = p.get("code") if t != "write_code" else p.get("starter_code", "")
        return out
    if t == "predict_output" or t == "explain_code":
        return {"language": lang, "code": p["code"]}
    if t == "identify_error":
        return {"language": lang, "code": p["code"], "error_types": ["Syntax", "Runtime", "Logic"]}
    if t == "mcq":
        return {"question": p["question"], "options": p["options"]}
    if t == "true_false":
        return {"statement": p["statement"]}
    if t == "match":
        right = [b for _, b in p["pairs"]]
        random.Random(ex.id).shuffle(right)
        return {"left": [a for a, _ in p["pairs"]], "right": right}
    return {}


class ExerciseListSerializer(serializers.ModelSerializer):
    type_label = serializers.SerializerMethodField()
    best_score = serializers.SerializerMethodField()
    attempts = serializers.SerializerMethodField()
    completed = serializers.SerializerMethodField()

    class Meta:
        model = Exercise
        fields = ["id", "name", "type", "type_label", "difficulty", "chapter", "origin", "best_score", "attempts", "completed"]

    def get_type_label(self, o):
        return TYPE_LABELS.get(o.type, o.type)

    def _stats(self, o):
        stats = self.context.get("stats", {})
        return stats.get(o.id, (None, 0))

    def get_best_score(self, o):
        return self._stats(o)[0]

    def get_attempts(self, o):
        return self._stats(o)[1]

    def get_completed(self, o):
        b = self._stats(o)[0]
        return b is not None and b >= 60


def stats_for(user, exercise_ids):
    rows = Submission.objects.filter(user=user, exercise_id__in=exercise_ids).values("exercise_id").annotate(b=Max("score"), n=Count("id"))
    return {r["exercise_id"]: (r["b"], r["n"]) for r in rows}


class ExerciseDetailSerializer(ExerciseListSerializer):
    payload = serializers.SerializerMethodField()
    course = serializers.SerializerMethodField()
    chapter_title = serializers.CharField(source="chapter.title", read_only=True)
    hint_count = serializers.SerializerMethodField()

    class Meta(ExerciseListSerializer.Meta):
        fields = ExerciseListSerializer.Meta.fields + ["description", "payload", "course", "chapter_title", "hint_count", "verified", "level"]

    def get_payload(self, o):
        return public_payload(o)

    def get_course(self, o):
        c = o.chapter.course
        return {"id": c.id, "slug": c.slug, "name": c.name, "language": c.runner_language}

    def get_hint_count(self, o):
        return len(o.hints or [])
