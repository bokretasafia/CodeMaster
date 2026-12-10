from rest_framework import serializers
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.generics import ListAPIView, RetrieveDestroyAPIView

from apps.courses.models import Chapter
from apps.exercises.models import Exercise
from apps.sandbox.runner import EXT, is_available, norm_lang, run_code
from . import generators as G, offline, prompts as P, static
from .client import AIUnavailable, gemini
from .models import ChatMessage, ChatSession


def tutor_system(user, chapter=None, exercise=None, code=None, language=None):
    ctx = []
    if chapter:
        ctx.append(f"The learner is studying {chapter.course.name}, chapter \"{chapter.title}\" (topics: {', '.join(chapter.topics)}).")
    if exercise:
        ctx.append(f"They are working on the exercise \"{exercise.name}\": {exercise.description[:800]}. Do NOT reveal the full solution; give hints.")
    if code:
        ctx.append(f"Their current code ({language or 'unknown language'}):\n<user_code>\n{code[:5000]}\n</user_code>")
    return P.SYSTEM_TUTOR.format(level=user.programming_level, english=user.english_level, context="\n".join(ctx))


class ChatView(APIView):
    throttle_scope = "ai"

    def post(self, request):
        msg = str(request.data.get("message", "")).strip()
        if not msg:
            return Response({"message": "Message is empty.", "errors": {}}, status=400)
        if len(msg) > 4000:
            return Response({"message": "Message too long (max 4000 characters).", "errors": {}}, status=400)
        chapter = Chapter.objects.filter(pk=request.data.get("chapter_id")).select_related("course").first() if request.data.get("chapter_id") else None
        exercise = Exercise.objects.filter(pk=request.data.get("exercise_id")).first() if request.data.get("exercise_id") else None
        code, language = request.data.get("code"), request.data.get("language")
        session = None
        if request.data.get("session_id"):
            session = ChatSession.objects.filter(pk=request.data["session_id"], user=request.user).first()
        if not session:
            session = ChatSession.objects.create(user=request.user, chapter=chapter, kind="chapter" if chapter else "tutor", title=msg[:60])
        history = [{"role": m.role, "text": m.content} for m in session.messages.order_by("-id")[:10]][::-1]
        ChatMessage.objects.create(session=session, role="user", content=msg)
        offline_flag = False
        try:
            reply = gemini.generate(system=tutor_system(request.user, chapter, exercise, code, language), contents=history + [{"role": "user", "text": msg}],
                                    temperature=0.5, max_tokens=1500, kind="chat")
        except AIUnavailable:
            reply, offline_flag = offline.tutor_reply(msg, chapter, language), True
        ChatMessage.objects.create(session=session, role="assistant", content=reply, offline=offline_flag)
        session.save(update_fields=["updated_at"])
        return Response({"session_id": session.id, "reply": reply, "offline": offline_flag})


class SessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChatSession
        fields = ["id", "kind", "chapter", "title", "updated_at"]


class SessionListView(ListAPIView):
    serializer_class = SessionSerializer

    def get_queryset(self):
        qs = ChatSession.objects.filter(user=self.request.user)
        if self.request.query_params.get("chapter_id"):
            qs = qs.filter(chapter_id=self.request.query_params["chapter_id"])
        elif self.request.query_params.get("kind") == "tutor":
            qs = qs.filter(kind="tutor")
        return qs[:30]


class SessionDetailView(RetrieveDestroyAPIView):
    serializer_class = SessionSerializer

    def get_queryset(self):
        return ChatSession.objects.filter(user=self.request.user)

    def retrieve(self, request, *a, **kw):
        s = self.get_object()
        return Response({**SessionSerializer(s).data, "messages": [{"role": m.role, "content": m.content, "offline": m.offline} for m in s.messages.all()]})


def _code_input(request):
    lang = norm_lang(request.data.get("language", "python"))
    code = str(request.data.get("code", ""))
    if lang not in EXT:
        raise serializers.ValidationError({"language": "Unsupported language"})
    if not code.strip():
        raise serializers.ValidationError({"code": "Paste some code first."})
    if len(code) > 20000:
        raise serializers.ValidationError({"code": "Code is too long (max 20,000 characters)."})
    return lang, code


