from django.conf import settings
from django.db import models

from apps.core.constants import EXERCISE_TYPES


class Exercise(models.Model):
    ORIGINS = [("seed", "Built-in"), ("ai", "AI-generated"), ("community", "Community"), ("challenge", "Challenge")]
    STATUS = [("approved", "Approved"), ("pending", "Pending review"), ("rejected", "Rejected")]
    chapter = models.ForeignKey("courses.Chapter", on_delete=models.CASCADE, related_name="exercises")
    order = models.PositiveSmallIntegerField(default=0)
    name = models.CharField(max_length=140)
    type = models.CharField(max_length=20, choices=EXERCISE_TYPES)
    difficulty = models.PositiveSmallIntegerField(default=1)      # 1-5 stars
    level = models.CharField(max_length=20, blank=True, default="")   # Beginner/Intermediate/Advanced ("" = all levels)
    description = models.TextField()
    hints = models.JSONField(default=list)
    payload = models.JSONField(default=dict)                      # type specific (see validators.py) – contains answers!
    explanation = models.TextField(blank=True, default="")
    origin = models.CharField(max_length=10, choices=ORIGINS, default="seed")
    verified = models.BooleanField(default=True)                   # solution executed successfully by the runner
    status = models.CharField(max_length=10, choices=STATUS, default="approved")
    author = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="authored_exercises")
    for_user = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.CASCADE, related_name="+")
    review_note = models.CharField(max_length=200, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["chapter", "order", "id"]
        constraints = [models.UniqueConstraint(fields=["chapter", "level", "type"], condition=models.Q(origin__in=["seed", "ai"]),
                                               name="uniq_generated_exercise")]

    def __str__(self):
        return self.name


class Submission(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="submissions")
    exercise = models.ForeignKey(Exercise, on_delete=models.CASCADE, related_name="submissions")
    answer = models.JSONField(default=dict)
    score = models.PositiveSmallIntegerField(default=0)
    passed = models.BooleanField(default=False)
    attempt_no = models.PositiveSmallIntegerField(default=1)
    feedback = models.JSONField(default=dict)
    seconds_spent = models.PositiveIntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
