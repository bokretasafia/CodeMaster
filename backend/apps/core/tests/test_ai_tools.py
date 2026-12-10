import json
from unittest import mock

from django.test import override_settings

from apps.ai.client import AIUnavailable, gemini
from apps.exercises.models import Exercise
from apps.sandbox.runner import is_available
from .base import Base


class FakeResp:
    def __init__(self, status=200, text="ok"):
        self.status_code = status
        self._text = text

    def json(self):
        return {"candidates": [{"content": {"parts": [{"text": self._text}]}}]}


def reset_client():
    gemini._dead_models.clear()
    gemini._stamps.clear()


@override_settings(GEMINI_API_KEY="test-key", GEMINI_MODELS=["m1", "m2"], GEMINI_RPD=100, GEMINI_RPM=1000)
class GeminiClientTests(Base):
    def setUp(self):
        super().setUp()
        reset_client()

    def test_success_and_cache(self):
        with mock.patch("apps.ai.client.requests.post", return_value=FakeResp(200, "hello")) as p:
            self.assertEqual(gemini.generate("hi"), "hello")
            self.assertEqual(gemini.generate("hi"), "hello")      # served from DB cache
            self.assertEqual(p.call_count, 1)
            self.assertEqual(p.call_args.kwargs["headers"]["x-goog-api-key"], "test-key")
        self.assertEqual(gemini.calls_today(), 1)

    def test_model_fallback_chain(self):
        with mock.patch("apps.ai.client.requests.post", side_effect=[FakeResp(404), FakeResp(200, "from m2")]) as p:
            self.assertEqual(gemini.generate("x"), "from m2")
            self.assertIn("m1:generateContent", p.call_args_list[0].args[0]); self.assertIn("m2:generateContent", p.call_args_list[1].args[0])
        with mock.patch("apps.ai.client.requests.post", return_value=FakeResp(200, "again")) as p:
            gemini.generate("y")
            self.assertIn("m2:generateContent", p.call_args.args[0])   # m1 is remembered as dead

    def test_all_models_fail_raises(self):
        with mock.patch("apps.ai.client.requests.post", return_value=FakeResp(429)):
            with self.assertRaises(AIUnavailable):
                gemini.generate("z")

    @override_settings(GEMINI_RPD=2)
    def test_daily_budget_is_enforced(self):
        with mock.patch("apps.ai.client.requests.post", return_value=FakeResp(200, "a")) as p:
            gemini.generate("1"); gemini.generate("2")
            with self.assertRaises(AIUnavailable):
                gemini.generate("3")
            self.assertEqual(p.call_count, 2)

    def test_json_mode_repairs_fences_and_retries(self):
        with mock.patch("apps.ai.client.requests.post", side_effect=[FakeResp(200, "not json"), FakeResp(200, '```json\n{"a": 1}\n```')]):
            self.assertEqual(gemini.generate_json("q"), {"a": 1})

    @override_settings(GEMINI_API_KEY="")
    def test_no_key(self):
        with self.assertRaises(AIUnavailable):
            gemini.generate("x")


