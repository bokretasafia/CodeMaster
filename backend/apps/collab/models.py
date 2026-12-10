import secrets
import string

from django.conf import settings
from django.db import models

ALPHABET = string.ascii_uppercase.replace("O", "").replace("I", "") + "23456789"


def new_code():
    return "".join(secrets.choice(ALPHABET) for _ in range(6))


class PairRoom(models.Model):
    code = models.CharField(max_length=6, unique=True, default=new_code)
    host = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="hosted_rooms")
    participants = models.ManyToManyField(settings.AUTH_USER_MODEL, related_name="pair_rooms", blank=True)
    driver = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    language = models.CharField(max_length=20, default="python")
    exercise = models.ForeignKey("exercises.Exercise", null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    code_text = models.TextField(blank=True, default="")
    chat = models.JSONField(default=list)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    MAX_PARTICIPANTS = 2

    class Meta:
        ordering = ["-updated_at"]
