from django.urls import re_path
from .consumers import PairConsumer

websocket_urlpatterns = [re_path(r"^ws/pair/(?P<code>[A-Z0-9]{6})/$", PairConsumer.as_asgi())]
