from django.contrib.auth import password_validation
from rest_framework import serializers

from apps.core.constants import LEVELS
from .models import User


class UserSerializer(serializers.ModelSerializer):
    avatar_url = serializers.SerializerMethodField()
    is_mentor = serializers.BooleanField(read_only=True)
    preferred_course_slug = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "username", "email", "bio", "programming_level", "english_level", "avatar_url", "role",
                  "is_mentor", "goal", "preferred_course", "preferred_course_slug", "daily_xp_goal", "preferences",
                  "placement_completed", "xp", "current_streak", "longest_streak", "email_verified", "date_joined"]
        read_only_fields = ["id", "email", "role", "placement_completed", "xp", "current_streak", "longest_streak",
                            "email_verified", "date_joined"]

    def get_avatar_url(self, obj):
        path = obj.avatar_url_path()
        if not path:
            return None
        req = self.context.get("request")
        return req.build_absolute_uri(path) if req else path

    def get_preferred_course_slug(self, obj):
        return obj.preferred_course.slug if obj.preferred_course_id else None

    def validate_preferences(self, v):
        if not isinstance(v, dict) or len(str(v)) > 2000:
            raise serializers.ValidationError("Invalid preferences")
        return v


class SignupSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)
    password2 = serializers.CharField(write_only=True)
    english_level = serializers.ChoiceField(choices=LEVELS)
    programming_level = serializers.ChoiceField(choices=LEVELS)

    def validate_email(self, v):
        v = v.lower()
        if User.objects.filter(email=v).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return v

    def validate(self, attrs):
        if attrs["password"] != attrs["password2"]:
            raise serializers.ValidationError({"password2": "Passwords do not match."})
        password_validation.validate_password(attrs["password"])
        return attrs


def validate_new_password(data, user=None):
    if data.get("new_password") != data.get("confirm_password"):
        raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
    password_validation.validate_password(data["new_password"], user)
