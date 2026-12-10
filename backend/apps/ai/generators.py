"""LLM content generators. Each returns validated data, or None when AI is unavailable / returned junk.
Callers then use apps.ai.offline.* so the app always works."""
import logging

from apps.exercises.validators import InvalidExercise, validate
from apps.sandbox.runner import is_available, normalize_output, run_code, run_tests
from . import prompts as P
from .client import AIUnavailable, gemini

log = logging.getLogger(__name__)
FENCE = {"cpp": "cpp", "javascript": "javascript", "python": "python", "java": "java", "kotlin": "kotlin", "php": "php"}


def english_note(english_level):
    return "very simple English, short sentences, explain jargon" if english_level == "Beginner" else "clear, standard English"


def lecture(chapter, level, english_level):
    lang = chapter.course.name
    try:
        text = gemini.generate(P.LECTURE.format(language=lang, order=chapter.order, title=chapter.title, summary=chapter.summary,
                                                topics=", ".join(chapter.topics), level=level, english_note=english_note(english_level),
                                                fence=FENCE.get(chapter.course.runner_language, "text")),
                               system="You are an expert programming instructor writing course material in Markdown.",
                               temperature=0.5, max_tokens=4500, kind="lecture")
    except AIUnavailable as e:
        log.info("lecture fallback: %s", e)
        return None
    return text if len(text) > 400 else None


def revision(chapter):
    try:
        d = gemini.generate_json(P.REVISION.format(language=chapter.course.name, title=chapter.title, topics=", ".join(chapter.topics)),
                                 system=P.SYSTEM_JSON, kind="revision")
        if not isinstance(d, dict) or not d.get("summary_md") or not d.get("key_concepts"):
            return None
        lang = chapter.course.runner_language
        return {"summary_md": str(d["summary_md"]),
                "key_concepts": [{"term": str(k.get("term", "")), "definition": str(k.get("definition", ""))} for k in d["key_concepts"] if isinstance(k, dict)][:10],
                "snippets": [{"title": str(s.get("title", "Example")), "code": str(s.get("code", "")), "output": str(s.get("output", "")), "language": lang}
                             for s in d.get("snippets", []) if isinstance(s, dict) and s.get("code")][:4]}
    except (AIUnavailable, Exception) as e:  # noqa
        log.info("revision fallback: %s", e)
        return None


def verify_exercise(ex, language):
    """Dynamic verification of LLM output with the real runner, when a toolchain is available.
    Returns the (possibly corrected) exercise, or None if it is wrong."""
    t, p = ex["type"], ex["payload"]
    if not is_available(language):
        ex["verified"] = False
        return ex
    ex["verified"] = True
    if t == "predict_output":
        r = run_code(language, p["code"])
        if r["exit_code"] != 0:
            return None
        p["expected_output"] = normalize_output(r["stdout"])      # ground truth beats the LLM's guess
    elif t in ("complete_code", "spot_error", "write_code"):
        sol = p.get("solution", "")
        if not sol:
            if t == "write_code":
                ex["verified"] = False
                return ex
            return None
        res = run_tests(language, sol, p["tests"])
        if res["passed"] != res["total"]:
            return None
    return ex


def exercises(chapter, level, english_level):
    """Returns list of validated exercises keyed by type (may be incomplete)."""
    lang = chapter.course.runner_language
    try:
        raw = gemini.generate_json(P.EXERCISES.format(language=chapter.course.name, title=chapter.title, topics=", ".join(chapter.topics),
                                                      level=level, english_note=english_note(english_level)),
                                   system=P.SYSTEM_JSON, temperature=0.6, max_tokens=8000, kind="exercises")
    except AIUnavailable as e:
        log.info("exercise fallback: %s", e)
        return {}
    if isinstance(raw, dict):
        raw = raw.get("exercises", [])
    out = {}
    for item in raw if isinstance(raw, list) else []:
        try:
            ex = validate(item)
            ex["payload"]["language"] = lang
            ex = verify_exercise(ex, lang)
        except (InvalidExercise, ValueError, TypeError, KeyError) as e:
            log.info("dropped generated exercise: %s", e)
            continue
        if ex and ex["type"] not in out:
            out[ex["type"]] = ex
    return out


def quiz(course, n, scope, mix, language=None):
    lang = course.name
    try:
        raw = gemini.generate_json(P.QUIZ.format(n=n, language=lang, scope=scope, mix=mix), system=P.SYSTEM_JSON, temperature=0.6, kind="quiz")
    except AIUnavailable:
        return None
    if isinstance(raw, dict):
        raw = raw.get("questions", [])
    qs = []
    for q in raw if isinstance(raw, list) else []:
        try:
            opts = [str(o) for o in q["options"]][:4]
            ci = int(q["correct_index"])
            if len(opts) < 3 or not (0 <= ci < len(opts)) or len(set(opts)) != len(opts):
                continue
            qs.append({"kind": "mcq", "question": str(q["question"]), "code": str(q.get("code") or ""), "language": course.runner_language,
                       "options": opts, "correct_index": ci, "explanation": str(q.get("explanation", "")),
                       "level": q.get("level") if q.get("level") in ("Beginner", "Intermediate", "Advanced") else "Beginner",
                       "concept": str(q.get("concept", ""))})
        except (KeyError, ValueError, TypeError):
            continue
    return qs if len(qs) >= max(3, n // 2) else None


def challenge(course, weak, goal, difficulty):
    lang = course.runner_language
    try:
        raw = gemini.generate_json(P.CHALLENGE.format(language=course.name, weak=weak, goal=goal, difficulty=difficulty),
                                   system=P.SYSTEM_JSON, temperature=0.8, kind="challenge")
        if isinstance(raw, list):
            raw = raw[0]
        ex = validate(raw)
        ex["payload"]["language"] = lang
        return verify_exercise(ex, lang)
    except (AIUnavailable, InvalidExercise, ValueError, TypeError, KeyError):
        return None


def grade_explanation(code, key_points, answer):
    try:
        d = gemini.generate_json(P.GRADE_EXPLAIN.format(code=code, points="; ".join(f"[{i}] {k['point']}" for i, k in enumerate(key_points)), answer=answer[:3000]),
                                 system=P.SYSTEM_JSON, temperature=0.1, kind="grade")
        return {"score": max(0, min(100, int(d["score"]))), "covered": [int(i) for i in d.get("covered", [])], "feedback": str(d.get("feedback", ""))}
    except (AIUnavailable, KeyError, ValueError, TypeError):
        return None


def review_code(language, task, code, passed, total):
    try:
        d = gemini.generate_json(P.REVIEW_CODE.format(language=language, task=task, code=code[:6000], passed=passed, total=total),
                                 system=P.SYSTEM_JSON, temperature=0.2, kind="review")
        return {"quality": max(0, min(100, int(d["quality"]))), "feedback": str(d.get("feedback", "")), "hint": str(d.get("hint", ""))}
    except (AIUnavailable, KeyError, ValueError, TypeError):
        return None


def interview_feedback(language, title, code, passed, total):
    try:
        d = gemini.generate_json(P.INTERVIEW_FEEDBACK.format(title=title, language=language, passed=passed, total=total, code=code[:6000]),
                                 system=P.SYSTEM_JSON, temperature=0.2, kind="interview")
        return {k: str(d.get(k, "")) for k in ("time_complexity", "space_complexity", "feedback", "improvement")}
    except (AIUnavailable, KeyError, ValueError, TypeError):
        return None
