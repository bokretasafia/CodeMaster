from django.conf import settings
from django.db import models


class Course(models.Model):
    slug = models.SlugField(unique=True)
    name = models.CharField(max_length=80)
    runner_language = models.CharField(max_length=20)       # key understood by apps.sandbox.runner
    description = models.TextField(blank=True)
    color = models.CharField(max_length=9, default="#B75CFF")
    order = models.PositiveSmallIntegerField(default=0)
    est_hours = models.PositiveSmallIntegerField(default=12)
    is_published = models.BooleanField(default=True)

    class Meta:
        ordering = ["order", "name"]

    def __str__(self):
        return self.name


class Chapter(models.Model):
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name="chapters")
    order = models.PositiveSmallIntegerField()
    title = models.CharField(max_length=140)
    summary = models.TextField(blank=True)
    topics = models.JSONField(default=list)       # key concepts (strings)
    concept_key = models.PositiveSmallIntegerField(default=0)  # index into the shared curriculum (offline fallback)

    class Meta:
        ordering = ["course", "order"]
        unique_together = ("course", "order")

    def __str__(self):
        return f"{self.course.name} · {self.order}. {self.title}"


class ChapterContent(models.Model):
    """Lecture markdown, generated once per (chapter, programming level, English register) and cached."""
    chapter = models.ForeignKey(Chapter, on_delete=models.CASCADE, related_name="contents")
    level = models.CharField(max_length=20)
    english = models.CharField(max_length=10, default="standard")   # "simple" | "standard"
    markdown = models.TextField()
    source = models.CharField(max_length=12, default="ai")           # ai | template | manual
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("chapter", "level", "english")


class RevisionNote(models.Model):
    chapter = models.OneToOneField(Chapter, on_delete=models.CASCADE, related_name="revision")
    summary_md = models.TextField()
    key_concepts = models.JSONField(default=list)    # [{"term","definition"}]
    snippets = models.JSONField(default=list)        # [{"title","code","language"}]
    source = models.CharField(max_length=12, default="ai")
    created_at = models.DateTimeField(auto_now_add=True)


class Favorite(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="favorites")
    course = models.ForeignKey(Course, null=True, blank=True, on_delete=models.CASCADE, related_name="+")
    chapter = models.ForeignKey(Chapter, null=True, blank=True, on_delete=models.CASCADE, related_name="+")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["user", "course"], condition=models.Q(course__isnull=False), name="uniq_fav_course"),
            models.UniqueConstraint(fields=["user", "chapter"], condition=models.Q(chapter__isnull=False), name="uniq_fav_chapter"),
        ]


class Resource(models.Model):
    """Articles page."""
    slug = models.SlugField(unique=True)
    title = models.CharField(max_length=160)
    summary = models.CharField(max_length=300)
    body_md = models.TextField()
    course = models.ForeignKey(Course, null=True, blank=True, on_delete=models.SET_NULL, related_name="resources")
    tags = models.JSONField(default=list)
    author = models.CharField(max_length=80, default="CodeMaster Team")
    reading_minutes = models.PositiveSmallIntegerField(default=4)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "title"]
