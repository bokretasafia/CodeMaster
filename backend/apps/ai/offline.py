"""Deterministic fallbacks used whenever Gemini is unavailable (no key, quota used up, network down).
They are built from the curated curriculum so the platform keeps working end-to-end."""
import random
import re

from apps.courses.seed_curriculum import CURRICULUM, SNIPPETS, STARTERS


def snippet_for(language, concept_key):
    code, out, blank = SNIPPETS[language][concept_key % 9]
    return code, out, blank


def blank_code(code, token):
    pat = r"\b" + re.escape(token) + r"\b" if token.isidentifier() else re.escape(token)
    return re.sub(pat, "___", code, count=1)


def mutate_syntax(code):
    """Introduce a syntax error valid in all 6 languages: drop the closing quote of the first string literal."""
    lines = code.split("\n")
    for i, l in enumerate(lines):
        if '"' in l:
            idx = l.rfind('"')
            lines[i] = l[:idx] + l[idx + 1:]
            return "\n".join(lines), i + 1
    return code + "\nprint(", len(lines) + 1


def _cap(s):
    return s[0].upper() + s[1:] if s else s


def _rng(chapter, salt=0):
    return random.Random(chapter.id * 7919 + salt)


# ------------------------------------------------------------------ lecture / revision
def lecture_markdown(chapter, level="Beginner", english="standard"):
    c = CURRICULUM[chapter.concept_key % 9]
    lang = chapter.course.runner_language
    code, out, _ = snippet_for(lang, chapter.concept_key)
    lines = [f"# {chapter.title}", "", c["summary"], "", "## What you will learn", ""]
    lines += [f"- {t}" for t in c["topics"]]
    lines += ["", "## Key ideas", ""]
    lines += [f"- **{t}** is {d}." for t, d in c["glossary"]]
    lines += ["", f"## Example in {chapter.course.name}", "", f"```{lang}", code, "```", "", "Running this program prints:", "", "```text", out, "```", ""]
    lines += ["## Read it step by step", "",
              "1. Read the code from top to bottom, one line at a time.",
              "2. Predict what each line does before you look at the output.",
              "3. Change a value and run it again in the **Playground** to confirm your prediction.", ""]
    lines += ["## Key takeaways", ""] + [f"- {t}" for t in c["topics"][:4]]
    lines += ["", "> This is the built-in lesson. When the AI service is connected CodeMaster replaces it with a richer lecture tailored to your level."]
    return "\n".join(lines)


def revision_note(chapter):
    c = CURRICULUM[chapter.concept_key % 9]
    lang = chapter.course.runner_language
    code, out, _ = snippet_for(lang, chapter.concept_key)
    md = f"## {chapter.title} — cheat sheet\n\n{c['summary']}\n\n" + "\n".join(f"- {t}" for t in c["topics"])
    return {"summary_md": md, "key_concepts": [{"term": t, "definition": _cap(d) + "."} for t, d in c["glossary"]],
            "snippets": [{"title": f"{chapter.title}: example", "code": code, "language": lang, "output": out}]}


