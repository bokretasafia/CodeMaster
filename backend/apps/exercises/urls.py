from django.urls import path
from . import views as v

urlpatterns = [
    path("chapters/<int:chapter_id>/exercises/", v.ChapterExercisesView.as_view()),
    path("exercises/", v.ExplorerView.as_view()),
    path("exercises/<int:pk>/", v.ExerciseDetailView.as_view()),
    path("exercises/<int:pk>/hint/", v.HintView.as_view()),
    path("exercises/<int:pk>/test/", v.TestView.as_view()),
    path("exercises/<int:pk>/submit/", v.SubmitView.as_view()),
    path("exercises/<int:pk>/submissions/", v.SubmissionsView.as_view()),
    path("community/exercises/", v.CommunitySubmitView.as_view()),
    path("community/exercises/mine/", v.MyCommunityView.as_view()),
    path("mentor/pending/", v.MentorPendingView.as_view()),
    path("mentor/exercises/<int:pk>/review/", v.MentorReviewView.as_view()),
]
