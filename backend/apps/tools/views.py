from rest_framework import serializers
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.ai import prompts as P
from apps.ai.client import AIUnavailable, gemini
from apps.learning.gamification import award_activity
from . import catalog, http_tool, sql_tool


class HttpToolView(APIView):
    throttle_scope = "http_tool"

    def post(self, request):
        d = request.data
        url = str(d.get("url", "")).strip()
        if not url:
            raise serializers.ValidationError({"url": "Enter a URL."})
        headers = d.get("headers") if isinstance(d.get("headers"), dict) else {}
        try:
            out = http_tool.send(str(d.get("method", "GET")), url, headers, str(d.get("body", ""))[:50000] or None)
        except http_tool.Blocked as e:
            raise serializers.ValidationError({"url": str(e)})
        except Exception as e:  # network errors
            raise serializers.ValidationError(f"Request failed: {e.__class__.__name__}")
        award_activity(request.user, "api_tool", 2, daily_cap=3)
        return Response(out)


class SqlToolView(APIView):
    throttle_scope = "sql"

    def post(self, request):
        query, setup = str(request.data.get("query", "")), str(request.data.get("setup", ""))
        if len(query) + len(setup) > 20000:
            raise serializers.ValidationError("SQL is too long.")
        if not query.strip() and not setup.strip():
            raise serializers.ValidationError({"query": "Write a query first."})
        out = sql_tool.run(request.data.get("dataset", "students"), setup, query)
        if not out["error"]:
            award_activity(request.user, "sql_tool", 2, daily_cap=3)
        return Response(out)


class SqlDatasetsView(APIView):
    def get(self, request):
        return Response([{"key": k, "setup": v.strip()} for k, v in sql_tool.DATASETS.items()])


class LibrariesView(APIView):
    def get(self, request):
        return Response({"libraries": catalog.LIBRARIES, "presets": catalog.PRESETS})


class ExplainLibraryView(APIView):
    throttle_scope = "ai"

    def post(self, request):
        lib, lang, task = (str(request.data.get(k, ""))[:120] for k in ("library", "language", "task"))
        if not lib or not lang:
            raise serializers.ValidationError("Choose a library and a language.")
        try:
            text = gemini.generate(f"Explain how to use the {lib} library in {lang}. Learner task: {task or 'a typical beginner example'}. Include install command, a minimal runnable example and 3 common pitfalls. Markdown, under 300 words.",
                                   system=P.SYSTEM_TUTOR.format(level=request.user.programming_level, english=request.user.english_level, context=""), max_tokens=1500, kind="library")
            return Response({"markdown": text, "ai": True})
        except AIUnavailable:
            entry = next((l for l in catalog.LIBRARIES.get(lang, []) if l["name"].lower() == lib.lower()), None)
            if not entry:
                return Response({"markdown": "The AI helper is offline and this library isn't in the built-in catalog.", "ai": False})
            return Response({"markdown": f"### {entry['name']}\n{entry['purpose']}.\n\n**Install:** `{entry['install']}`\n\n```{lang}\n{entry['example']}\n```", "ai": False})