# ------------------------------------------------------------------ exercises
def exercises(chapter, level="Beginner"):
    c = CURRICULUM[chapter.concept_key % 9]
    lang = chapter.course.runner_language
    code, out, blank = snippet_for(lang, chapter.concept_key)
    base = {"Beginner": 1, "Intermediate": 2, "Advanced": 3}.get(level, 1)
    rng = _rng(chapter, base)
    gl = c["glossary"]
    buggy, bug_line = mutate_syntax(code)
    first_out = out.split("\n")[0]
    out_oneline = out.replace("\n", " ⏎ ")
    more = " (and more)" if "\n" in out else ""
    tests_run = [{"input": "", "expected": out}]
    items = []

    items.append(dict(type="complete_code", name=f"Complete the Code: {c['title']}", difficulty=min(5, base),
        description=f"Replace `___` with the missing piece so the program prints:\n\n```text\n{out}\n```",
        hints=[f"The missing part is related to {c['topics'][0].lower()}.", f"It is a single word or symbol."],
        payload=dict(code=blank_code(code, blank), tests=tests_run, solution=code, language=lang),
        explanation=f"The missing piece was `{blank}`."))

    items.append(dict(type="predict_output", name=f"Predict the Output: {c['title']}", difficulty=min(5, base + 1),
        description="Read the program carefully and type exactly what it prints.",
        hints=["Trace the code line by line.", "Remember each print statement normally starts a new line."],
        payload=dict(code=code, expected_output=out, language=lang),
        explanation=f"The program prints `{out_oneline}`."))

    task = c["task"]
    items.append(dict(type="write_code", name=f"Write Your Own: {task['title']}", difficulty=min(5, base + 2),
        description=task["description"] + "\n\nYour program reads from standard input and prints to standard output.",
        hints=task["hints"],
        payload=dict(starter_code=STARTERS[lang], tests=task["tests"], language=lang),
        explanation="Compare your solution with the tests: every visible and hidden test must pass."))

    items.append(dict(type="spot_error", name=f"Spot the Error: {c['title']}", difficulty=min(5, base + 1),
        description=f"This program should print `{first_out}`{more} but it does not run correctly.\n"
                    "1. Find the error. 2. Explain what is wrong. 3. Submit the corrected program.",
        hints=["Look closely at quotes, brackets and punctuation.", f"The problem is on line {bug_line}."],
        payload=dict(code=buggy, tests=tests_run, solution=code, language=lang, error_line=bug_line,
                     error_keywords=["quote", "string", "unterminated", "closing", "missing", "syntax"]),
        explanation=f"Line {bug_line} has a string literal without its closing quote."))

    kp = [{"point": f"Uses `{blank}`", "keywords": [blank.lower()]},
          {"point": f"Produces the output `{first_out}`", "keywords": [w.lower() for w in re.findall(r"\w+", first_out)][:3] or ["print"]},
          {"point": f"Relates to {gl[0][0].lower()}", "keywords": [gl[0][0].lower().split()[0], gl[1][0].lower().split()[0]]}]
    items.append(dict(type="explain_code", name=f"Explain the Code: {c['title']}", difficulty=min(5, base + 2),
        description="Explain in your own words what this program does, step by step, and what it prints.",
        hints=["Describe each line, then summarise the whole program."],
        payload=dict(code=code, key_points=kp, language=lang,
                     sample_answer=f"The program demonstrates {c['topics'][0].lower()}. It uses `{blank}` and prints `{out_oneline}`."),
        explanation="A good explanation covers what each part does and the final output."))

    items.append(dict(type="identify_error", name=f"Identify the Error: {c['title']}", difficulty=base,
        description="One line in this program is wrong. Pick the faulty line and the kind of error.",
        hints=["Syntax errors stop the program before it runs.", "Check each line for missing characters."],
        payload=dict(code=buggy, correct_line=bug_line, correct_type="Syntax", language=lang),
        explanation=f"Line {bug_line}: a string is missing its closing quote — a syntax error."))

    t_term, t_def = gl[rng.randrange(len(gl))]
    others = [d for (t, d) in gl if t != t_term]
    opts = [t_def] + rng.sample(others, min(3, len(others)))
    rng.shuffle(opts)
    items.append(dict(type="mcq", name=f"Quiz: What is a {t_term.lower()}?", difficulty=base,
        description="Choose the best answer.", hints=["Eliminate answers that describe a different concept."],
        payload=dict(question=f"Which statement best describes **{t_term}**?", options=[_cap(o) for o in opts], correct_index=opts.index(t_def)),
        explanation=f"{t_term}: {t_def}."))

    ft_term, ft_def = gl[1]
    wrong_def = gl[2][1]
    use_true = rng.random() < 0.5
    items.append(dict(type="true_false", name=f"True or False: {ft_term}", difficulty=base,
        description="Decide whether the statement is true or false.", hints=["Think about the definition."],
        payload=dict(statement=f"{ft_term} is {ft_def if use_true else wrong_def}.", answer=use_true),
        explanation=f"{ft_term} is {ft_def}."))

    pairs = [[t, _cap(d)] for t, d in gl[:4]]
    items.append(dict(type="match", name=f"Match the Concepts: {c['title']}", difficulty=base,
        description="Match every term with its definition.", hints=["Start with the ones you are sure about."],
        payload=dict(pairs=pairs), explanation="; ".join(f"{a} → {b}" for a, b in pairs)))
    return items