class DebugView(APIView):
    """Error Debugging & Explanation: really runs the code, then explains the failure (LLM, with heuristic fallback)."""
    throttle_scope = "ai"

    def post(self, request):
        lang, code = _code_input(request)
        stdin = str(request.data.get("stdin", ""))[:5000]
        intent = str(request.data.get("expected_behavior", ""))[:500]
        run = run_code(lang, code, stdin) if is_available(lang) else None
        issues = static.analyze(lang, code)
        failed = bool(run and (run["exit_code"] not in (0, None) or run["timed_out"]))
        if run is None:
            err_text = next((i["message"] for i in issues if i["severity"] == "error"), "")
            failed = bool(err_text)
        else:
            err_text = run["stderr"]
        out = {"run": run, "static_issues": issues, "failed": failed, "ai": False, "summary": "", "errors": [], "corrected_code": "", "tips": []}
        if not failed and not intent:
            out["summary"] = "Your code ran without errors." if run else "Execution is not available for this language on the server, but no syntax errors were found by static analysis."
            return Response(out)
        data = None
        try:
            output = (err_text or (run or {}).get("stdout", ""))[:3000]
            if intent:
                output += f"\n(The learner says the program should: {intent})"
            data = gemini.generate_json(P.DEBUG.format(language=lang, code=code, output=output, level=request.user.programming_level), system=P.SYSTEM_JSON,
                                        temperature=0.2, kind="debug")
            out.update(ai=True, summary=str(data.get("summary", "")), corrected_code=str(data.get("corrected_code", "")),
                       tips=[str(t) for t in data.get("tips", [])][:3],
                       errors=[{"line": e.get("line"), "kind": str(e.get("kind", "")), "message": str(e.get("message", "")),
                                "explanation": str(e.get("explanation", "")), "fix": str(e.get("fix", ""))} for e in data.get("errors", []) if isinstance(e, dict)][:6])
        except (AIUnavailable, AttributeError, TypeError):
            data = None
        if not out["errors"]:
            title, text = offline.explain_error_text(err_text)
            out.update(ai=False, summary=f"{title}. {text}",
                       errors=[{"line": offline.error_line(err_text), "kind": title, "message": (err_text.strip().split("\n") or [""])[-1][:300],
                                "explanation": text, "fix": "Fix the reported line, then run again."}] if err_text else [],
                       tips=["Read the LAST line of an error message first.", "Fix one error at a time and re-run."])
        return Response(out)


class OptimizeView(APIView):
    """Code Optimization & Best Practices."""
    throttle_scope = "ai"

    def post(self, request):
        lang, code = _code_input(request)
        issues = static.analyze(lang, code)
        out = {"static_issues": issues, "ai": False, "summary": "", "complexity": None, "issues": [], "improved_code": "", "best_practices": [],
               "score": static.style_score(issues)}
        try:
            hints = "; ".join(f"line {i['line']}: {i['message']}" for i in issues[:8]) or "none"
            d = gemini.generate_json(P.OPTIMIZE.format(language=lang, code=code, hints=hints), system=P.SYSTEM_JSON, temperature=0.2, kind="optimize")
            out.update(ai=True, summary=str(d.get("summary", "")), complexity=d.get("complexity"), improved_code=str(d.get("improved_code", "")),
                       best_practices=[str(b) for b in d.get("best_practices", [])][:6],
                       issues=[{"category": str(i.get("category", "style")), "line": i.get("line"), "message": str(i.get("message", "")),
                                "suggestion": str(i.get("suggestion", ""))} for i in d.get("issues", []) if isinstance(i, dict)][:12])
            if isinstance(d.get("score"), (int, float)):
                out["score"] = max(0, min(100, int(d["score"])))
        except (AIUnavailable, AttributeError, TypeError):
            out["issues"] = [{"category": i["category"], "line": i["line"], "message": i["message"], "suggestion": i.get("fix") or ""} for i in issues]
            out["summary"] = ("Static analysis only (AI unavailable). " + (f"Found {len(issues)} suggestion(s)." if issues else "No problems found by the built-in checks."))
            out["best_practices"] = ["Use meaningful names for variables and functions.", "Keep functions short and focused on one task.",
                                     "Avoid repeating code: extract helpers.", "Handle errors explicitly instead of ignoring them.",
                                     "Prefer built-in library functions over hand-written loops where they are clearer."]
        return Response(out)


class StatusView(APIView):
    def get(self, request):
        return Response({"configured": gemini.configured(), "calls_today": gemini.calls_today()})
