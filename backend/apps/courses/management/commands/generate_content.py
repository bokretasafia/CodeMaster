import time

from django.core.management.base import BaseCommand

from apps.ai.client import gemini
from apps.courses.models import Chapter, ChapterContent, RevisionNote
from apps.courses.views import generators, offline
from apps.exercises.generation import ensure_exercises
from apps.exercises.models import Exercise


class Command(BaseCommand):
    help = ("Pre-generate lectures, revision notes and exercises with Gemini (batching + pacing to respect the free tier). "
            "Without --force only missing content is generated. Content created by the offline fallback is regenerated when the AI is available.")

    def add_arguments(self, parser):
        parser.add_argument("--course", help="course slug (default: all)")
        parser.add_argument("--levels", default="Beginner", help="comma list: Beginner,Intermediate,Advanced")
        parser.add_argument("--sleep", type=float, default=6.5, help="seconds between chapters (free tier ≈ 10-15 RPM)")
        parser.add_argument("--force", action="store_true", help="replace template/fallback content")
        parser.add_argument("--limit", type=int, default=0, help="max chapters to process")

    def handle(self, *args, **o):
        if not gemini.configured():
            self.stderr.write("GEMINI_API_KEY is not set – nothing to pre-generate (the app still works with built-in content).")
            return
        qs = Chapter.objects.select_related("course").order_by("course__order", "order")
        if o["course"]:
            qs = qs.filter(course__slug=o["course"])
        levels = [l.strip() for l in o["levels"].split(",") if l.strip()]
        done = 0
        for ch in qs:
            if o["limit"] and done >= o["limit"]:
                break
            for lvl in levels:
                if o["force"]:
                    ChapterContent.objects.filter(chapter=ch, level=lvl, source="template").delete()
                    Exercise.objects.filter(chapter=ch, level=lvl, origin="seed").delete()
                if not ChapterContent.objects.filter(chapter=ch, level=lvl, english="standard").exists():
                    text = generators.lecture(ch, lvl, "Intermediate")
                    ChapterContent.objects.create(chapter=ch, level=lvl, english="standard", markdown=text or offline.lecture_markdown(ch, lvl), source="ai" if text else "template")
                ensure_exercises(ch, lvl, "Intermediate")
            if o["force"]:
                RevisionNote.objects.filter(chapter=ch, source="template").delete()
            if not RevisionNote.objects.filter(chapter=ch).exists():
                d = generators.revision(ch)
                src = "ai"
                if not d:
                    d, src = offline.revision_note(ch), "template"
                RevisionNote.objects.create(chapter=ch, summary_md=d["summary_md"], key_concepts=d["key_concepts"], snippets=d["snippets"], source=src)
            done += 1
            self.stdout.write(f"✔ {ch}  (AI calls today: {gemini.calls_today()})")
            time.sleep(o["sleep"])
        self.stdout.write(self.style.SUCCESS(f"Processed {done} chapters."))
