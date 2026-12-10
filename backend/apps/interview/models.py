from django.conf import settings
from django.db import models


class InterviewProblem(models.Model):
    DIFFS = [("easy", "Easy"), ("medium", "Medium"), ("hard", "Hard")]
    slug = models.SlugField(unique=True)
    title = models.CharField(max_length=120)
    difficulty = models.CharField(max_length=6, choices=DIFFS)
    topics = models.JSONField(default=list)
    description = models.TextField()
    tests = models.JSONField(default=list)       # [{input, expected, hidden}] — language agnostic (stdin/stdout)
    minutes = models.PositiveSmallIntegerField(default=15)   # suggested time
    solution_python = models.TextField(blank=True, default="")


class InterviewSession(models.Model):
    STATUS = [("active", "Active"), ("finished", "Finished")]
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="interview_sessions")
    problems = models.ManyToManyField(InterviewProblem, related_name="sessions")
    language = models.CharField(max_length=20, default="python")
    minutes = models.PositiveSmallIntegerField(default=45)       # 0 = untimed practice
    started_at = models.DateTimeField(auto_now_add=True)
    finished_at = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=10, choices=STATUS, default="active")
    score = models.PositiveSmallIntegerField(null=True, blank=True)
    report = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["-started_at"]


class InterviewAttempt(models.Model):
    session = models.ForeignKey(InterviewSession, on_delete=models.CASCADE, related_name="attempts")
    problem = models.ForeignKey(InterviewProblem, on_delete=models.CASCADE)
    code = models.TextField()
    language = models.CharField(max_length=20)
    passed = models.PositiveSmallIntegerField(default=0)
    total = models.PositiveSmallIntegerField(default=0)
    time_ms = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
