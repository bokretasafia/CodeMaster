from django.urls import path
from . import views as v

urlpatterns = [
    path("courses/", v.CourseListView.as_view()),
    path("courses/<slug:slug>/", v.CourseDetailView.as_view()),
    path("courses/<slug:slug>/favorite/", v.CourseFavoriteView.as_view()),
    path("favorites/", v.FavoritesView.as_view()),
    path("chapters/<int:pk>/", v.ChapterDetailView.as_view()),
    path("chapters/<int:pk>/save/", v.ChapterSaveView.as_view()),
    path("chapters/<int:pk>/lecture/", v.LectureView.as_view()),
    path("chapters/<int:pk>/lecture/complete/", v.LectureCompleteView.as_view()),
    path("chapters/<int:pk>/revision/", v.RevisionView.as_view()),
    path("resources/", v.ResourceListView.as_view()),
    path("resources/create/", v.ResourceCreateView.as_view()),
    path("resources/<slug:slug>/", v.ResourceDetailView.as_view()),
]
