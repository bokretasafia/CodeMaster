from apps.exercises.models import Exercise
from apps.sandbox.runner import is_available
from .base import Base


def correct_answer(ex):
    p, t = ex.payload, ex.type
    return {"mcq": lambda: {"choice": p["correct_index"]},
            "true_false": lambda: {"choice": p["answer"]},
            "match": lambda: {"pairs": {a: b for a, b in p["pairs"]}},
            "identify_error": lambda: {"line": p["correct_line"], "type": p["correct_type"]},
            "predict_output": lambda: {"text": p["expected_output"]},
            "complete_code": lambda: {"code": p["solution"]},
            "spot_error": lambda: {"code": p["solution"], "explanation": "The string on line %d is missing its closing quote" % p["error_line"]},
            "explain_code": lambda: {"text": " ".join(kw for k in p["key_points"] for kw in k["keywords"]) + " this program prints the output using the statement"},
            "write_code": lambda: None}[t]()


class CourseTests(Base):
    def test_course_listing_detail_chapter(self):
        c = self.signup()
        r = c.get("/api/courses/")
        self.assertEqual(len(r.data), 6)
        self.assertEqual(r.data[0]["chapters_count"], 9)
        d = c.get("/api/courses/python/").data
        self.assertEqual(len(d["chapters"]), 9)
        self.assertFalse(d["started"])
        ch = self.chapter()
        det = c.get(f"/api/chapters/{ch.id}/").data
        self.assertEqual(det["course"]["slug"], "python")
        self.assertIsNone(det["prev_id"]); self.assertIsNotNone(det["next_id"])
        self.assertTrue(c.get("/api/courses/python/").data["started"])   # visiting marks resume point
        self.assertEqual(c.get("/api/courses/?q=jav").data[0]["name"], "JavaScript")

    def test_lecture_revision_favorites_resources(self):
        c = self.signup()
        ch = self.chapter()
        lec = c.get(f"/api/chapters/{ch.id}/lecture/").data
        self.assertIn("```python", lec["markdown"]); self.assertEqual(lec["source"], "template")
        self.assertEqual(lec["level"], "Beginner")
        r = c.post(f"/api/chapters/{ch.id}/lecture/complete/")
        self.assertEqual(r.data["xp_gained"], 5)
        self.assertEqual(c.post(f"/api/chapters/{ch.id}/lecture/complete/").data["xp_gained"], 0)   # no XP farming
        self.assertEqual(r.data["progress"]["percent"] >= 20, True)
        rev = c.get(f"/api/chapters/{ch.id}/revision/").data
        self.assertTrue(rev["key_concepts"]); self.assertTrue(rev["snippets"]); self.assertEqual(len(rev["related"]["exercises"]), 5)
        self.assertTrue(c.post("/api/courses/python/favorite/").data["is_favorite"])
        self.assertTrue(c.post(f"/api/chapters/{ch.id}/save/").data["is_saved"])
        fav = c.get("/api/favorites/").data
        self.assertEqual(fav["courses"][0]["slug"], "python"); self.assertEqual(fav["chapters"][0]["id"], ch.id)
        self.assertEqual(len(c.get("/api/courses/?favorites=1").data), 1)
        self.assertFalse(c.post("/api/courses/python/favorite/").data["is_favorite"])
        from rest_framework.test import APIClient
        pub = APIClient()
        arts = pub.get("/api/resources/").data
        self.assertGreaterEqual(len(arts), 10)
        self.assertIn("body_md", pub.get(f"/api/resources/{arts[0]['slug']}/").data)
        self.assertEqual(pub.get("/api/resources/?tag=sql").data[0]["slug"], "sql-in-ten-minutes")


