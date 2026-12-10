"""Grades a submission. Combines (1) deterministic checks, (2) unit tests in the sandbox, (3) static analysis,
(4) LLM review/explanation grading when available. Every LLM step has a deterministic fallback."""
import difflib
import re

from django.conf import settings

from apps.ai import generators, static
from apps.sandbox.runner import is_available, normalize_output, run_code, run_tests


def _res(score, message, **extra):
    score = max(0, min(100, int(round(score))))
    return {"score": score, "passed": score >= settings.PASS_SCORE, "message": message, **extra}


def visible_tests(tests):
    return [t for t in tests if not t.get("hidden")]


# ---------------------------------------------------------------- simple types
def eval_mcq(ex, ans):
    ok = ans.get("choice") == ex.payload["correct_index"]
    return _res(100 if ok else 0, "Correct!" if ok else "Not quite.", details={"correct_index": ex.payload["correct_index"]})


def eval_true_false(ex, ans):
    ok = ans.get("choice") is ex.payload["answer"]
    return _res(100 if ok else 0, "Correct!" if ok else "Not quite.", details={"answer": ex.payload["answer"]})


def eval_match(ex, ans):
    given = ans.get("pairs") or {}
    pairs = ex.payload["pairs"]
    correct = {a: b for a, b in pairs}
    right = sum(1 for a, b in correct.items() if given.get(a) == b)
    return _res(100 * right / len(pairs), f"{right} of {len(pairs)} pairs are correct.", details={"correct": correct})


def eval_identify_error(ex, ans):
    p = ex.payload
    line_ok = int(ans.get("line") or -1) == p["correct_line"]
    type_ok = str(ans.get("type", "")).capitalize() == p["correct_type"]
    score = 50 * line_ok + 50 * type_ok
    msg = "Correct!" if score == 100 else ("Right line, wrong error type." if line_ok else "Right error type, wrong line." if type_ok else "Not quite.")
    return _res(score, msg, details={"correct_line": p["correct_line"], "correct_type": p["correct_type"]})


def eval_predict_output(ex, ans):
    exp = normalize_output(ex.payload["expected_output"])
    got = normalize_output(ans.get("text", ""))
    if got == exp:
        return _res(100, "Exactly right!")
    el, gl = exp.split("\n"), got.split("\n")
    matches = sum(1 for a, b in zip(el, gl) if a == b)
    partial = 60 * matches / max(len(el), 1) if got else 0
    if len(el) == 1:
        partial = 40 * difflib.SequenceMatcher(None, exp, got).ratio()
    return _res(min(partial, 55), "Not the exact output. Trace the program again, line by line.", details={"expected": exp})


# ---------------------------------------------------------------- code types
def _similarity(a, b):
    n = lambda s: re.sub(r"\s+", "", s)
    return difflib.SequenceMatcher(None, n(a), n(b)).ratio()


def _grade_code(ex, code, task, use_ai=True, extra_issues=None):
    """Shared by complete_code / write_code / spot_error (code part). Returns (test_score, quality, feedback dict)."""
    p = ex.payload
    lang = p.get("language") or ex.chapter.course.runner_language
    tests = p.get("tests") or []
    issues = static.analyze(lang, code)
    fb = {"static": issues[:12], "tests": [], "unverified": False}
    syntax = next((i for i in issues if i["severity"] == "error"), None)
    if syntax and lang == "python":
        fb["compile_error"] = syntax["message"]
        return 0, 0, fb
    res = run_tests(lang, code, tests)
    if res.get("unavailable"):
        # No toolchain on the server: fall back to similarity with the reference solution (clearly flagged to the learner).
        fb["unverified"] = True
        sol = p.get("solution") or ""
        ratio = _similarity(code, sol) if sol else 0.0
        test_score = 100 if ratio > 0.92 else 70 * ratio
        fb["note"] = f"Code execution for {lang} is not available on this server, so your answer was compared with the reference solution instead of being run."
    elif res.get("compile_error"):
        fb["compile_error"] = res["compile_error"][:1200]
        test_score = 0
    else:
        fb["tests"], fb["passed_tests"], fb["total_tests"] = res["results"], res["passed"], res["total"]
        test_score = 100 * res["passed"] / max(res["total"], 1)
    quality = static.style_score(issues)
    ai = None
    if use_ai and getattr(settings, "AI_REVIEW_ON_SUBMIT", True):
        ai = generators.review_code(ex.chapter.course.name, task, code, fb.get("passed_tests", 0), fb.get("total_tests", len(tests)))
        if ai:
            fb["ai"] = ai
            quality = ai["quality"]
    return test_score, quality, fb


