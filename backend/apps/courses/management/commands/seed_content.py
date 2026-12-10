from django.core.management.base import BaseCommand

from apps.courses.models import Chapter, Course, Resource
from apps.courses.resources_data import ARTICLES
from apps.courses.seed_curriculum import COURSES, CURRICULUM
from apps.interview.models import InterviewProblem
from apps.interview.problems_data import PROBLEMS


class Command(BaseCommand):
    help = "Create (or update) courses, chapters, articles and interview problems. Safe to run repeatedly."

    def handle(self, *args, **opts):
        for c in COURSES:
            course, _ = Course.objects.update_or_create(slug=c["slug"], defaults=dict(
                name=c["name"], runner_language=c["runner"], description=c["description"], color=c["color"], order=c["order"], est_hours=c["hours"]))
            for i, cur in enumerate(CURRICULUM):
                Chapter.objects.update_or_create(course=course, order=i + 1, defaults=dict(title=cur["title"], summary=cur["summary"], topics=cur["topics"], concept_key=i))
        for a in ARTICLES:
            body = a["body"]
            Resource.objects.update_or_create(slug=a["slug"], defaults=dict(
                title=a["title"], summary=a["summary"], body_md=body, tags=a["tags"], reading_minutes=max(2, len(body.split()) // 200),
                course=Course.objects.filter(slug=a["course"]).first() if a["course"] else None))
        for p in PROBLEMS:
            InterviewProblem.objects.update_or_create(slug=p["slug"], defaults={k: v for k, v in p.items() if k != "slug"})
        self.stdout.write(self.style.SUCCESS(
            f"Seeded {Course.objects.count()} courses, {Chapter.objects.count()} chapters, {Resource.objects.count()} articles, {InterviewProblem.objects.count()} interview problems."))
