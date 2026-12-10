from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("apps.accounts.urls")),
    path("api/", include("apps.courses.urls")),
    path("api/", include("apps.exercises.urls")),
    path("api/", include("apps.assessment.urls")),
    path("api/", include("apps.learning.urls")),
    path("api/ai/", include("apps.ai.urls")),
    path("api/sandbox/", include("apps.sandbox.urls")),
    path("api/pair/", include("apps.collab.urls")),
    path("api/interview/", include("apps.interview.urls")),
    path("api/tools/", include("apps.tools.urls")),
    path("api/health/", include("apps.core.urls")),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
