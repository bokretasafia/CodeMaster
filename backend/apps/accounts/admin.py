from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User


@admin.register(User)
class CMUserAdmin(UserAdmin):
    ordering = ("email",)
    list_display = ("email", "username", "role", "programming_level", "xp", "email_verified")
    fieldsets = UserAdmin.fieldsets + (("CodeMaster", {"fields": ("bio", "programming_level", "english_level", "role", "goal",
                                                                   "email_verified", "xp", "current_streak", "preferences")}),)
    add_fieldsets = ((None, {"classes": ("wide",), "fields": ("email", "username", "password1", "password2")}),)