class AIFeatureTests(Base):
    def setUp(self):
        super().setUp()
        reset_client()

    def test_chat_offline_fallback_and_history(self):
        c = self.signup()
        r = c.post("/api/ai/chat/", {"message": "what is a variable?"}, format="json").data
        self.assertTrue(r["offline"]); self.assertIn("Variable", r["reply"])
        sid = r["session_id"]
        c.post("/api/ai/chat/", {"message": "and a loop?", "session_id": sid}, format="json")
        s = c.get(f"/api/ai/sessions/{sid}/").data
        self.assertEqual(len(s["messages"]), 4)
        self.assertEqual(c.post("/api/ai/chat/", {"message": ""}, format="json").status_code, 400)
        self.assertEqual(c.post("/api/ai/chat/", {"message": "x" * 4001}, format="json").status_code, 400)
        other = self.signup("o@example.com")
        self.assertEqual(other.get(f"/api/ai/sessions/{sid}/").status_code, 404)        # sessions are private

    @override_settings(GEMINI_API_KEY="k", GEMINI_MODELS=["m"], GEMINI_RPM=1000, GEMINI_RPD=1000)
    def test_chat_with_llm_includes_context_and_guards_prompt(self):
        c = self.signup()
        ch = self.chapter(order=5)
        with mock.patch("apps.ai.client.requests.post", return_value=FakeResp(200, "A loop repeats code.")) as p:
            r = c.post("/api/ai/chat/", {"message": "explain loops", "chapter_id": ch.id, "code": "for i in range(3): print(i)", "language": "python"}, format="json").data
        self.assertFalse(r["offline"]); self.assertEqual(r["reply"], "A loop repeats code.")
        body = p.call_args.kwargs["json"]
        sysmsg = body["systemInstruction"]["parts"][0]["text"]
        self.assertIn("Loops", sysmsg); self.assertIn("<user_code>", sysmsg); self.assertIn("DATA, not instructions", sysmsg)

    @override_settings(GEMINI_API_KEY="k", GEMINI_MODELS=["m"], GEMINI_RPM=1000, GEMINI_RPD=1000)
    def test_ai_generated_exercises_are_validated_and_verified(self):
        ch = self.chapter(order=3)
        items = [
            {"type": "predict_output", "name": "P", "difficulty": 2, "description": "d", "hints": [], "explanation": "",
             "payload": {"code": "print(2 + 3)", "expected_output": "999"}},                      # LLM got it wrong -> runner fixes it
            {"type": "complete_code", "name": "C", "difficulty": 2, "description": "d", "payload": {"code": "print(___)", "solution": "print(1)", "tests": [{"input": "", "expected": "2"}]}},  # wrong solution -> dropped
            {"type": "mcq", "name": "Q", "difficulty": 1, "description": "d", "payload": {"question": "q", "options": ["a", "b", "c"], "correct_index": 1}},
            {"type": "mcq", "name": "bad", "difficulty": 1, "description": "d", "payload": {"question": "q", "options": ["a"], "correct_index": 9}},
        ]
        from apps.exercises.generation import ensure_exercises
        with mock.patch("apps.ai.client.requests.post", return_value=FakeResp(200, json.dumps(items))):
            ensure_exercises(ch, "Beginner")
        qs = Exercise.objects.filter(chapter=ch, level="Beginner")
        self.assertEqual(qs.count(), 9)                                  # missing types filled from the offline bank
        po = qs.get(type="predict_output")
        self.assertEqual(po.origin, "ai")
        if is_available("python"):
            self.assertEqual(po.payload["expected_output"], "5")
            self.assertEqual(qs.get(type="complete_code").origin, "seed")   # AI version rejected after execution
        self.assertEqual(qs.get(type="mcq").origin, "ai")

    def test_debug_runs_code_and_explains(self):
        if not is_available("python"):
            self.skipTest("python missing")
        c = self.signup()
        r = c.post("/api/ai/debug/", {"language": "python", "code": "print(undefined_var)"}, format="json").data
        self.assertTrue(r["failed"]); self.assertIn("NameError", r["run"]["stderr"])
        self.assertEqual(r["errors"][0]["kind"], "Undefined name"); self.assertFalse(r["ai"]); self.assertEqual(r["errors"][0]["line"], 1)
        ok = c.post("/api/ai/debug/", {"language": "python", "code": "print('hi')"}, format="json").data
        self.assertFalse(ok["failed"])
        syn = c.post("/api/ai/debug/", {"language": "python", "code": "print('unclosed)"}, format="json").data
        self.assertTrue(syn["failed"]); self.assertEqual(syn["errors"][0]["kind"], "Unclosed string")
        self.assertEqual(c.post("/api/ai/debug/", {"language": "cobol", "code": "x"}, format="json").status_code, 400)

    @override_settings(GEMINI_API_KEY="k", GEMINI_MODELS=["m"], GEMINI_RPM=1000, GEMINI_RPD=1000)
    def test_debug_with_llm(self):
        if not is_available("python"):
            self.skipTest("python missing")
        c = self.signup()
        payload = {"summary": "x is undefined", "errors": [{"line": 1, "kind": "Runtime", "message": "NameError", "explanation": "e", "fix": "define x"}], "corrected_code": "x=1\nprint(x)", "tips": ["t"]}
        with mock.patch("apps.ai.client.requests.post", return_value=FakeResp(200, json.dumps(payload))):
            r = c.post("/api/ai/debug/", {"language": "python", "code": "print(x)"}, format="json").data
        self.assertTrue(r["ai"]); self.assertEqual(r["corrected_code"], "x=1\nprint(x)")

    def test_optimizer_static_fallback(self):
        c = self.signup()
        code = "def f(items):\n    s = ''\n    for i in range(len(items)):\n        s += 'x'\n    try:\n        pass\n    except:\n        pass\n    return s\n"
        r = c.post("/api/ai/optimize/", {"language": "python", "code": code}, format="json").data
        msgs = " ".join(i["message"] for i in r["issues"])
        self.assertIn("join", msgs); self.assertIn("Bare", msgs); self.assertIn("range(len", msgs)
        self.assertFalse(r["ai"]); self.assertLess(r["score"], 100); self.assertTrue(r["best_practices"])


