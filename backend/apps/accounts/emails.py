from django.conf import settings
from django.core.mail import send_mail


def send_code(to, subject, code, intro):
    body = (f"{intro}\n\nYour code: {code}\n\nIt expires in {settings.EMAIL_CODE_TTL_MINUTES} minutes. "
            "If you didn't request this, you can ignore this email.\n\n— CodeMaster")
    send_mail(f"CodeMaster – {subject}", body, settings.DEFAULT_FROM_EMAIL, [to], fail_silently=False)


def send_reset_link(user, link):
    body = (f"Hi {user.username},\n\nReset your CodeMaster password using this link:\n{link}\n\n"
            "If you didn't request this, ignore this email.\n\n— CodeMaster")
    send_mail("CodeMaster – Reset your password", body, settings.DEFAULT_FROM_EMAIL, [user.email])
