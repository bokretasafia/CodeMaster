from django.urls import path
from . import views as v

urlpatterns = [
    path("dashboard/", v.DashboardView.as_view()),
    path("progress/report/", v.ProgressReportView.as_view()),
    path("leaderboard/", v.LeaderboardView.as_view()),
    path("learning-path/", v.LearningPathView.as_view()),
    path("challenges/", v.ChallengesView.as_view()),
    path("challenges/new/", v.NewChallengeView.as_view()),
    path("certificates/", v.CertificatesView.as_view()),
    path("certificates/verify/<uuid:code>/", v.VerifyCertificateView.as_view()),
    path("courses/<slug:slug>/certificate/", v.ClaimCertificateView.as_view()),
    path("courses/<slug:slug>/certificate/eligibility/", v.CertificateEligibilityView.as_view()),
    path("mentor/students/", v.MentorStudentsView.as_view()),
]
