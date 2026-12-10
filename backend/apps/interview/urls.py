from django.urls import path
from . import views as v

urlpatterns = [
    path("problems/", v.ProblemListView.as_view()),
    path("sessions/", v.SessionListCreateView.as_view()),
    path("sessions/<int:pk>/", v.SessionDetailView.as_view()),
    path("sessions/<int:pk>/submit/", v.SessionSubmitView.as_view()),
    path("sessions/<int:pk>/finish/", v.SessionFinishView.as_view()),
]