class ExerciseTests(Base):
    def test_nine_exercise_types_all_gradable(self):
        c = self.signup()
        ch = self.chapter(order=4)
        lst = c.get(f"/api/chapters/{ch.id}/exercises/").data
        types = [e["type"] for e in lst["exercises"]]
        self.assertEqual(types, ["complete_code", "predict_output", "write_code", "spot_error", "explain_code", "identify_error", "mcq", "true_false", "match"])
        for item in lst["exercises"]:
            d = c.get(f"/api/exercises/{item['id']}/").data
            blob = str(d["payload"])
            for secret in ("'solution'", "correct_index", "expected_output", "key_points", "correct_line"):
                self.assertNotIn(secret, blob)        # answers never leak to the client
            ex = Exercise.objects.get(pk=item["id"])
            ans = correct_answer(ex)
            if ans is None:
                continue
            r = c.post(f"/api/exercises/{item['id']}/submit/", {"answer": ans}, format="json")
            self.assertEqual(r.status_code, 200, r.data)
            if ex.type in ("complete_code", "spot_error") and not is_available("python"):
                continue
            self.assertTrue(r.data["passed"], (ex.type, r.data))
            self.assertGreater(r.data["xp_gained"], 0)
        me = c.get("/api/auth/me/").data
        self.assertGreater(me["xp"], 0); self.assertEqual(me["current_streak"], 1)
        rep = c.get("/api/progress/report/").data
        self.assertGreaterEqual(rep["totals"]["exercises_completed"], 8)
        self.assertIn("first_steps", [b["code"] for b in rep["badges"] if b["earned_at"]])

    def test_finishing_a_chapter_grants_chapter_master(self):
        from apps.accounts.models import User
        from apps.exercises.models import Submission
        c = self.signup()
        ch = self.chapter(order=2)
        items = c.get(f"/api/chapters/{ch.id}/exercises/").data["exercises"]
        c.post(f"/api/chapters/{ch.id}/lecture/complete/")
        u = User.objects.get(email="ada@example.com")
        last = next(i for i in items if i["type"] == "mcq")
        for i in items:
            if i["id"] != last["id"]:
                Submission.objects.create(user=u, exercise_id=i["id"], score=100, passed=True)
        r = c.post(f"/api/exercises/{last['id']}/submit/", {"answer": correct_answer(Exercise.objects.get(pk=last["id"]))}, format="json").data
        self.assertEqual(r["chapter_progress"]["percent"], 100)
        self.assertIn("chapter_master", r["new_badges"])
        self.assertEqual(c.get("/api/progress/report/").data["totals"]["chapters_completed"], 1)

    def test_wrong_answers_hide_solution_and_no_xp_farming(self):
        c = self.signup()
        ch = self.chapter()
        items = c.get(f"/api/chapters/{ch.id}/exercises/").data["exercises"]
        mcq = next(i for i in items if i["type"] == "mcq")
        ex = Exercise.objects.get(pk=mcq["id"])
        wrong = (ex.payload["correct_index"] + 1) % len(ex.payload["options"])
        r = c.post(f"/api/exercises/{mcq['id']}/submit/", {"answer": {"choice": wrong}}, format="json").data
        self.assertFalse(r["passed"]); self.assertNotIn("correct_index", r["details"]); self.assertEqual(r["explanation"], "")
        self.assertIn("next_hint", r)
        r = c.post(f"/api/exercises/{mcq['id']}/submit/", {"answer": {"choice": ex.payload["correct_index"]}}, format="json").data
        self.assertTrue(r["passed"]); xp1 = r["xp_gained"]
        self.assertGreater(xp1, 0)
        r = c.post(f"/api/exercises/{mcq['id']}/submit/", {"answer": {"choice": ex.payload["correct_index"]}}, format="json").data
        self.assertEqual(r["xp_gained"], 0)

    def test_write_code_python_tests(self):
        if not is_available("python"):
            self.skipTest("python missing")
        c = self.signup()
        ch = self.chapter(order=2)
        items = c.get(f"/api/chapters/{ch.id}/exercises/").data["exercises"]
        wc = next(i for i in items if i["type"] == "write_code")
        det = c.get(f"/api/exercises/{wc['id']}/").data
        self.assertEqual(len(det["payload"]["visible_tests"]), 2); self.assertEqual(det["payload"]["hidden_tests"], 1)
        good = "a = int(input())\nb = int(input())\nprint(a + b)\n"
        r = c.post(f"/api/exercises/{wc['id']}/submit/", {"answer": {"code": good}, "use_ai": False}, format="json").data
        self.assertTrue(r["passed"], r); self.assertGreaterEqual(r["score"], 90)
        self.assertEqual(r["details"]["passed_tests"], 3)
        hard_coded = "print(7)\n"          # passes the first visible test only -> hidden tests catch it
        r = c.post(f"/api/exercises/{wc['id']}/submit/", {"answer": {"code": hard_coded}, "use_ai": False}, format="json").data
        self.assertFalse(r["passed"])
        t = c.post(f"/api/exercises/{wc['id']}/test/", {"code": good}, format="json").data
        self.assertEqual(t["passed"], 2); self.assertEqual(t["total"], 2)
        syntax = c.post(f"/api/exercises/{wc['id']}/submit/", {"answer": {"code": "print(("}}, format="json").data
        self.assertEqual(syntax["score"], 0); self.assertIn("compile_error", syntax["details"])
        self.assertEqual(len(c.get(f"/api/exercises/{wc['id']}/submissions/").data), 3)

    def test_adaptive_level_changes_difficulty_set(self):
        c = self.signup()
        ch = self.chapter()
        c.get(f"/api/chapters/{ch.id}/exercises/")
        self.assertEqual(Exercise.objects.filter(chapter=ch, level="Beginner").count(), 9)
        c.patch("/api/auth/me/", {"programming_level": "Advanced"}, format="json")
        from apps.learning.models import UserSkill
        UserSkill.objects.update(ability=0.9)
        lst = c.get(f"/api/chapters/{ch.id}/exercises/").data
        self.assertEqual(lst["level"], "Advanced")
        self.assertEqual(Exercise.objects.filter(chapter=ch, level="Advanced").count(), 9)

    def test_community_exercise_moderation(self):
        s, m = self.signup(), self.signup("mentor@example.com", name="Mentor")
        from apps.accounts.models import User
        User.objects.filter(email="mentor@example.com").update(role="mentor")
        ch = self.chapter()
        body = {"chapter_id": ch.id, "type": "mcq", "name": "My question", "difficulty": 2, "description": "Pick one",
                "payload": {"question": "2+2?", "options": ["3", "4", "5"], "correct_index": 1}}
        r = s.post("/api/community/exercises/", body, format="json")
        self.assertEqual(r.status_code, 201, r.data)
        eid = r.data["id"]
        self.assertEqual(s.get(f"/api/chapters/{ch.id}/exercises/").data["exercises"].__len__(), 9)   # pending is hidden
        self.assertEqual(s.get("/api/mentor/pending/").status_code, 403)
        self.assertEqual(len(m.get("/api/mentor/pending/").data), 1)
        self.assertEqual(m.post(f"/api/mentor/exercises/{eid}/review/", {"approve": True}, format="json").status_code, 200)
        self.assertEqual(len(s.get(f"/api/chapters/{ch.id}/exercises/").data["exercises"]), 10)
        bad = dict(body, payload={"question": "x", "options": ["a"], "correct_index": 5})
        self.assertEqual(s.post("/api/community/exercises/", bad, format="json").status_code, 400)


