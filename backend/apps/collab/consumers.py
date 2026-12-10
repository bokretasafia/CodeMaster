import time

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer

from apps.sandbox.runner import run_code
from .models import PairRoom

MAX_CODE = 60000


class PairConsumer(AsyncJsonWebsocketConsumer):
    """Real-time pair programming (driver/navigator): only the driver can edit; the navigator watches live, chats and runs code."""

    async def connect(self):
        self.user = self.scope["user"]
        self.code = self.scope["url_route"]["kwargs"]["code"]
        self.group = f"pair_{self.code}"
        if not self.user.is_authenticated:
            return await self.close(code=4401)
        state = await self._join()
        if state is None:
            return await self.close(code=4403)
        await self.channel_layer.group_add(self.group, self.channel_name)
        await self.accept()
        await self.send_json({"type": "state", **state, "me": self.user.id})
        await self.channel_layer.group_send(self.group, {"type": "fanout", "payload": {"type": "presence", "participants": state["participants"], "driver": state["driver"]}})

    async def disconnect(self, code):
        if hasattr(self, "group"):
            await self.channel_layer.group_discard(self.group, self.channel_name)
            state = await self._state()
            if state:
                await self.channel_layer.group_send(self.group, {"type": "fanout", "payload": {"type": "presence", "participants": state["participants"], "driver": state["driver"], "left": self.user.username}})

    async def receive_json(self, content, **kw):
        t = content.get("type")
        if t == "code":
            if not await self._is_driver():
                return await self.send_json({"type": "error", "message": "Only the driver can edit. Ask for control."})
            text = str(content.get("code", ""))[:MAX_CODE]
            await self._save(code_text=text)
            await self._send({"type": "code", "code": text, "from": self.user.id})
        elif t == "cursor":
            await self._send({"type": "cursor", "from": self.user.id, "line": content.get("line"), "col": content.get("col")})
        elif t == "chat":
            text = str(content.get("text", "")).strip()[:500]
            if text:
                msg = {"user": self.user.username, "user_id": self.user.id, "text": text, "ts": int(time.time())}
                await self._append_chat(msg)
                await self._send({"type": "chat", **msg}, include_self=True)
        elif t == "language":
            lang = str(content.get("language", ""))
            if lang in ("python", "javascript", "java", "cpp", "kotlin", "php") and await self._is_driver():
                await self._save(language=lang)
                await self._send({"type": "language", "language": lang}, include_self=True)
        elif t == "request_control":
            await self._send({"type": "control_request", "from": self.user.id, "username": self.user.username})
        elif t == "pass_control":
            to = content.get("to")
            if await self._is_driver() and await self._set_driver(to):
                await self._send({"type": "driver", "driver": to}, include_self=True)
        elif t == "run":
            code = (await self._state())["code"]
            res = await database_sync_to_async(run_code)((await self._state())["language"], code, str(content.get("stdin", ""))[:2000])
            await self._send({"type": "run_result", "by": self.user.username, "result": res}, include_self=True)

    # ---- group fan-out
    async def _send(self, payload, include_self=False):
        await self.channel_layer.group_send(self.group, {"type": "fanout", "payload": payload, "sender": None if include_self else self.channel_name})

    async def fanout(self, event):
        if event.get("sender") == self.channel_name:
            return
        await self.send_json(event["payload"])

    # ---- DB helpers
    @database_sync_to_async
    def _join(self):
        room = PairRoom.objects.filter(code=self.code, is_active=True).first()
        if not room:
            return None
        if not room.participants.filter(pk=self.user.pk).exists():
            if room.participants.count() >= PairRoom.MAX_PARTICIPANTS:
                return None
            room.participants.add(self.user)
        if room.driver_id is None:
            room.driver = room.host
            room.save(update_fields=["driver"])
        return self._serialize(room)

    @staticmethod
    def _serialize(room):
        return {"code": room.code_text, "language": room.language, "driver": room.driver_id, "chat": room.chat[-50:], "host": room.host_id,
                "participants": [{"id": p.id, "username": p.username} for p in room.participants.all()],
                "exercise": {"id": room.exercise_id, "name": room.exercise.name} if room.exercise_id else None}

    @database_sync_to_async
    def _state(self):
        room = PairRoom.objects.filter(code=self.code).first()
        return self._serialize(room) if room else None

    @database_sync_to_async
    def _is_driver(self):
        return PairRoom.objects.filter(code=self.code, driver_id=self.user.id).exists()

    @database_sync_to_async
    def _save(self, **fields):
        PairRoom.objects.filter(code=self.code).update(**fields)

    @database_sync_to_async
    def _append_chat(self, msg):
        room = PairRoom.objects.get(code=self.code)
        room.chat = (room.chat + [msg])[-100:]
        room.save(update_fields=["chat", "updated_at"])

    @database_sync_to_async
    def _set_driver(self, uid):
        room = PairRoom.objects.get(code=self.code)
        if uid and room.participants.filter(pk=uid).exists():
            room.driver_id = uid
            room.save(update_fields=["driver"])
            return True
        return False
