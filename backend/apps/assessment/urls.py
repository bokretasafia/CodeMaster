from django.urls import path
from . import views as v

urlpatterns = [
    path("assessment/placement/", v.PlacementView.as_view()),
    path("assessment/status/", v.AssessmentStatusView.as_view()),
    path("assessment/quizzes/<int:pk>/submit/", v.SubmitQuizView.as_view()),
    path("chapters/<int:chapter_id>/quiz/", v.ChapterQuizView.as_view()),
]
