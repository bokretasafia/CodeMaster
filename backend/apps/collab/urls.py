from django.urls import path
from . import views as v

urlpatterns = [
    path("rooms/", v.RoomListCreateView.as_view()),
    path("join/", v.JoinView.as_view()),
    path("rooms/<str:code>/", v.RoomDetailView.as_view()),
]