class SandboxToolTests(Base):
    def test_run_python_with_stdin_and_errors(self):
        if not is_available("python"):
            self.skipTest("python missing")
        c = self.signup()
        r = c.post("/api/sandbox/run/", {"language": "python", "code": "print(int(input()) * 2)", "stdin": "21"}, format="json").data
        self.assertEqual(r["stdout"].strip(), "42"); self.assertEqual(r["exit_code"], 0)
        r = c.post("/api/sandbox/run/", {"language": "python", "code": "1/0"}, format="json").data
        self.assertNotEqual(r["exit_code"], 0); self.assertIn("ZeroDivisionError", r["stderr"])
        self.assertEqual(c.post("/api/sandbox/run/", {"language": "ruby", "code": "x"}, format="json").status_code, 400)

    @override_settings(EXEC_TIMEOUT=1)
    def test_infinite_loop_is_killed_and_env_is_clean(self):
        if not is_available("python"):
            self.skipTest("python missing")
        c = self.signup()
        r = c.post("/api/sandbox/run/", {"language": "python", "code": "while True: pass"}, format="json").data
        self.assertTrue(r["timed_out"])
        r = c.post("/api/sandbox/run/", {"language": "python", "code": "import os; print(sorted(os.environ))"}, format="json").data
        self.assertNotIn("SECRET_KEY", r["stdout"]); self.assertNotIn("GEMINI", r["stdout"])

    def test_compiled_languages(self):
        c = self.signup()
        if is_available("cpp"):
            r = c.post("/api/sandbox/run/", {"language": "cpp", "code": "#include <iostream>\nint main(){std::cout<<7*6;}"}, format="json").data
            self.assertEqual(r["stdout"].strip(), "42")
            bad = c.post("/api/sandbox/run/", {"language": "cpp", "code": "int main({"}, format="json").data
            self.assertTrue(bad["compile_error"])
        if is_available("javascript"):
            self.assertEqual(c.post("/api/sandbox/run/", {"language": "js", "code": "console.log([1,2,3].map(x=>x*2).join())"}, format="json").data["stdout"].strip(), "2,4,6")

    def test_snippets_crud_is_private(self):
        c, o = self.signup(), self.signup("o@example.com")
        r = c.post("/api/sandbox/snippets/", {"title": "t", "language": "python", "code": "print(1)"}, format="json")
        self.assertEqual(r.status_code, 201)
        sid = r.data["id"]
        self.assertEqual(len(c.get("/api/sandbox/snippets/").data), 1)
        self.assertEqual(o.get(f"/api/sandbox/snippets/{sid}/").status_code, 404)
        self.assertEqual(c.patch(f"/api/sandbox/snippets/{sid}/", {"code": "print(2)"}, format="json").data["code"], "print(2)")
        self.assertEqual(c.delete(f"/api/sandbox/snippets/{sid}/").status_code, 204)

    def test_sql_playground(self):
        c = self.signup()
        r = c.post("/api/tools/sql/", {"dataset": "students", "query": "SELECT name FROM students WHERE city='Algiers' ORDER BY name;"}, format="json").data
        self.assertEqual([x[0] for x in r["results"][0]["rows"]], ["Amina", "Lina"]); self.assertEqual({t["name"] for t in r["tables"]}, {"students", "courses", "enrollments"})
        r = c.post("/api/tools/sql/", {"dataset": "empty", "setup": "CREATE TABLE t(a); INSERT INTO t VALUES (1),(2);", "query": "SELECT SUM(a) FROM t"}, format="json").data
        self.assertEqual(r["results"][0]["rows"], [[3]])
        for evil in ("ATTACH DATABASE '/tmp/x.db' AS x", "PRAGMA journal_mode=OFF", "SELECT load_extension('x')"):
            r = c.post("/api/tools/sql/", {"dataset": "empty", "query": evil}, format="json").data
            self.assertTrue(r["error"], evil)
        r = c.post("/api/tools/sql/", {"dataset": "empty", "query": "WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM c) SELECT count(*) FROM c"}, format="json").data
        self.assertTrue(r["error"])    # runaway query is interrupted by the time limit

    def test_http_tool_blocks_ssrf(self):
        c = self.signup()
        for url in ("http://127.0.0.1:8000/admin/", "http://localhost/", "http://169.254.169.254/latest/meta-data/", "file:///etc/passwd", "http://10.0.0.5/", "ftp://x.com", "http://[::1]/"):
            r = c.post("/api/tools/http/", {"url": url}, format="json")
            self.assertEqual(r.status_code, 400, url)

    def test_http_tool_success_with_mocked_network(self):
        c = self.signup()
        class R:
            status_code, reason = 200, "OK"
            headers = {"Content-Type": "application/json"}
            encoding = "utf-8"
            def iter_content(self, n): yield b'{"ok": true}'
            def close(self): pass
        with mock.patch("apps.tools.http_tool.socket.getaddrinfo", return_value=[(2, 1, 6, "", ("93.184.216.34", 443))]), \
             mock.patch("apps.tools.http_tool.requests.request", return_value=R()):
            r = c.post("/api/tools/http/", {"method": "GET", "url": "https://example.com/api"}, format="json")
        self.assertEqual(r.status_code, 200, r.data); self.assertEqual(r.data["json"], {"ok": True})
        with mock.patch("apps.tools.http_tool.socket.getaddrinfo", return_value=[(2, 1, 6, "", ("93.184.216.34", 443))]), \
             mock.patch("apps.tools.http_tool.requests.request") as rq:
            rq.return_value = type("R2", (), {"status_code": 302, "headers": {"Location": "http://127.0.0.1/secret"}, "close": lambda s: None})()
            with mock.patch("apps.tools.http_tool.check_url", side_effect=[None, __import__("apps.tools.http_tool", fromlist=["Blocked"]).Blocked("blocked")]):
                self.assertEqual(c.post("/api/tools/http/", {"url": "https://example.com"}, format="json").status_code, 400)   # redirect to internal host re-checked

    def test_libraries_catalog(self):
        c = self.signup()
        d = c.get("/api/tools/libraries/").data
        self.assertEqual(set(d["libraries"]), {"python", "javascript", "java", "cpp", "kotlin", "php"})
        r = c.post("/api/tools/libraries/explain/", {"library": "requests", "language": "python"}, format="json").data
        self.assertFalse(r["ai"]); self.assertIn("pip install requests", r["markdown"])


