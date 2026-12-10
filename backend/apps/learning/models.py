import uuid
from django.conf import settings
from django.db import models


class ChapterState(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="chapter_states")
    chapter = models.ForeignKey("courses.Chapter", on_delete=models.CASCADE, related_name="+")
    lecture_done = models.BooleanField(default=False)
    last_visited = models.DateTimeField(null=True, blank=True)
    quiz_best = models.PositiveSmallIntegerField(null=True, blank=True)
    quiz_level = models.CharField(max_length=20, blank=True, default="")   # level assigned by the chapter-start quiz

    class Meta:
        unique_together = ("user", "chapter")


class UserSkill(models.Model):
    """Adaptive-learning state: ability in [0,1] per course (Elo-like)."""
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="skills")
    course = models.ForeignKey("courses.Course", on_delete=models.CASCADE, related_name="+")
    ability = models.FloatField(default=0.3)
    attempts = models.PositiveIntegerField(default=0)

    class Meta:
        unique_together = ("user", "course")

    @property
    def level(self):
        return "Beginner" if self.ability < 0.4 else "Intermediate" if self.ability < 0.7 else "Advanced"


class XPEvent(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="xp_events")
    amount = models.IntegerField()
    reason = models.CharField(max_length=30)
    ref = models.CharField(max_length=60, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)


class UserBadge(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="badges")
    code = models.CharField(max_length=30)
    earned_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("user", "code")


class Challenge(models.Model):
    """Personalised daily / weekly coding challenge (a generated or picked Exercise assigned to one user)."""
    KINDS = [("daily", "Daily"), ("weekly", "Weekly")]
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="challenges")
    kind = models.CharField(max_length=6, choices=KINDS)
    period_key = models.CharField(max_length=12)     # 2026-12-04 or 2026-W49
    exercise = models.ForeignKey("exercises.Exercise", on_delete=models.CASCADE, related_name="+")
    reason = models.CharField(max_length=200, blank=True)
    bonus_xp = models.PositiveIntegerField(default=20)
    completed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class Certificate(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="certificates")
    course = models.ForeignKey("courses.Course", on_delete=models.CASCADE, related_name="+")
    code = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    score = models.PositiveSmallIntegerField(default=0)
    issued_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("user", "course")
