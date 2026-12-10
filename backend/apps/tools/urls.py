from django.urls import path
from . import views as v

urlpatterns = [
    path("http/", v.HttpToolView.as_view()),
    path("sql/", v.SqlToolView.as_view()),
    path("sql/datasets/", v.SqlDatasetsView.as_view()),
    path("libraries/", v.LibrariesView.as_view()),
    path("libraries/explain/", v.ExplainLibraryView.as_view()),
]