class AssessmentTests(Base):
    def test_placement_sets_level_and_recommends_chapter(self):
        c = self.signup()
        q = c.get("/api/assessment/placement/?course=python").data
        self.assertEqual(len(q["questions"]), 9)
        self.assertNotIn("correct_index", str(q))
        from apps.assessment.models import Quiz
        quiz = Quiz.objects.get(pk=q["id"])
        answers = [qq.get("correct_index") if qq["kind"] == "mcq" else "A compiler translates the whole program to machine code before running; an interpreter runs it line by line" for qq in quiz.questions]
        r = c.post(f"/api/assessment/quizzes/{q['id']}/submit/", {"answers": answers}, format="json").data
        self.assertEqual(r["score"], 100); self.assertEqual(r["level"], "Advanced")
        me = c.get("/api/auth/me/").data
        self.assertEqual(me["programming_level"], "Advanced"); self.assertTrue(me["placement_completed"])
        self.assertIsNotNone(r["recommended_chapter_id"])
        self.assertEqual(c.post(f"/api/assessment/quizzes/{q['id']}/submit/", {"answers": [0]}, format="json").status_code, 400)
        low = c.post(f"/api/assessment/quizzes/{q['id']}/submit/", {"answers": [None] * 9}, format="json").data
        self.assertEqual(low["score"], 0); self.assertEqual(low["level"], "Beginner")

    def test_chapter_quiz_sets_chapter_level(self):
        c = self.signup()
        ch = self.chapter(order=5)
        q = c.get(f"/api/chapters/{ch.id}/quiz/").data
        self.assertEqual(len(q["questions"]), 5)
        from apps.assessment.models import Quiz
        ans = [x["correct_index"] for x in Quiz.objects.get(pk=q["id"]).questions]
        r = c.post(f"/api/assessment/quizzes/{q['id']}/submit/", {"answers": ans}, format="json").data
        self.assertEqual(r["chapter_level"], "Advanced")
        self.assertEqual(c.get(f"/api/chapters/{ch.id}/exercises/").data["level"], "Advanced")   # quiz tunes difficulty


