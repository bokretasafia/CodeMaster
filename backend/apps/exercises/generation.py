"""Lazy, cached generation of the 9 exercises per (chapter, level)."""
from django.db import IntegrityError, transaction

from apps.ai import generators, offline
from apps.core.constants import EXERCISE_TYPES
from apps.learning.services import effective_level
from .models import Exercise
from .validators import InvalidExercise, validate

ORDER = [t for t, _ in EXERCISE_TYPES]


def ensure_exercises(chapter, level, english_level="Intermediate"):
    qs = Exercise.objects.filter(chapter=chapter, level=level, origin__in=["seed", "ai"], for_user__isnull=True)
    if qs.count() >= len(ORDER):
        return qs
    ai = generators.exercises(chapter, level, english_level)
    fallback = {e["type"]: e for e in offline.exercises(chapter, level)}
    have = set(qs.values_list("type", flat=True))
    for i, t in enumerate(ORDER):
        if t in have:
            continue
        ex, origin = (ai[t], "ai") if t in ai else (None, "seed")
        if ex is None:
            try:
                ex = validate(fallback[t])
                ex["verified"] = True
            except (InvalidExercise, KeyError):
                continue
        try:
            with transaction.atomic():
                Exercise.objects.create(chapter=chapter, order=i, level=level, origin=origin, name=ex["name"], type=t, difficulty=ex["difficulty"],
                                        description=ex["description"], hints=ex["hints"], payload=ex["payload"], explanation=ex["explanation"],
                                        verified=ex.get("verified", True))
        except IntegrityError:
            pass
    return Exercise.objects.filter(chapter=chapter, level=level, origin__in=["seed", "ai"], for_user__isnull=True)


def exercises_for_user(user, chapter):
    level = effective_level(user, chapter)
    ensure_exercises(chapter, level, user.english_level)
    return Exercise.objects.filter(chapter=chapter, status="approved", for_user__isnull=True, level__in=[level, ""]).exclude(origin="challenge").order_by("order", "id")
