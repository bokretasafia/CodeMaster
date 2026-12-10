"""Validate / normalise exercise payloads (from the LLM, from community submissions, or from seeds)."""
from apps.core.constants import EXERCISE_TYPES

TYPES = {t for t, _ in EXERCISE_TYPES}
ERROR_TYPES = ["Syntax", "Runtime", "Logic"]


class InvalidExercise(ValueError):
    pass


def _tests(raw):
    out = []
    for t in raw or []:
        if not isinstance(t, dict) or "expected" not in t:
            continue
        out.append({"input": str(t.get("input", "")), "expected": str(t["expected"]), "hidden": bool(t.get("hidden", False))})
    return out[:10]


def _str(p, k, minlen=1):
    v = p.get(k)
    if not isinstance(v, str) or len(v.strip()) < minlen:
        raise InvalidExercise(f"missing {k}")
    return v


def validate(ex):
    """Return a cleaned exercise dict or raise InvalidExercise."""
    if not isinstance(ex, dict):
        raise InvalidExercise("not an object")
    t = ex.get("type")
    if t not in TYPES:
        raise InvalidExercise(f"unknown type {t}")
    p = ex.get("payload") if isinstance(ex.get("payload"), dict) else {}
    clean = {"type": t, "name": str(ex.get("name") or "Exercise")[:140],
             "difficulty": max(1, min(5, int(ex.get("difficulty") or 1))),
             "description": str(ex.get("description") or "").strip(),
             "hints": [str(h) for h in (ex.get("hints") or [])][:4],
             "explanation": str(ex.get("explanation") or "")}
    if not clean["description"]:
        raise InvalidExercise("missing description")
    np_ = {"language": str(p.get("language", ""))}
    if t == "complete_code":
        np_["code"] = _str(p, "code")
        if "___" not in np_["code"]:
            raise InvalidExercise("no blank")
        np_["solution"] = _str(p, "solution")
        np_["tests"] = _tests(p.get("tests"))
        if not np_["tests"]:
            raise InvalidExercise("no tests")
    elif t == "predict_output":
        np_["code"] = _str(p, "code")
        np_["expected_output"] = str(p.get("expected_output", ""))
    elif t == "write_code":
        np_["starter_code"] = str(p.get("starter_code", ""))
        np_["tests"] = _tests(p.get("tests"))
        if len(np_["tests"]) < 2:
            raise InvalidExercise("need >=2 tests")
        np_["solution"] = str(p.get("solution", ""))
    elif t == "spot_error":
        np_["code"] = _str(p, "code")
        np_["solution"] = _str(p, "solution")
        np_["tests"] = _tests(p.get("tests"))
        np_["error_line"] = int(p.get("error_line") or 0)
        np_["error_keywords"] = [str(k).lower() for k in (p.get("error_keywords") or [])][:10]
        if not np_["tests"]:
            raise InvalidExercise("no tests")
    elif t == "explain_code":
        np_["code"] = _str(p, "code")
        kps = []
        for kp in p.get("key_points") or []:
            if isinstance(kp, str):
                kp = {"point": kp, "keywords": [w.lower() for w in kp.split() if len(w) > 4][:3]}
            if isinstance(kp, dict) and kp.get("point"):
                kps.append({"point": str(kp["point"]), "keywords": [str(k).lower() for k in (kp.get("keywords") or [])][:5]})
        if len(kps) < 2:
            raise InvalidExercise("need key points")
        np_["key_points"] = kps[:6]
        np_["sample_answer"] = str(p.get("sample_answer", ""))
    elif t == "identify_error":
        np_["code"] = _str(p, "code")
        np_["correct_line"] = int(p.get("correct_line"))
        np_["correct_type"] = str(p.get("correct_type", "")).capitalize()
        if np_["correct_type"] not in ERROR_TYPES:
            raise InvalidExercise("bad error type")
        if not (1 <= np_["correct_line"] <= len(np_["code"].split("\n"))):
            raise InvalidExercise("line out of range")
    elif t == "mcq":
        opts = [str(o) for o in (p.get("options") or [])]
        ci = int(p.get("correct_index", -1))
        if len(opts) < 3 or not (0 <= ci < len(opts)) or len(set(opts)) != len(opts):
            raise InvalidExercise("bad options")
        np_.update(question=_str(p, "question"), options=opts[:6], correct_index=ci)
    elif t == "true_false":
        if not isinstance(p.get("answer"), bool):
            raise InvalidExercise("answer must be boolean")
        np_.update(statement=_str(p, "statement"), answer=p["answer"])
    elif t == "match":
        pairs = [[str(a), str(b)] for a, b in (p.get("pairs") or []) if a and b]
        if len(pairs) < 3 or len({a for a, _ in pairs}) != len(pairs) or len({b for _, b in pairs}) != len(pairs):
            raise InvalidExercise("bad pairs")
        np_["pairs"] = pairs[:8]
    clean["payload"] = np_
    return clean
