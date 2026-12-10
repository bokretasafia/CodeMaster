from django.conf import settings
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from apps.ai.client import gemini
from apps.sandbox.runner import available_languages


@api_view(["GET"])
@permission_classes([AllowAny])
@throttle_classes([])
def health(request):
    return Response({
        "status": "ok",
        "ai": {"configured": bool(settings.GEMINI_API_KEY), "models": settings.GEMINI_MODELS,
               "calls_today": gemini.calls_today()},
        "execution": available_languages(),
        "google_login": bool(settings.GOOGLE_CLIENT_ID),
        "google_client_id": settings.GOOGLE_CLIENT_ID or None,
    })
