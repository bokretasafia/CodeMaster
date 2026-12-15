from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from . import views as v

urlpatterns = [
    path("signup/", v.SignupView.as_view()),
    path("verify-email/", v.VerifyEmailView.as_view()),
    path("resend-code/", v.ResendCodeView.as_view()),
    path("login/", v.LoginView.as_view()),
    path("google/", v.GoogleLoginView.as_view()),
    path("refresh/", TokenRefreshView.as_view()),
    path("logout/", v.LogoutView.as_view()),
    path("me/", v.MeView.as_view()),
    path("me/avatar/", v.AvatarView.as_view()),
    path("avatar/<int:user_id>/", v.AvatarImageView.as_view()),
    path("password-reset/", v.PasswordResetRequestView.as_view()),
    path("password-reset/confirm/", v.PasswordResetConfirmView.as_view()),
    path("password-code/", v.PasswordCodeRequestView.as_view()),
    path("password-code/confirm/", v.PasswordCodeConfirmView.as_view()),
    path("change-password/", v.ChangePasswordView.as_view()),
    path("change-email/", v.ChangeEmailRequestView.as_view()),
    path("change-email/confirm/", v.ChangeEmailConfirmView.as_view()),
    path("delete-account/", v.DeleteAccountView.as_view()),
]
