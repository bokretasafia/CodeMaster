from urllib.parse import parse_qs

from channels.db import database_sync_to_async
from channels.middleware import BaseMiddleware
from django.contrib.auth.models import AnonymousUser
from rest_framework_simplejwt.tokens import AccessToken


@database_sync_to_async
def _user(token):
    from apps.accounts.models import User
    try:
        return User.objects.get(pk=AccessToken(token)["user_id"], is_active=True)
    except Exception:
        return AnonymousUser()


class JWTQueryAuthMiddleware(BaseMiddleware):
    """Browsers cannot set headers on WebSocket requests, so the access token travels in ?token=…"""

    async def __call__(self, scope, receive, send):
        token = parse_qs(scope.get("query_string", b"").decode()).get("token", [None])[0]
        scope["user"] = await _user(token) if token else AnonymousUser()
        return await super().__call__(scope, receive, send)
