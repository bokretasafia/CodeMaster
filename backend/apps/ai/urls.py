from django.urls import path
from . import views as v
urlpatterns = [
    path("chat/", v.ChatView.as_view()),
    path("sessions/", v.SessionListView.as_view()),
    path("sessions/<int:pk>/", v.SessionDetailView.as_view()),
    path("debug/", v.DebugView.as_view()),
    path("optimize/", v.OptimizeView.as_view()),
    path("status/", v.StatusView.as_view()),
]
