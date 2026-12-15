import hashlib
import secrets
from datetime import timedelta

from django.conf import settings
from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models
from django.utils import timezone

from apps.core.constants import LEVEL_CHOICES


class UserManager(BaseUserManager):
    use_in_migrations = True

    def create_user(self, email, password=None, **extra):
        if not email:
            raise ValueError("Email is required")
        user = self.model(email=self.normalize_email(email).lower(), **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra):
        extra.setdefault("is_staff", True)
        extra.setdefault("is_superuser", True)
        extra.setdefault("email_verified", True)
        extra.setdefault("role", "mentor")
        return self.create_user(email, password, **extra)


class User(AbstractUser):
    """Login is by email. `username` is the display (full) name and need not be unique."""
    ROLES = [("student", "Student"), ("mentor", "Mentor")]
    GOALS = [
        ("beginner_to_advanced", "Beginner to Advanced"),
        ("web_development", "Web Development"),
        ("data_science", "Data Science & AI"),
        ("interview_prep", "Technical Interview Prep"),
        ("mobile_apps", "Mobile Apps"),
        ("systems", "Systems & Performance"),
    ]
    username = models.CharField(max_length=150)
    email = models.EmailField(unique=True)
    bio = models.TextField(blank=True, default="")
    programming_level = models.CharField(max_length=20, choices=LEVEL_CHOICES, default="Beginner")
    english_level = models.CharField(max_length=20, choices=LEVEL_CHOICES, default="Intermediate")
    avatar = models.ImageField(upload_to="avatars/", null=True, blank=True)
    avatar_data = models.BinaryField(null=True, blank=True, editable=False)
    avatar_mime = models.CharField(max_length=40, blank=True, default="")
    avatar_version = models.PositiveIntegerField(default=0)
    email_verified = models.BooleanField(default=False)
    role = models.CharField(max_length=10, choices=ROLES, default="student")
    goal = models.CharField(max_length=30, choices=GOALS, default="beginner_to_advanced")
    preferred_course = models.ForeignKey("courses.Course", null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    daily_xp_goal = models.PositiveIntegerField(default=50)
    preferences = models.JSONField(default=dict, blank=True)  # e.g. {"ai_hints": true, "simple_english": false}
    placement_completed = models.BooleanField(default=False)
    # gamification (denormalised for fast leaderboards)
    xp = models.PositiveIntegerField(default=0)
    current_streak = models.PositiveIntegerField(default=0)
    longest_streak = models.PositiveIntegerField(default=0)
    last_activity_date = models.DateField(null=True, blank=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username"]
    objects = UserManager()

    def avatar_url_path(self):
        if self.avatar_data:
            return f"/api/auth/avatar/{self.id}/?v={self.avatar_version}"
        return self.avatar.url if self.avatar else None

    @property
    def is_mentor(self):
        return self.role == "mentor" or self.is_staff

    def __str__(self):
        return self.email


def _hash(code):
    return hashlib.sha256(f"{settings.SECRET_KEY}:{code}".encode()).hexdigest()


class EmailCode(models.Model):
    PURPOSES = [("verify", "Verify email"), ("password", "Password reset code"),
                ("email_old", "Email change (old)"), ("email_new", "Email change (new)")]
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="codes")
    purpose = models.CharField(max_length=12, choices=PURPOSES)
    target_email = models.EmailField()
    code_hash = models.CharField(max_length=64)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    attempts = models.PositiveSmallIntegerField(default=0)
    used = models.BooleanField(default=False)

    @classmethod
    def issue(cls, user, purpose, target_email=None):
        cls.objects.filter(user=user, purpose=purpose, used=False).update(used=True)
        code = f"{secrets.randbelow(10**6):06d}"
        cls.objects.create(user=user, purpose=purpose, target_email=(target_email or user.email).lower(),
                           code_hash=_hash(code),
                           expires_at=timezone.now() + timedelta(minutes=settings.EMAIL_CODE_TTL_MINUTES))
        return code

    @classmethod
    def verify(cls, user, purpose, code, target_email=None):
        """True if code is valid (and consumes it). Max 5 attempts per issued code."""
        qs = cls.objects.filter(user=user, purpose=purpose, used=False, expires_at__gt=timezone.now())
        if target_email:
            qs = qs.filter(target_email=target_email.lower())
        obj = qs.order_by("-created_at").first()
        if not obj or obj.attempts >= 5:
            return False
        obj.attempts += 1
        if secrets.compare_digest(obj.code_hash, _hash(str(code).strip())):
            obj.used = True
            obj.save(update_fields=["attempts", "used"])
            return True
        obj.save(update_fields=["attempts"])
        return False
