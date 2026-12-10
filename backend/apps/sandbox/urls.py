from django.urls import path
from rest_framework.routers import SimpleRouter
from . import views

router = SimpleRouter()
router.register("snippets", views.SnippetViewSet, basename="snippet")
urlpatterns = [path("run/", views.RunView.as_view()), path("languages/", views.LanguagesView.as_view())] + router.urls
