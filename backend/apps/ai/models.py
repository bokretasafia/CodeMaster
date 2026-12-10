from django.conf import settings
from django.db import models


class AICache(models.Model):
    key = models.CharField(max_length=64, unique=True)
    kind = models.CharField(max_length=24, default="")
    response = models.TextField()
    hits = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)


class AIUsage(models.Model):
    """Counts real Gemini HTTP calls per day so we never blow through the free-tier daily quota."""
    day = models.DateField(unique=True)
    calls = models.PositiveIntegerField(default=0)
    failures = models.PositiveIntegerField(default=0)


class ChatSession(models.Model):
    KINDS = [("tutor", "AI Tutor"), ("chapter", "Chapter assistant"), ("exercise", "Exercise help")]
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="chat_sessions")
    kind = models.CharField(max_length=10, choices=KINDS, default="tutor")
    chapter = models.ForeignKey("courses.Chapter", null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    title = models.CharField(max_length=120, default="New chat")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]


class ChatMessage(models.Model):
    session = models.ForeignKey(ChatSession, on_delete=models.CASCADE, related_name="messages")
    role = models.CharField(max_length=10)  # user | assistant
    content = models.TextField()
    offline = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["id"]
