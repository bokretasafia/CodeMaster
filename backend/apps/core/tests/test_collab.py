from channels.db import database_sync_to_async
from channels.testing import WebsocketCommunicator
from django.core.management import call_command
from django.test import TransactionTestCase
from rest_framework.test import APIClient

from apps.sandbox.runner import is_available


class PairProgrammingTests(TransactionTestCase):
    def setUp(self):
        from django.core.cache import cache
        cache.clear()
        call_command("seed_content", verbosity=0)

    def _user(self, email):
        from django.core import mail
        c = APIClient()
        c.post("/api/auth/signup/", {"username": email.split("@")[0], "email": email, "password": "Str0ng!Pass#1", "password2": "Str0ng!Pass#1", "english_level": "Beginner", "programming_level": "Beginner"}, format="json")
        import re
        code = re.search(r"Your code: (\d{6})", mail.outbox[-1].body)[1]
        r = c.post("/api/auth/verify-email/", {"email": email, "code": code}, format="json")
        c.credentials(HTTP_AUTHORIZATION="Bearer " + r.data["access"])
        return c, r.data["access"]

    def test_rest_room_lifecycle(self):
        a, _ = self._user("a@example.com")
        b, _ = self._user("b@example.com")
        c3, _ = self._user("c@example.com")
        room = a.post("/api/pair/rooms/", {"language": "python"}, format="json").data
        self.assertEqual(len(room["code"]), 6)
        self.assertEqual(b.post("/api/pair/join/", {"code": room["code"].lower()}, format="json").status_code, 200)
        self.assertEqual(c3.post("/api/pair/join/", {"code": room["code"]}, format="json").status_code, 400)    # pair = max 2 people
        self.assertEqual(b.post("/api/pair/join/", {"code": "ZZZZZZ"}, format="json").status_code, 404)
        self.assertEqual(c3.get(f"/api/pair/rooms/{room['code']}/").status_code, 404)
        self.assertEqual(b.delete(f"/api/pair/rooms/{room['code']}/").status_code, 404)                        # only the host can close
        self.assertEqual(a.delete(f"/api/pair/rooms/{room['code']}/").status_code, 204)
        self.assertEqual(c3.post("/api/pair/join/", {"code": room["code"]}, format="json").status_code, 404)

    async def test_realtime_collaboration(self):
        from config.asgi import application
        a, ta = await database_sync_to_async(self._user)("a@example.com")
        b, tb = await database_sync_to_async(self._user)("b@example.com")
        room = (await database_sync_to_async(a.post)("/api/pair/rooms/", {"language": "python"}, format="json")).data
        code = room["code"]
        ca = WebsocketCommunicator(application, f"/ws/pair/{code}/?token={ta}")
        ok, _ = await ca.connect()
        self.assertTrue(ok)
        st = await ca.receive_json_from()
        self.assertEqual(st["type"], "state"); self.assertEqual(st["driver"], st["me"]); self.assertEqual(st["language"], "python")
        await ca.receive_json_from()   # own presence
        cb = WebsocketCommunicator(application, f"/ws/pair/{code}/?token={tb}")
        ok, _ = await cb.connect()
        self.assertTrue(ok)
        stb = await cb.receive_json_from()
        self.assertEqual(len(stb["participants"]), 2); self.assertNotEqual(stb["driver"], stb["me"])
        pres = await ca.receive_json_from()
        self.assertEqual(pres["type"], "presence"); self.assertEqual(len(pres["participants"]), 2)
        await cb.receive_json_from()   # presence copy

        # driver types -> navigator sees it live
        await ca.send_json_to({"type": "code", "code": "print('hello pair')"})
        got = await cb.receive_json_from()
        self.assertEqual((got["type"], got["code"]), ("code", "print('hello pair')"))
        # navigator cannot edit
        await cb.send_json_to({"type": "code", "code": "evil"})
        err = await cb.receive_json_from()
        self.assertEqual(err["type"], "error")
        # chat goes to both
        await cb.send_json_to({"type": "chat", "text": "looks good"})
        m1, m2 = await ca.receive_json_from(), await cb.receive_json_from()
        self.assertEqual((m1["text"], m2["text"]), ("looks good", "looks good"))
        # request & pass control
        await cb.send_json_to({"type": "request_control"})
        req = await ca.receive_json_from()
        self.assertEqual(req["type"], "control_request")
        await ca.send_json_to({"type": "pass_control", "to": stb["me"]})
        d1, d2 = await ca.receive_json_from(), await cb.receive_json_from()
        self.assertEqual((d1["driver"], d2["driver"]), (stb["me"], stb["me"]))
        await cb.send_json_to({"type": "code", "code": "print(40 + 2)"})
        self.assertEqual((await ca.receive_json_from())["code"], "print(40 + 2)")
        # shared run
        if is_available("python"):
            await ca.send_json_to({"type": "run"})
            r1, r2 = await ca.receive_json_from(), await cb.receive_json_from()
            self.assertEqual(r1["result"]["stdout"].strip(), "42"); self.assertEqual(r2["type"], "run_result")
        # state is persisted: a late joiner / reconnect sees the latest code
        await ca.disconnect()
        ca2 = WebsocketCommunicator(application, f"/ws/pair/{code}/?token={ta}")
        await ca2.connect()
        self.assertEqual((await ca2.receive_json_from())["code"], "print(40 + 2)")
        await ca2.disconnect(); await cb.disconnect()

    async def test_unauthenticated_and_third_user_rejected(self):
        from config.asgi import application
        a, ta = await database_sync_to_async(self._user)("a@example.com")
        b, tb = await database_sync_to_async(self._user)("b@example.com")
        c, tc = await database_sync_to_async(self._user)("c@example.com")
        code = (await database_sync_to_async(a.post)("/api/pair/rooms/", {}, format="json")).data["code"]
        await database_sync_to_async(b.post)("/api/pair/join/", {"code": code}, format="json")
        anon = WebsocketCommunicator(application, f"/ws/pair/{code}/")
        ok, _ = await anon.connect()
        self.assertFalse(ok)
        bad = WebsocketCommunicator(application, f"/ws/pair/{code}/?token=garbage")
        self.assertFalse((await bad.connect())[0])
        third = WebsocketCommunicator(application, f"/ws/pair/{code}/?token={tc}")
        self.assertFalse((await third.connect())[0])
