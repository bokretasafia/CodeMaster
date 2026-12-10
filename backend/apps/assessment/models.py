from django.conf import settings
from django.db import models


class Quiz(models.Model):
    KINDS = [("placement", "Placement"), ("chapter", "Chapter")]
    course = models.ForeignKey("courses.Course", on_delete=models.CASCADE, related_name="quizzes")
    chapter = models.ForeignKey("courses.Chapter", null=True, blank=True, on_delete=models.CASCADE, related_name="quizzes")
    kind = models.CharField(max_length=10, choices=KINDS)
    questions = models.JSONField(default=list)     # contains answers – never sent to the client
    source = models.CharField(max_length=10, default="ai")
    created_at = models.DateTimeField(auto_now_add=True)


class QuizAttempt(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="quiz_attempts")
    quiz = models.ForeignKey(Quiz, on_delete=models.CASCADE, related_name="attempts")
    score = models.PositiveSmallIntegerField()
    level_result = models.CharField(max_length=20)
    answers = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
