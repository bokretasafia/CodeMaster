"""Deterministic static analysis (no LLM): syntax, style, efficiency and readability hints."""
import ast
import re

from apps.sandbox.runner import norm_lang


def _issue(line, msg, severity="info", category="style", fix=None):
    return {"line": line, "message": msg, "severity": severity, "category": category, "fix": fix}


def python_syntax_error(code):
    try:
        ast.parse(code)
        return None
    except SyntaxError as e:
        return {"line": e.lineno or 1, "message": e.msg, "text": (e.text or "").rstrip()}


class _Visitor(ast.NodeVisitor):
    def __init__(self):
        self.issues = []
        self.loop_depth = 0

    def visit_FunctionDef(self, node):
        length = (getattr(node, "end_lineno", node.lineno) - node.lineno) + 1
        if length > 40:
            self.issues.append(_issue(node.lineno, f"Function '{node.name}' is {length} lines long; split it into smaller functions.", "warning", "readability"))
        if not ast.get_docstring(node) and not node.name.startswith("_"):
            self.issues.append(_issue(node.lineno, f"Function '{node.name}' has no docstring.", "info", "readability"))
        for d in node.args.defaults:
            if isinstance(d, (ast.List, ast.Dict, ast.Set)):
                self.issues.append(_issue(node.lineno, "Mutable default argument is shared between calls.", "warning", "correctness",
                                          "Use None as the default and create the list/dict inside the function."))
        self.generic_visit(node)

    visit_AsyncFunctionDef = visit_FunctionDef

    def _loop(self, node):
        self.loop_depth += 1
        if self.loop_depth >= 3:
            self.issues.append(_issue(node.lineno, "Three nested loops: complexity may be O(n³). Consider a different algorithm or data structure.", "warning", "efficiency"))
        for child in ast.walk(node):
            if isinstance(child, ast.AugAssign) and isinstance(child.op, ast.Add) and isinstance(child.value, (ast.Constant, ast.JoinedStr)) \
                    and isinstance(getattr(child.value, "value", ""), str):
                self.issues.append(_issue(child.lineno, "String concatenation inside a loop is O(n²). Collect parts in a list and use ''.join().", "info", "efficiency"))
                break
        self.generic_visit(node)
        self.loop_depth -= 1

    visit_For = visit_While = _loop

    def visit_ExceptHandler(self, node):
        if node.type is None:
            self.issues.append(_issue(node.lineno, "Bare 'except:' hides bugs and catches KeyboardInterrupt.", "warning", "correctness", "Catch a specific exception such as ValueError."))
        self.generic_visit(node)

    def visit_Compare(self, node):
        for op, comp in zip(node.ops, node.comparators):
            if isinstance(op, (ast.Eq, ast.NotEq)) and isinstance(comp, ast.Constant) and comp.value is None:
                self.issues.append(_issue(node.lineno, "Compare with None using 'is' / 'is not'.", "info", "style"))
        self.generic_visit(node)

    def visit_For_range_len(self, node):
        pass

    def visit_Call(self, node):
        if isinstance(node.func, ast.Name) and node.func.id in ("eval", "exec"):
            self.issues.append(_issue(node.lineno, f"Avoid {node.func.id}(): it can execute arbitrary code.", "warning", "security"))
        self.generic_visit(node)

    def visit_ImportFrom(self, node):
        if any(a.name == "*" for a in node.names):
            self.issues.append(_issue(node.lineno, "Wildcard imports pollute the namespace.", "info", "style", "Import only the names you need."))


def _range_len(tree):
    out = []
    for n in ast.walk(tree):
        if isinstance(n, ast.For) and isinstance(n.iter, ast.Call) and getattr(n.iter.func, "id", "") == "range":
            a = n.iter.args
            if a and isinstance(a[0], ast.Call) and getattr(a[0].func, "id", "") == "len":
                out.append(_issue(n.lineno, "range(len(x)) – iterate directly (for item in x) or use enumerate().", "info", "readability"))
    return out


def analyze(language, code):
    lang = norm_lang(language)
    issues = []
    lines = code.split("\n")
    if lang == "python":
        err = python_syntax_error(code)
        if err:
            return [_issue(err["line"], f"SyntaxError: {err['message']}", "error", "syntax")]
        tree = ast.parse(code)
        v = _Visitor()
        v.visit(tree)
        issues += v.issues + _range_len(tree)
        names = {n.id: n for n in ast.walk(tree) if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Store)}
        loads = {n.id for n in ast.walk(tree) if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Load)}
        for name, node in names.items():
            if name not in loads and not name.startswith("_") and name not in ("i", "j", "k"):
                issues.append(_issue(node.lineno, f"Variable '{name}' is assigned but never used.", "info", "readability"))
    else:
        for i, l in enumerate(lines, 1):
            if lang == "javascript":
                if re.search(r"\bvar\s", l):
                    issues.append(_issue(i, "Prefer let/const over var.", "info", "style"))
                if re.search(r"[^=!]==[^=]", l):
                    issues.append(_issue(i, "Use === instead of == to avoid type-coercion surprises.", "info", "correctness"))
            if lang == "cpp" and "using namespace std" in l:
                issues.append(_issue(i, "'using namespace std;' can cause name clashes in larger programs.", "info", "style"))
            if lang == "cpp" and re.search(r"\bgets\s*\(", l):
                issues.append(_issue(i, "gets() is unsafe and removed from C++.", "warning", "security"))
            if lang == "java" and re.search(r"catch\s*\(\s*Exception\s", l):
                issues.append(_issue(i, "Catching the generic Exception hides bugs; catch specific types.", "info", "correctness"))
            if lang == "php" and re.search(r"\b(mysql_query|eval)\s*\(", l):
                issues.append(_issue(i, "Deprecated/dangerous function.", "warning", "security"))
        depth = 0
        for i, l in enumerate(lines, 1):
            if re.search(r"\b(for|while)\b", l):
                depth += 1
                if depth >= 3:
                    issues.append(_issue(i, "Deeply nested loops may be slow.", "warning", "efficiency"))
            if l.strip() == "}":
                depth = max(0, depth - 1)
    for i, l in enumerate(lines, 1):
        if len(l) > 110:
            issues.append(_issue(i, f"Line is {len(l)} characters long; keep lines under ~100.", "info", "readability"))
        if l != l.rstrip() and l.strip():
            issues.append(_issue(i, "Trailing whitespace.", "info", "style"))
    return issues[:40]


def style_score(issues):
    """0-100 score used as the 'quality' share of coding-exercise grades."""
    penalty = sum({"error": 40, "warning": 8, "info": 2}.get(i["severity"], 2) for i in issues)
    return max(0, 100 - penalty)
