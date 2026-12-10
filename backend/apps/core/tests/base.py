from django.core import mail
from django.core.management import call_command
from rest_framework.test import APIClient, APITestCase


class Base(APITestCase):
    def setUp(self):
        from django.core.cache import cache
        cache.clear()   # DRF throttles live in the cache

    @classmethod
    def setUpTestData(cls):
        call_command("seed_content", verbosity=0)

    def signup(self, email="ada@example.com", level="Beginner", name="Ada Lovelace", verify=True):
        c = APIClient()
        r = c.post("/api/auth/signup/", {"username": name, "email": email, "password": "Str0ng!Pass#1", "password2": "Str0ng!Pass#1",
                                         "english_level": "Intermediate", "programming_level": level}, format="json")
        assert r.status_code == 201, r.data
        if verify:
            code = [l for l in mail.outbox[-1].body.splitlines() if l.startswith("Your code:")][0].split(":")[1].strip()
            r = c.post("/api/auth/verify-email/", {"email": email, "code": code}, format="json")
            assert r.status_code == 200, r.data
            c.credentials(HTTP_AUTHORIZATION="Bearer " + r.data["access"])
        return c

    def chapter(self, slug="python", order=1):
        from apps.courses.models import Chapter
        return Chapter.objects.get(course__slug=slug, order=order)
