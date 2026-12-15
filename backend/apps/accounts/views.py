from io import BytesIO

from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.http import Http404, HttpResponse
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework import status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from . import emails
from .models import EmailCode, User
from .serializers import SignupSerializer, UserSerializer, validate_new_password


def tokens_for(user):
    r = RefreshToken.for_user(user)
    return {"access": str(r.access_token), "refresh": str(r)}


def auth_payload(user, request):
    return {**tokens_for(user), "user": UserSerializer(user, context={"request": request}).data}


def fail(message, status=400, **errors):
    return Response({"message": message, "errors": errors}, status=status)


class Public(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_scope = "auth"


class SignupView(Public):
    def post(self, request):
        s = SignupSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        user = User.objects.create_user(email=d["email"], password=d["password"], username=d["username"],
                                        english_level=d["english_level"], programming_level=d["programming_level"],
                                        email_verified=not settings.REQUIRE_EMAIL_VERIFICATION)
        if settings.REQUIRE_EMAIL_VERIFICATION:
            emails.send_code(user.email, "Verify your email", EmailCode.issue(user, "verify"),
                             f"Welcome to CodeMaster, {user.username}! Confirm your email address to start learning.")
            return Response({"message": "Account created. We sent a 6-digit code to your email.",
                             "email": user.email, "verification_required": True}, status=201)
        return Response({"message": "Account created.", "verification_required": False, **auth_payload(user, request)}, status=201)


class VerifyEmailView(Public):
    def post(self, request):
        user = User.objects.filter(email=str(request.data.get("email", "")).lower()).first()
        if not user or not EmailCode.verify(user, "verify", request.data.get("code", "")):
            return fail("Invalid or expired code.", code=["Invalid or expired code."])
        user.email_verified = True
        user.save(update_fields=["email_verified"])
        return Response(auth_payload(user, request))


class ResendCodeView(Public):
    throttle_scope = "codes"

    def post(self, request):
        user = User.objects.filter(email=str(request.data.get("email", "")).lower(), email_verified=False).first()
        if user:
            emails.send_code(user.email, "Verify your email", EmailCode.issue(user, "verify"), "Here is your new code.")
        return Response({"message": "If the account exists, a new code was sent."})


class LoginView(Public):
    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()
        user = User.objects.filter(email=email).first()
        if not user or not user.check_password(str(request.data.get("password", ""))) or not user.is_active:
            return fail("Invalid email or password.", 401)
        if settings.REQUIRE_EMAIL_VERIFICATION and not user.email_verified:
            return Response({"message": "Please verify your email first.", "verification_required": True,
                             "email": user.email}, status=403)
        return Response(auth_payload(user, request))


class GoogleLoginView(Public):
    def post(self, request):
        if not settings.GOOGLE_CLIENT_ID:
            return fail("Google sign-in is not configured on this server.", 503)
        from google.auth.transport import requests as g_requests
        from google.oauth2 import id_token
        try:
            info = id_token.verify_oauth2_token(request.data.get("credential", ""), g_requests.Request(), settings.GOOGLE_CLIENT_ID)
        except Exception:
            return fail("Google sign-in failed.", 401)
        if not info.get("email_verified"):
            return fail("Google email is not verified.", 401)
        user, created = User.objects.get_or_create(email=info["email"].lower(), defaults={
            "username": info.get("name") or info["email"].split("@")[0], "email_verified": True})
        if created:
            user.set_unusable_password()
            user.save()
        return Response({**auth_payload(user, request), "created": created})


class LogoutView(APIView):
    def post(self, request):
        try:
            RefreshToken(request.data.get("refresh", "")).blacklist()
        except TokenError:
            pass
        return Response(status=204)


class MeView(APIView):
    parser_classes = [JSONParser, FormParser, MultiPartParser]

    def get(self, request):
        return Response(UserSerializer(request.user, context={"request": request}).data)

    def patch(self, request):
        s = UserSerializer(request.user, data=request.data, partial=True, context={"request": request})
        s.is_valid(raise_exception=True)
        s.save()
        return Response(s.data)

    put = patch


class AvatarView(APIView):
    parser_classes = [MultiPartParser]

    def post(self, request):
        f = request.FILES.get("avatar")
        if not f:
            return fail("No file uploaded.")
        if f.size > 2 * 1024 * 1024:
            return fail("Image must be under 2 MB.")
        from PIL import Image, ImageOps
        try:
            Image.open(f).verify()
            f.seek(0)
            img = ImageOps.exif_transpose(Image.open(f))
            img.load()
        except Exception:
            return fail("File is not a valid image.")
        if img.mode in ("RGBA", "LA", "P"):
            img = img.convert("RGBA")
            bg = Image.new("RGB", img.size, (255, 255, 255))
            bg.paste(img, mask=img.getchannel("A"))
            img = bg
        elif img.mode != "RGB":
            img = img.convert("RGB")
        img.thumbnail((512, 512))
        buf = BytesIO()
        img.save(buf, format="JPEG", quality=86, optimize=True)
        user = request.user
        user.avatar_data = buf.getvalue()
        user.avatar_mime = "image/jpeg"
        user.avatar_version += 1
        user.save(update_fields=["avatar_data", "avatar_mime", "avatar_version"])
        return Response(UserSerializer(user, context={"request": request}).data)


class AvatarImageView(APIView):
    """Serves avatars stored in the database (works with DEBUG=0 and survives ephemeral disks)."""
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = []

    def get(self, request, user_id):
        row = User.objects.filter(pk=user_id).values_list("avatar_data", "avatar_mime", "avatar_version").first()
        if not row or not row[0]:
            raise Http404
        data, mime, version = row
        resp = HttpResponse(bytes(data), content_type=mime or "image/jpeg")
        resp["Cache-Control"] = "public, max-age=31536000, immutable" if request.GET.get("v") == str(version) else "public, max-age=300"
        return resp


class PasswordResetRequestView(Public):
    throttle_scope = "codes"

    def post(self, request):
        user = User.objects.filter(email=str(request.data.get("email", "")).lower(), is_active=True).first()
        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            emails.send_reset_link(user, f"{settings.FRONTEND_URL}/reset-password?uid={uid}&token={token}")
        return Response({"message": "If that email exists, a reset link has been sent."})


class PasswordResetConfirmView(Public):
    def post(self, request):
        try:
            user = User.objects.get(pk=force_str(urlsafe_base64_decode(request.data.get("uid", ""))))
        except Exception:
            return fail("Invalid or expired reset link.")
        if not default_token_generator.check_token(user, request.data.get("token", "")):
            return fail("Invalid or expired reset link.")
        validate_new_password(request.data, user)
        user.set_password(request.data["new_password"])
        user.save()
        return Response({"message": "Password reset."})


class PasswordCodeRequestView(APIView):
    """Logged-in 'forgot password' flow from Settings: code sent to the account email."""
    throttle_scope = "codes"

    def post(self, request):
        emails.send_code(request.user.email, "Password reset code", EmailCode.issue(request.user, "password"),
                         "Use this code to reset your password.")
        return Response({"message": "A code was sent to your email."})


class PasswordCodeConfirmView(APIView):
    def post(self, request):
        validate_new_password(request.data, request.user)
        if not EmailCode.verify(request.user, "password", request.data.get("code", "")):
            return fail("Invalid or expired code.", code=["Invalid or expired code."])
        request.user.set_password(request.data["new_password"])
        request.user.save()
        return Response({"message": "Password reset.", **tokens_for(request.user)})


class ChangePasswordView(APIView):
    def post(self, request):
        if not request.user.check_password(str(request.data.get("current_password", ""))):
            return fail("Current password is incorrect.", current_password=["Current password is incorrect."])
        validate_new_password(request.data, request.user)
        request.user.set_password(request.data["new_password"])
        request.user.save()
        return Response({"message": "Password changed.", **tokens_for(request.user)})


class ChangeEmailRequestView(APIView):
    throttle_scope = "codes"

    def post(self, request):
        new = str(request.data.get("new_email", "")).strip().lower()
        from django.core.validators import validate_email
        from django.core.exceptions import ValidationError
        try:
            validate_email(new)
        except ValidationError:
            return fail("Enter a valid email.", new_email=["Enter a valid email."])
        if new == request.user.email or User.objects.filter(email=new).exists():
            return fail("That email is not available.", new_email=["That email is not available."])
        emails.send_code(request.user.email, "Confirm email change", EmailCode.issue(request.user, "email_old"),
                         f"Someone asked to change your email to {new}.")
        emails.send_code(new, "Confirm your new email", EmailCode.issue(request.user, "email_new", new),
                         "Confirm this address for your CodeMaster account.")
        return Response({"message": "Codes were sent to your current and new email addresses."})


class ChangeEmailConfirmView(APIView):
    def post(self, request):
        new = str(request.data.get("new_email", "")).strip().lower()
        if User.objects.filter(email=new).exists():
            return fail("That email is not available.")
        ok_old = EmailCode.verify(request.user, "email_old", request.data.get("old_code", ""))
        ok_new = EmailCode.verify(request.user, "email_new", request.data.get("new_code", ""), new)
        if not (ok_old and ok_new):
            return fail("One or both codes are invalid or expired.")
        request.user.email = new
        request.user.save(update_fields=["email"])
        return Response({"message": "Email changed.", "user": UserSerializer(request.user, context={"request": request}).data})


class DeleteAccountView(APIView):
    def post(self, request):
        if not request.user.check_password(str(request.data.get("password", ""))):
            return fail("Incorrect password.", password=["Incorrect password."])
        request.user.delete()
        return Response(status=204)
