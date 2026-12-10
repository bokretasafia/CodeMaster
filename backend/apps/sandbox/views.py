from rest_framework import serializers, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.learning.gamification import award_activity
from .models import Snippet
from .runner import available_languages, run_code, norm_lang, EXT


class RunView(APIView):
    throttle_scope = "run"

    def post(self, request):
        lang = norm_lang(request.data.get("language", "python"))
        if lang not in EXT:
            return Response({"message": f"Unsupported language '{lang}'.", "errors": {}}, status=400)
        code = str(request.data.get("code", ""))
        if not code.strip():
            return Response({"message": "Write some code first.", "errors": {}}, status=400)
        result = run_code(lang, code, str(request.data.get("stdin", ""))[:5000])
        if result.get("exit_code") == 0:
            award_activity(request.user, "run_code", 1, daily_cap=10)
        return Response(result)


class LanguagesView(APIView):
    def get(self, request):
        return Response(available_languages())


class SnippetSerializer(serializers.ModelSerializer):
    class Meta:
        model = Snippet
        fields = ["id", "title", "language", "code", "stdin", "created_at", "updated_at"]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate_language(self, v):
        v = norm_lang(v)
        if v not in EXT:
            raise serializers.ValidationError("Unsupported language")
        return v

    def validate_code(self, v):
        if len(v) > 60000:
            raise serializers.ValidationError("Code too large")
        return v


class SnippetViewSet(viewsets.ModelViewSet):
    serializer_class = SnippetSerializer

    def get_queryset(self):
        return Snippet.objects.filter(user=self.request.user)

    def perform_create(self, s):
        if self.get_queryset().count() >= 100:
            raise serializers.ValidationError("Snippet limit reached (100). Delete some first.")
        s.save(user=self.request.user)