class LearningTests(Base):
    def test_dashboard_leaderboard_path_challenges_certificate(self):
        c = self.signup()
        d = c.get("/api/dashboard/").data
        self.assertEqual(len(d["courses"]), 6); self.assertEqual(len(d["courses"][0]["chapters"]), 9)
        self.assertEqual(d["recommendations"][0]["kind"], "placement")
        ch = self.chapter()
        for e in c.get(f"/api/chapters/{ch.id}/exercises/").data["exercises"]:
            ex = Exercise.objects.get(pk=e["id"])
            if ex.type in ("mcq", "true_false", "match", "identify_error", "predict_output"):
                c.post(f"/api/exercises/{e['id']}/submit/", {"answer": correct_answer(ex)}, format="json")
        lb = c.get("/api/leaderboard/?scope=weekly").data
        self.assertEqual(lb["entries"][0]["username"], "Ada Lovelace"); self.assertTrue(lb["entries"][0]["is_me"]); self.assertEqual(lb["me"]["rank"], 1)
        for scope in ("all", "streak"):
            self.assertEqual(c.get(f"/api/leaderboard/?scope={scope}").status_code, 200)
        p = c.get("/api/learning-path/").data
        self.assertEqual(p["goal"], "beginner_to_advanced"); self.assertEqual(p["steps"][0]["status"], "current")
        self.assertEqual(c.post("/api/learning-path/", {"goal": "systems"}, format="json").status_code, 200)
        self.assertEqual(c.get("/api/learning-path/").data["steps"][0]["course_name"], "C++")
        ch_ = c.get("/api/challenges/").data
        self.assertEqual(len(ch_["daily"]), 1); self.assertGreaterEqual(len(ch_["weekly"]), 1)
        self.assertEqual(len(c.get("/api/challenges/").data["daily"]), 1)     # idempotent per day
        ex = Exercise.objects.get(pk=ch_["daily"][0]["exercise_id"])
        if ex.type != "write_code":
            xp0 = c.get("/api/auth/me/").data["xp"]
            c.post(f"/api/exercises/{ex.id}/submit/", {"answer": correct_answer(ex)}, format="json")
            self.assertTrue(c.get("/api/challenges/").data["daily"][0]["completed"])
        r = c.post("/api/courses/python/certificate/")
        self.assertEqual(r.status_code, 400)
        self.assertFalse(c.get("/api/courses/python/certificate/eligibility/").data["eligible"])
        rep = c.get("/api/progress/report/").data
        self.assertEqual(len(rep["timeline"]), 30); self.assertTrue(rep["by_type"]); self.assertIn("xp_percentile", rep["benchmark"])

    def test_certificate_issue_and_public_verification(self):
        c = self.signup()
        from apps.exercises.models import Submission
        from apps.exercises.generation import ensure_exercises
        from apps.learning.models import ChapterState
        from apps.accounts.models import User
        u = User.objects.get(email="ada@example.com")
        from apps.courses.models import Chapter
        for ch in Chapter.objects.filter(course__slug="python"):
            ChapterState.objects.create(user=u, chapter=ch, lecture_done=True)
            for ex in ensure_exercises(ch, "Beginner"):
                Submission.objects.create(user=u, exercise=ex, score=100, passed=True)
        r = c.post("/api/courses/python/certificate/")
        self.assertEqual(r.status_code, 201, r.data)
        from rest_framework.test import APIClient
        v = APIClient().get(f"/api/certificates/verify/{r.data['code']}/").data
        self.assertTrue(v["valid"]); self.assertEqual(v["holder"], "Ada Lovelace")
        self.assertEqual(APIClient().get("/api/certificates/verify/00000000-0000-0000-0000-000000000000/").status_code, 404)
        self.assertIn("course_complete", [b["code"] for b in c.get("/api/progress/report/").data["badges"] if b["earned_at"]])

    def test_mentor_dashboard_is_restricted(self):
        s = self.signup()
        self.assertEqual(s.get("/api/mentor/students/").status_code, 403)
        m = self.signup("m@example.com", name="Mentor")
        from apps.accounts.models import User
        User.objects.filter(email="m@example.com").update(role="mentor")
        r = m.get("/api/mentor/students/").data
        self.assertEqual(r["totals"]["students"], 1)
