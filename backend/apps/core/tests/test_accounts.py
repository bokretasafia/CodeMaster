import re

from django.core import mail
from rest_framework.test import APIClient

from .base import Base


class AccountTests(Base):
    def test_signup_requires_verification_then_login(self):
        c = self.signup(verify=False)
        r = c.post("/api/auth/login/", {"email": "ada@example.com", "password": "Str0ng!Pass#1"}, format="json")
        self.assertEqual(r.status_code, 403)
        self.assertTrue(r.data["verification_required"])
        c = self.signup("grace@example.com")
        me = c.get("/api/auth/me/")
        self.assertEqual(me.data["email"], "grace@example.com")
        self.assertTrue(me.data["email_verified"])
        r = APIClient().post("/api/auth/login/", {"email": "grace@example.com", "password": "Str0ng!Pass#1"}, format="json")
        self.assertEqual(r.status_code, 200)
        self.assertIn("access", r.data)

    def test_bad_code_and_weak_password(self):
        c = APIClient()
        r = c.post("/api/auth/signup/", {"username": "x", "email": "x@example.com", "password": "123", "password2": "123", "english_level": "Beginner", "programming_level": "Beginner"}, format="json")
        self.assertEqual(r.status_code, 400)
        self.assertIn("message", r.data)
        self.signup("y@example.com", verify=False)
        r = c.post("/api/auth/verify-email/", {"email": "y@example.com", "code": "000000"}, format="json")
        self.assertEqual(r.status_code, 400)

    def test_profile_update_and_protected(self):
        self.assertEqual(APIClient().get("/api/auth/me/").status_code, 401)
        c = self.signup()
        r = c.patch("/api/auth/me/", {"username": "Ada L.", "bio": "hi", "programming_level": "Advanced", "goal": "web_development"}, format="json")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data["programming_level"], "Advanced")
        self.assertEqual(r.data["email"], "ada@example.com")
        r = c.patch("/api/auth/me/", {"email": "evil@example.com", "xp": 99999, "role": "mentor"}, format="json")
        me = c.get("/api/auth/me/").data
        self.assertEqual(me["email"], "ada@example.com"); self.assertEqual(me["xp"], 0); self.assertEqual(me["role"], "student")

    def test_password_reset_link_flow(self):
        self.signup()
        c = APIClient()
        mail.outbox.clear()
        self.assertEqual(c.post("/api/auth/password-reset/", {"email": "nobody@example.com"}, format="json").status_code, 200)
        self.assertEqual(len(mail.outbox), 0)
        c.post("/api/auth/password-reset/", {"email": "ada@example.com"}, format="json")
        m = re.search(r"uid=([^&\s]+)&token=([^\s]+)", mail.outbox[0].body)
        r = c.post("/api/auth/password-reset/confirm/", {"uid": m[1], "token": m[2], "new_password": "N3w!Passw0rd#", "confirm_password": "N3w!Passw0rd#"}, format="json")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(c.post("/api/auth/login/", {"email": "ada@example.com", "password": "N3w!Passw0rd#"}, format="json").status_code, 200)
        r = c.post("/api/auth/password-reset/confirm/", {"uid": m[1], "token": m[2], "new_password": "An0ther!Pass#", "confirm_password": "An0ther!Pass#"}, format="json")
        self.assertEqual(r.status_code, 400)   # token is single use (password hash changed)

    def test_change_password_email_and_delete(self):
        c = self.signup()
        r = c.post("/api/auth/change-password/", {"current_password": "wrong", "new_password": "N3w!Passw0rd#", "confirm_password": "N3w!Passw0rd#"}, format="json")
        self.assertEqual(r.status_code, 400)
        r = c.post("/api/auth/change-password/", {"current_password": "Str0ng!Pass#1", "new_password": "N3w!Passw0rd#", "confirm_password": "N3w!Passw0rd#"}, format="json")
        self.assertEqual(r.status_code, 200)
        mail.outbox.clear()
        self.assertEqual(c.post("/api/auth/change-email/", {"new_email": "new@example.com"}, format="json").status_code, 200)
        codes = {m.to[0]: re.search(r"Your code: (\d{6})", m.body)[1] for m in mail.outbox}
        r = c.post("/api/auth/change-email/confirm/", {"new_email": "new@example.com", "old_code": codes["new@example.com"], "new_code": codes["ada@example.com"]}, format="json")
        self.assertEqual(r.status_code, 400)  # swapped codes must fail
        mail.outbox.clear()
        c.post("/api/auth/change-email/", {"new_email": "new@example.com"}, format="json")
        codes = {m.to[0]: re.search(r"Your code: (\d{6})", m.body)[1] for m in mail.outbox}
        r = c.post("/api/auth/change-email/confirm/", {"new_email": "new@example.com", "old_code": codes["ada@example.com"], "new_code": codes["new@example.com"]}, format="json")
        self.assertEqual(r.status_code, 200, r.data)
        self.assertEqual(c.get("/api/auth/me/").data["email"], "new@example.com")
        self.assertEqual(c.post("/api/auth/delete-account/", {"password": "nope"}, format="json").status_code, 400)
        self.assertEqual(c.post("/api/auth/delete-account/", {"password": "N3w!Passw0rd#"}, format="json").status_code, 204)
        self.assertEqual(APIClient().post("/api/auth/login/", {"email": "new@example.com", "password": "N3w!Passw0rd#"}, format="json").status_code, 401)

    def test_code_brute_force_limited(self):
        c = APIClient()
        self.signup("z@example.com", verify=False)
        for _ in range(5):
            c.post("/api/auth/verify-email/", {"email": "z@example.com", "code": "111111"}, format="json")
        code = re.search(r"Your code: (\d{6})", mail.outbox[-1].body)[1]
        r = c.post("/api/auth/verify-email/", {"email": "z@example.com", "code": code}, format="json")
        self.assertEqual(r.status_code, 400)   # locked after 5 wrong attempts even with the right code

    def test_avatar_upload_is_served_from_database(self):
        from io import BytesIO
        from PIL import Image
        from django.core.files.uploadedfile import SimpleUploadedFile
        c = self.signup()
        buf = BytesIO()
        Image.new("RGBA", (1600, 900), (183, 92, 255, 200)).save(buf, format="PNG")
        r = c.post("/api/auth/me/avatar/", {"avatar": SimpleUploadedFile("me.png", buf.getvalue(), content_type="image/png")}, format="multipart")
        self.assertEqual(r.status_code, 200, r.data)
        url = r.data["avatar_url"]
        self.assertIn("/api/auth/avatar/", url)
        self.assertTrue(url.endswith("/?v=1"))
        pub = APIClient()
        img = pub.get(url.split("testserver", 1)[1])
        self.assertEqual(img.status_code, 200)
        self.assertEqual(img["Content-Type"], "image/jpeg")
        self.assertIn("immutable", img["Cache-Control"])
        got = Image.open(BytesIO(img.content))
        self.assertEqual(got.format, "JPEG")
        self.assertLessEqual(max(got.size), 512)
        # uploaded via API (no /media/ involvement): the database copy is the source of truth
        me = c.get("/api/auth/me/").data
        self.assertEqual(me["avatar_url"], url)
        self.assertEqual(pub.get("/api/auth/avatar/999999/").status_code, 404)
        bad = c.post("/api/auth/me/avatar/", {"avatar": SimpleUploadedFile("x.png", b"not an image", content_type="image/png")}, format="multipart")
        self.assertEqual(bad.status_code, 400)