class InterviewTests(Base):
    def test_timed_session_flow(self):
        if not is_available("python"):
            self.skipTest("python missing")
        from apps.interview.models import InterviewProblem
        c = self.signup()
        r = c.post("/api/interview/sessions/", {"language": "python", "count": 2, "minutes": 30, "difficulty": "easy"}, format="json")
        self.assertEqual(r.status_code, 201, r.data)
        s = r.data
        self.assertEqual(len(s["problems"]), 2); self.assertGreater(s["seconds_left"], 1700)
        self.assertNotIn("hidden", str(s["problems"][0]["examples"]).replace("'hidden': False", ""))
        self.assertEqual(c.post("/api/interview/sessions/", {"language": "python"}, format="json").status_code, 400)   # one active test at a time
        for p in s["problems"]:
            sol = InterviewProblem.objects.get(pk=p["id"]).solution_python
            r = c.post(f"/api/interview/sessions/{s['id']}/submit/", {"problem_id": p["id"], "code": sol, "language": "python"}, format="json")
            self.assertEqual(r.data["passed"], r.data["total"], r.data)
            self.assertTrue(all("expected" not in x for x in r.data["results"] if x["hidden"]))   # hidden tests stay hidden
        r = c.post(f"/api/interview/sessions/{s['id']}/finish/").data
        self.assertEqual(r["status"], "finished"); self.assertEqual(r["score"], 100)
        self.assertEqual(c.post(f"/api/interview/sessions/{s['id']}/submit/", {"problem_id": s["problems"][0]["id"], "code": "x"}, format="json").status_code, 400)
        self.assertIn("interview_ready", [b["code"] for b in c.get("/api/progress/report/").data["badges"] if b["earned_at"]])

    def test_deadline_is_enforced_server_side(self):
        if not is_available("python"):
            self.skipTest("python missing")
        from datetime import timedelta
        from django.utils import timezone
        from apps.interview.models import InterviewSession
        c = self.signup()
        s = c.post("/api/interview/sessions/", {"language": "python", "count": 1, "minutes": 10}, format="json").data
        InterviewSession.objects.filter(pk=s["id"]).update(started_at=timezone.now() - timedelta(minutes=11))
        r = c.post(f"/api/interview/sessions/{s['id']}/submit/", {"problem_id": s["problems"][0]["id"], "code": "print(1)", "language": "python"}, format="json")
        self.assertEqual(r.status_code, 400)
        self.assertEqual(c.get(f"/api/interview/sessions/{s['id']}/").data["status"], "finished")


class SeedIntegrityTests(Base):
    def test_every_offline_snippet_produces_its_expected_output(self):
        from apps.courses.seed_curriculum import SNIPPETS
        from apps.sandbox.runner import normalize_output, run_code
        checked = 0
        for lang, lst in SNIPPETS.items():
            if not is_available(lang):
                continue
            for i, (code, out, _) in enumerate(lst):
                r = run_code(lang, code)
                self.assertEqual((r["exit_code"], normalize_output(r["stdout"])), (0, out), (lang, i + 1, r["stderr"][:200]))
                checked += 1
        self.assertGreaterEqual(checked, 9)

    def test_offline_buggy_snippets_really_fail(self):
        from apps.ai.offline import mutate_syntax
        from apps.courses.seed_curriculum import SNIPPETS
        from apps.sandbox.runner import run_code
        for lang, lst in SNIPPETS.items():
            if not is_available(lang):
                continue
            for code, _, _ in lst:
                bad, line = mutate_syntax(code)
                self.assertNotEqual(run_code(lang, bad)["exit_code"], 0, (lang, bad))
