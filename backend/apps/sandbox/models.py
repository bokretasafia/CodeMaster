from django.conf import settings
from django.db import models


class Snippet(models.Model):
    """Saved playground code."""
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="snippets")
    title = models.CharField(max_length=120, default="Untitled")
    language = models.CharField(max_length=20, default="python")
    code = models.TextField(blank=True)
    stdin = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]