# ------------------------------------------------------------------ quizzes
def quiz_questions(course, concept_keys, per_concept=1, salt=0):
    """Multiple-choice questions (glossary + predict-output) for the given concept indexes."""
    lang = course.runner_language
    rng = random.Random(course.id * 131 + salt)
    qs = []
    for ck in concept_keys:
        c = CURRICULUM[ck % 9]
        gl = c["glossary"]
        term, d = gl[rng.randrange(len(gl))]
        others = [x for (t, x) in gl if t != term]
        opts = [d] + rng.sample(others, 3)
        rng.shuffle(opts)
        qs.append(dict(kind="mcq", concept=ck, level=("Beginner", "Intermediate", "Advanced")[min(2, ck // 3)],
                       question=f"({c['title']}) Which statement best describes **{term}**?", options=[_cap(o) for o in opts],
                       correct_index=opts.index(d), explanation=f"{term}: {d}."))
        if per_concept > 1:
            code, out, _ = snippet_for(lang, ck)
            pool = [SNIPPETS[lang][i][1] for i in range(9) if SNIPPETS[lang][i][1] != out]
            wrong = rng.sample(pool, 3)
            o2 = [out] + wrong
            rng.shuffle(o2)
            qs.append(dict(kind="mcq", concept=ck, level=("Beginner", "Intermediate", "Advanced")[min(2, ck // 3)],
                           question=f"({c['title']}) What does this program print?", code=code, language=lang,
                           options=o2, correct_index=o2.index(out), explanation=f"It prints `{out}`."))
    return qs


def chapter_quiz(course, ck):
    """5 distinct questions for one chapter: one per glossary term (shuffled) with a predict-the-output question mixed in."""
    c = CURRICULUM[ck % 9]
    lang = course.runner_language
    rng = random.Random(course.id * 977 + ck)
    gl = list(c["glossary"])
    rng.shuffle(gl)
    qs = []
    for term, d in gl[:4]:
        others = [x for (t, x) in c["glossary"] if t != term]
        opts = [d] + rng.sample(others, 3)
        rng.shuffle(opts)
        qs.append(dict(kind="mcq", concept=ck, question=f"Which statement best describes **{term}**?", options=[_cap(o) for o in opts],
                       correct_index=opts.index(d), explanation=f"{term}: {d}."))
    code, out, _ = snippet_for(lang, ck)
    pool = [SNIPPETS[lang][i][1] for i in range(9) if SNIPPETS[lang][i][1] != out]
    o2 = [out] + rng.sample(pool, 3)
    rng.shuffle(o2)
    qs.insert(2, dict(kind="mcq", concept=ck, question="What does this program print?", code=code, language=lang, options=o2,
                      correct_index=o2.index(out), explanation=f"It prints `{out}`."))
    for i, q in enumerate(qs):
        q["level"] = ("Beginner", "Beginner", "Intermediate", "Intermediate", "Advanced")[i]
    return qs


# ------------------------------------------------------------------ tutor
_STOP = set("the a an is are of to in on and or what how why does do can i you my me with for it this that be".split())


def _tokens(s):
    return {w for w in re.findall(r"[a-z]+", s.lower()) if w not in _STOP and len(w) > 2}


def tutor_reply(message, chapter=None, language=None):
    toks = _tokens(message)
    best, best_score = None, 0
    cands = range(9) if chapter is None else [chapter.concept_key % 9]
    for ck in (list(cands) + ([] if chapter is None else list(range(9)))):
        c = CURRICULUM[ck]
        for term, d in c["glossary"]:
            sc = len(toks & _tokens(term)) * 3 + len(toks & _tokens(d))
            if sc > best_score:
                best, best_score = (ck, term, d), sc
        for t in c["topics"]:
            sc = len(toks & _tokens(t)) * 2
            if sc > best_score:
                best, best_score = (ck, t, None), sc
    lang = language or (chapter.course.runner_language if chapter else "python")
    if lang not in SNIPPETS:
        lang = "python"
    if best:
        ck, term, d = best
        code, out, _ = snippet_for(lang, ck)
        head = f"**{term}** is {d}." if d else f"Let's talk about **{term}** ({CURRICULUM[ck]['title']})."
        return (f"{head}\n\nHere is a small {lang} example from *{CURRICULUM[ck]['title']}*:\n\n```{lang}\n{code}\n```\n\nOutput:\n```text\n{out}\n```\n\n"
                "_The AI tutor is offline right now (no API key or quota used up), so this answer comes from the built-in notes. Try rephrasing with a concept name, or try again later for a full explanation._")
    return ("I can't reach the AI tutor right now, and I couldn't match your question to the built-in notes. "
            "Try asking about a concept such as *variables*, *loops*, *functions*, *classes* or *exceptions*, or run your code in the Playground to see the actual error message.")


# ------------------------------------------------------------------ debugging (heuristic explanations)
ERROR_HELP = [
    (r"IndentationError|unexpected indent|expected an indented block", "Indentation problem", "Python uses indentation to group code. Make sure every line inside a block (if/for/def/class) is indented by the same number of spaces and that blocks after ':' are indented."),
    (r"SyntaxError.*(EOL|unterminated string|unterminated)|unclosed string|missing terminating|Unterminated string|unterminated string", "Unclosed string", "A string literal is missing its closing quote. Check that every opening quote has a matching closing quote."),
    (r"SyntaxError|syntax error|expected ';'|expected '\)'|';' expected|Parse error|Unexpected token|unexpected token|illegal start", "Syntax error", "The compiler/interpreter could not understand the structure of the code. Check the reported line and the line above it for a missing bracket, quote, colon or semicolon."),
    (r"NameError|ReferenceError|cannot find symbol|was not declared|undeclared identifier|Undefined variable|Unresolved reference|is not defined", "Undefined name", "You use a variable or function that does not exist yet. Check spelling and capitalisation, and make sure it is declared/imported before it is used."),
    (r"TypeError|cannot be applied|incompatible types|no match for 'operator|Type mismatch|Unsupported operand", "Type mismatch", "An operation received a value of the wrong type (for example adding a number to text). Convert values explicitly (int(), str(), parseInt…) before combining them."),
    (r"IndexError|ArrayIndexOutOfBounds|out of range|IndexOutOfBounds|Undefined (array )?offset", "Index out of range", "You accessed a position that does not exist. Valid indexes go from 0 to length-1; check loop bounds for off-by-one mistakes."),
    (r"KeyError|NoSuchElement|Undefined index|Undefined array key", "Missing key", "The key you looked up is not in the dictionary/map. Check the key spelling or use .get() / contains-checks first."),
    (r"ZeroDivisionError|ArithmeticException|division by zero|Division by zero|floating point exception|Floating point exception", "Division by zero", "A division or modulo used 0 as the divisor. Check the value before dividing."),
    (r"ValueError|NumberFormatException|invalid literal|InputMismatch", "Invalid value", "A function got a value of the right type but wrong content (for example int('abc')). Validate or catch the error."),
    (r"AttributeError|has no attribute|undefined method|is not a function|Call to undefined method", "Missing attribute / method", "The object has no attribute or method with that name. Check spelling, the object's type and the class definition."),
    (r"ModuleNotFoundError|ImportError|Cannot find module|ClassNotFound|No such file or directory", "Missing module / file", "A module, class or file could not be found. Check the name and that it is installed or in the right place."),
    (r"NullPointerException|null pointer|Cannot read propert|of undefined|of null|Segmentation fault|segfault", "Null / invalid reference", "You used a value that is null/undefined or an invalid pointer. Initialise variables before use and check for null."),
    (r"RecursionError|StackOverflow|Maximum call stack", "Infinite recursion", "A function keeps calling itself without reaching a stopping condition. Add or fix the base case."),
    (r"Time limit exceeded", "Program takes too long", "The program ran past the time limit—likely an infinite loop or an inefficient algorithm. Check loop conditions are updated."),
]


def explain_error_text(stderr):
    for pat, title, text in ERROR_HELP:
        if re.search(pat, stderr or "", flags=re.I):
            return title, text
    return "Runtime problem", "The program stopped with an error. Read the last line of the message first—it names the problem—then follow the line number to the code that caused it."


def error_line(stderr):
    m = (re.search(r'line (\d+)', stderr or "") or re.search(r"(?:main\.\w+|Main\.\w+|\.php|\.js|\.kt|\.cpp):(\d+)", stderr or "")
         or re.search(r"\.(?:js|py|java|kt|cpp|php):(\d+)", stderr or ""))
    return int(m.group(1)) if m else None
