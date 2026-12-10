"""Progress computation + adaptive-learning logic (shared by many views)."""
from collections import defaultdict

from django.conf import settings
from django.db.models import Max
from django.utils import timezone

from apps.core.constants import LEVELS
from .models import ChapterState, UserSkill


def skill_for(user, course):
    sk, _ = UserSkill.objects.get_or_create(user=user, course=course, defaults={"ability": {"Beginner": 0.2, "Intermediate": 0.5, "Advanced": 0.8}.get(user.programming_level, 0.3)})
    return sk


def effective_level(user, chapter, state=None):
    state = state or ChapterState.objects.filter(user=user, chapter=chapter).first()
    if state and state.quiz_level:
        return state.quiz_level
    sk = UserSkill.objects.filter(user=user, course=chapter.course).first()
    return sk.level if sk else user.programming_level


def update_ability(user, exercise, score):
    sk = skill_for(user, exercise.chapter.course)
    expected = sk.ability - (exercise.difficulty - 3) * 0.06
    sk.ability = round(max(0.0, min(1.0, sk.ability + 0.08 * (score / 100 - max(0.05, min(0.95, expected))))), 4)
    sk.attempts += 1
    sk.save()
    return sk


def exercises_for(user, chapter, level):
    from apps.exercises.models import Exercise
    return Exercise.objects.filter(chapter=chapter, status="approved", for_user__isnull=True).filter(
        level__in=[level, ""]).exclude(origin="challenge")


def progress_map(user, chapters):
    """chapter_id -> dict(percent, completed, total, lecture_done, quiz_best, last_visited, level)"""
    from apps.exercises.models import Exercise, Submission
    chapters = list(chapters)
    ids = [c.id for c in chapters]
    states = {s.chapter_id: s for s in ChapterState.objects.filter(user=user, chapter_id__in=ids)}
    skills = {s.course_id: s for s in UserSkill.objects.filter(user=user)}
    best = dict(Submission.objects.filter(user=user, exercise__chapter_id__in=ids).values_list("exercise_id").annotate(b=Max("score")))
    by = defaultdict(list)
    for e in Exercise.objects.filter(chapter_id__in=ids, status="approved", for_user__isnull=True).exclude(origin="challenge").values("id", "chapter_id", "level"):
        by[e["chapter_id"]].append(e)
    out = {}
    for c in chapters:
        st = states.get(c.id)
        lvl = (st.quiz_level if st and st.quiz_level else (skills[c.course_id].level if c.course_id in skills else user.programming_level))
        pool = [e for e in by[c.id] if e["level"] in (lvl, "")]
        total = len(pool)
        done = sum(1 for e in pool if best.get(e["id"], -1) >= settings.PASS_SCORE)
        lec = bool(st and st.lecture_done)
        pct = round(20 * lec + 80 * (done / total)) if total else round(20 * lec)
        out[c.id] = {"percent": pct, "completed": done, "total": total, "lecture_done": lec, "level": lvl,
                     "quiz_best": st.quiz_best if st else None, "last_visited": st.last_visited if st else None}
    return out


def course_percent(pm, chapters):
    chapters = list(chapters)
    return round(sum(pm[c.id]["percent"] for c in chapters) / len(chapters)) if chapters else 0


def mark_visited(user, chapter):
    st, _ = ChapterState.objects.get_or_create(user=user, chapter=chapter)
    st.last_visited = timezone.now()
    st.save(update_fields=["last_visited"])
    return st


def next_chapter(user, course):
    """Resume point: most recently visited unfinished chapter, else first unfinished."""
    chapters = list(course.chapters.all())
    pm = progress_map(user, chapters)
    visited = [c for c in chapters if pm[c.id]["last_visited"] and pm[c.id]["percent"] < 100]
    if visited:
        return max(visited, key=lambda c: pm[c.id]["last_visited"])
    return next((c for c in chapters if pm[c.id]["percent"] < 100), chapters[-1] if chapters else None)
