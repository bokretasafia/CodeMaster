"""XP, streaks and badges."""
from datetime import timedelta

from django.db.models import F, Sum
from django.utils import timezone

from .models import UserBadge, XPEvent

BADGES = {
    "first_steps": ("First Steps", "Pass your first exercise", "🌱"),
    "streak_3": ("On a Roll", "3-day streak", "🔥"),
    "streak_7": ("Week Warrior", "7-day streak", "⚡"),
    "streak_30": ("Unstoppable", "30-day streak", "🏆"),
    "xp_100": ("Rising Star", "Earn 100 XP", "⭐"),
    "xp_500": ("Code Knight", "Earn 500 XP", "🛡️"),
    "xp_1000": ("Code Master", "Earn 1000 XP", "👑"),
    "perfect": ("Perfectionist", "Score 100% on an exercise", "💯"),
    "polyglot": ("Polyglot", "Pass exercises in 3 different languages", "🌍"),
    "chapter_master": ("Chapter Master", "Finish a chapter at 100%", "📘"),
    "course_complete": ("Graduate", "Earn a course certificate", "🎓"),
    "challenger": ("Challenger", "Complete 5 personalised challenges", "🎯"),
    "pair_partner": ("Pair Partner", "Join a pair-programming session", "🤝"),
    "interview_ready": ("Interview Ready", "Score 70%+ on a coding test", "💼"),
    "debugger": ("Bug Hunter", "Pass 5 spot/identify-error exercises", "🐞"),
}


def touch_streak(user):
    today = timezone.localdate()
    if user.last_activity_date == today:
        return
    if user.last_activity_date == today - timedelta(days=1):
        user.current_streak += 1
    else:
        user.current_streak = 1
    user.longest_streak = max(user.longest_streak, user.current_streak)
    user.last_activity_date = today
    user.save(update_fields=["current_streak", "longest_streak", "last_activity_date"])


def xp_today(user):
    start = timezone.now().replace(hour=0, minute=0, second=0, microsecond=0)
    return XPEvent.objects.filter(user=user, created_at__gte=start).aggregate(s=Sum("amount"))["s"] or 0


def award_xp(user, amount, reason, ref=""):
    """Returns {"xp": gained, "badges": [codes newly earned]}"""
    if amount > 0:
        XPEvent.objects.create(user=user, amount=amount, reason=reason, ref=str(ref)[:60])
        type(user).objects.filter(pk=user.pk).update(xp=F("xp") + amount)
        user.refresh_from_db(fields=["xp"])
    touch_streak(user)
    return {"xp": amount, "badges": check_badges(user)}


def award_activity(user, reason, amount, daily_cap=None):
    """Small XP for low-value activity (running code, reading lectures) with a per-day cap."""
    if daily_cap is not None:
        start = timezone.now().replace(hour=0, minute=0, second=0, microsecond=0)
        n = XPEvent.objects.filter(user=user, reason=reason, created_at__gte=start).count()
        if n >= daily_cap:
            touch_streak(user)
            return {"xp": 0, "badges": []}
    return award_xp(user, amount, reason)


def _earn(user, code):
    _, created = UserBadge.objects.get_or_create(user=user, code=code)
    return created


def check_badges(user):
    from apps.exercises.models import Submission
    from apps.learning.models import Certificate, Challenge
    from apps.collab.models import PairRoom
    new = []
    have = set(UserBadge.objects.filter(user=user).values_list("code", flat=True))

    def grant(code, cond):
        if cond and code not in have and _earn(user, code):
            new.append(code)
            have.add(code)

    grant("streak_3", user.current_streak >= 3)
    grant("streak_7", user.current_streak >= 7)
    grant("streak_30", user.current_streak >= 30)
    grant("xp_100", user.xp >= 100)
    grant("xp_500", user.xp >= 500)
    grant("xp_1000", user.xp >= 1000)
    passed = Submission.objects.filter(user=user, passed=True)
    if passed.exists():
        grant("first_steps", True)
        grant("perfect", passed.filter(score=100).exists())
        grant("polyglot", passed.values("exercise__chapter__course").distinct().count() >= 3)
        grant("debugger", passed.filter(exercise__type__in=["spot_error", "identify_error"]).values("exercise").distinct().count() >= 5)
    grant("course_complete", Certificate.objects.filter(user=user).exists())
    grant("challenger", Challenge.objects.filter(user=user, completed=True).count() >= 5)
    grant("pair_partner", PairRoom.objects.filter(participants=user).exists())
    return new
