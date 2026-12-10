from rest_framework import serializers
from rest_framework.exceptions import NotFound
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.exercises.models import Exercise
from apps.learning.gamification import check_badges
from apps.sandbox.runner import EXT
from .models import PairRoom


def room_dict(r):
    return {"code": r.code, "language": r.language, "host": r.host.username, "participants": [p.username for p in r.participants.all()],
            "exercise": {"id": r.exercise_id, "name": r.exercise.name} if r.exercise_id else None, "updated_at": r.updated_at, "is_active": r.is_active}


class RoomListCreateView(APIView):
    def get(self, request):
        rooms = PairRoom.objects.filter(participants=request.user, is_active=True).select_related("host", "exercise")[:10]
        return Response([room_dict(r) for r in rooms])

    def post(self, request):
        lang = request.data.get("language", "python")
        if lang not in EXT:
            raise serializers.ValidationError({"language": "Unsupported language."})
        ex = Exercise.objects.filter(pk=request.data.get("exercise_id"), status="approved").first() if request.data.get("exercise_id") else None
        starter = ""
        if ex:
            lang = ex.payload.get("language") or lang
            starter = ex.payload.get("starter_code") or ex.payload.get("code") or ""
        if PairRoom.objects.filter(host=request.user, is_active=True).count() >= 5:
            raise serializers.ValidationError("Close an existing room before creating a new one (max 5).")
        room = PairRoom.objects.create(host=request.user, language=lang, exercise=ex, code_text=starter, driver=request.user)
        room.participants.add(request.user)
        check_badges(request.user)
        return Response(room_dict(room), status=201)


class JoinView(APIView):
    def post(self, request):
        code = str(request.data.get("code", "")).strip().upper()
        room = PairRoom.objects.filter(code=code, is_active=True).first()
        if not room:
            raise NotFound("No active room with that code.")
        if not room.participants.filter(pk=request.user.pk).exists():
            if room.participants.count() >= PairRoom.MAX_PARTICIPANTS:
                raise serializers.ValidationError("This room already has two people.")
            room.participants.add(request.user)
        check_badges(request.user)
        return Response(room_dict(room))


class RoomDetailView(APIView):
    def get(self, request, code):
        room = PairRoom.objects.filter(code=code.upper(), participants=request.user).first()
        if not room:
            raise NotFound("Room not found.")
        return Response(room_dict(room))

    def delete(self, request, code):
        room = PairRoom.objects.filter(code=code.upper(), host=request.user).first()
        if not room:
            raise NotFound("Room not found.")
        room.is_active = False
        room.save(update_fields=["is_active"])
        return Response(status=204)