def _code_result(test_score, quality, fb, ok_msg):
    score = 0.85 * test_score + 0.15 * quality if test_score else 0
    if test_score >= 100:
        score = max(score, 90)
    msg = ok_msg if test_score >= 100 else ("Compilation/syntax error." if fb.get("compile_error") else f"{fb.get('passed_tests', 0)} of {fb.get('total_tests', '?')} tests passed.")
    return _res(score, msg, details=fb)


def eval_complete_code(ex, ans, use_ai=True):
    code = str(ans.get("code", ""))
    if "___" in code:
        return _res(0, "Replace every ___ with real code first.", details={"static": [], "tests": []})
    t, q, fb = _grade_code(ex, code, ex.name + ": " + ex.description[:200], use_ai)
    return _code_result(t, q, fb, "All tests passed!")


def eval_write_code(ex, ans, use_ai=True):
    code = str(ans.get("code", ""))
    if len(code.strip()) < 5:
        return _res(0, "Write your solution first.", details={})
    t, q, fb = _grade_code(ex, code, ex.name + ": " + ex.description[:400], use_ai)
    return _code_result(t, q, fb, "All tests passed — nice work!")


def eval_spot_error(ex, ans, use_ai=True):
    p = ex.payload
    code, expl = str(ans.get("code", "")), str(ans.get("explanation", ""))
    if code.strip() == p["code"].strip():
        return _res(0, "Your corrected code is identical to the buggy code. Change the faulty part.", details={})
    t, q, fb = _grade_code(ex, code, ex.name, use_ai=False)
    low = expl.lower()
    kws = p.get("error_keywords") or []
    hit = any(k in low for k in kws) or (p.get("error_line") and re.search(rf"\b(line\s*)?{p['error_line']}\b", low))
    expl_score = 100 if hit else (40 if len(expl.strip()) > 20 else 0)
    fb["explanation_score"] = expl_score
    fb["explanation_note"] = "Your explanation identifies the problem." if hit else "Your explanation is missing the key idea — describe exactly what is wrong."
    score = 0.7 * t + 0.3 * expl_score
    return _res(score, "Fixed and explained!" if score >= 95 else "Partially correct.", details=fb)


def eval_explain_code(ex, ans, use_ai=True):
    text = str(ans.get("text", "")).strip()
    kps = ex.payload["key_points"]
    if len(text) < 15:
        return _res(0, "Write a longer explanation (at least a sentence).", details={})
    g = generators.grade_explanation(ex.payload["code"], kps, text) if use_ai else None
    if g:
        covered = set(g["covered"])
        score, note = g["score"], g["feedback"]
    else:
        low = text.lower()
        covered = {i for i, k in enumerate(kps) if any(w in low for w in k.get("keywords", []))}
        score = 100 * len(covered) / len(kps)
        note = "Graded by keyword coverage (AI grader unavailable)."
    details = {"key_points": [{"point": k["point"], "covered": i in covered} for i, k in enumerate(kps)], "note": note,
               "sample_answer": ex.payload.get("sample_answer", "")}
    return _res(score, "Good explanation!" if score >= 80 else "Some key ideas are missing.", details=details)


EVALUATORS = {"mcq": eval_mcq, "true_false": eval_true_false, "match": eval_match, "identify_error": eval_identify_error,
              "predict_output": eval_predict_output, "complete_code": eval_complete_code, "write_code": eval_write_code,
              "spot_error": eval_spot_error, "explain_code": eval_explain_code}
AI_TYPES = {"complete_code", "write_code", "explain_code"}


def evaluate(ex, answer, use_ai=True):
    fn = EVALUATORS[ex.type]
    return fn(ex, answer, use_ai) if ex.type in AI_TYPES or ex.type == "spot_error" else fn(ex, answer)


def run_visible_tests(ex, code):
    lang = ex.payload.get("language") or ex.chapter.course.runner_language
    if not is_available(lang):
        return {"unavailable": True, "message": f"{lang} cannot be executed on this server."}
    return run_tests(lang, code, visible_tests(ex.payload.get("tests") or []))
