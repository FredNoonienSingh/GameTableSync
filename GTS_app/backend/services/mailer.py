import html
import os
import secrets
import smtplib
import ssl
import string
import sys
from email.message import EmailMessage


def log(msg: str) -> None:
    print(msg, file=sys.stderr, flush=True)


_AMBIGUOUS_CHARS = set("lI1O0")
_SAFE_UPPER = "".join(c for c in string.ascii_uppercase if c not in _AMBIGUOUS_CHARS)
_SAFE_LOWER = "".join(c for c in string.ascii_lowercase if c not in _AMBIGUOUS_CHARS)
_SAFE_DIGITS = "".join(c for c in string.digits if c not in _AMBIGUOUS_CHARS)
_SAFE_SYMBOLS = "!@#$%^&*()-_=+"


def _env_bool(name: str, default: bool = False) -> bool:
    raw = os.environ.get(name)
    if raw is None:
        return default
    return raw.strip().lower() in ("1", "true", "yes", "on")


def is_mail_mock_mode() -> bool:
    if _env_bool("IS_DEMO_INSTANCE", False):
        return True
    return _env_bool("MAIL_MOCK_MODE", False)


def _smtp_config() -> dict:
    host = (os.environ.get("SMTP_HOST") or "").strip()
    port_raw = (os.environ.get("SMTP_PORT") or "465").strip()
    try:
        port = int(port_raw)
    except ValueError:
        port = 465
    user = (os.environ.get("SMTP_USER") or "").strip()
    password = os.environ.get("SMTP_PASS") or ""
    from_email = (os.environ.get("SMTP_FROM_EMAIL") or user).strip()
    from_name = (os.environ.get("SMTP_FROM_NAME") or "GameTableSync").strip()
    use_ssl = _env_bool("SMTP_USE_SSL", default=(port == 465))
    use_tls = _env_bool("SMTP_USE_TLS", default=(not use_ssl))
    return {
        "host": host,
        "port": port,
        "user": user,
        "password": password,
        "from_email": from_email,
        "from_name": from_name,
        "use_ssl": use_ssl,
        "use_tls": use_tls,
    }


def is_smtp_configured() -> bool:
    cfg = _smtp_config()
    return bool(cfg["host"] and cfg["from_email"])


def _sanitize_header(value: str) -> str:
    return (value or "").replace("\r", " ").replace("\n", " ").strip()


def generate_safe_password(length: int = 20) -> str:
    """Generates a cryptographically strong password with mixed character classes."""
    target_len = max(int(length), 16)
    required = [
        secrets.choice(_SAFE_UPPER),
        secrets.choice(_SAFE_UPPER),
        secrets.choice(_SAFE_LOWER),
        secrets.choice(_SAFE_LOWER),
        secrets.choice(_SAFE_DIGITS),
        secrets.choice(_SAFE_DIGITS),
        secrets.choice(_SAFE_SYMBOLS),
        secrets.choice(_SAFE_SYMBOLS),
    ]
    pool = _SAFE_UPPER + _SAFE_LOWER + _SAFE_DIGITS + _SAFE_SYMBOLS
    chars = required + [secrets.choice(pool) for _ in range(target_len - len(required))]
    secrets.SystemRandom().shuffle(chars)
    return "".join(chars)


def send_email(
    *,
    to_email: str,
    subject: str,
    text_body: str,
    html_body: str | None = None,
    reply_to: str | None = None,
    from_name: str | None = None,
) -> tuple[bool, str | None]:
    """Sends an email via SMTP (SSL on 465 or STARTTLS on 587). Supports MAIL_MOCK_MODE=true."""
    clean_to = _sanitize_header(to_email)
    clean_subject = _sanitize_header(subject)
    if not clean_to or "@" not in clean_to:
        return False, "Ungültige Empfänger-E-Mail-Adresse."

    if is_mail_mock_mode():
        log(f"DEBUG [Mailer Mock]: Would send email to={clean_to} | subject={clean_subject}")
        return True, None

    cfg = _smtp_config()
    if not cfg["host"] or not cfg["from_email"]:
        log("ERROR [Mailer]: SMTP_HOST or SMTP_USER/SMTP_FROM_EMAIL is not configured.")
        return False, "SMTP-Server ist auf dem Backend noch nicht konfiguriert."

    sender_name = _sanitize_header(from_name or cfg["from_name"])
    msg = EmailMessage()
    msg["Subject"] = clean_subject
    msg["From"] = f"{sender_name} <{cfg['from_email']}>" if sender_name else cfg["from_email"]
    msg["To"] = clean_to
    if reply_to:
        clean_reply = _sanitize_header(reply_to)
        if clean_reply:
            msg["Reply-To"] = clean_reply

    msg.set_content(text_body)
    if html_body:
        msg.add_alternative(html_body, subtype="html")

    try:
        context = ssl.create_default_context()
        if cfg["use_ssl"]:
            with smtplib.SMTP_SSL(cfg["host"], cfg["port"], timeout=15, context=context) as server:
                if cfg["user"] and cfg["password"]:
                    server.login(cfg["user"], cfg["password"])
                server.send_message(msg)
        else:
            with smtplib.SMTP(cfg["host"], cfg["port"], timeout=15) as server:
                server.ehlo()
                if cfg["use_tls"]:
                    server.starttls(context=context)
                    server.ehlo()
                if cfg["user"] and cfg["password"]:
                    server.login(cfg["user"], cfg["password"])
                server.send_message(msg)
        log(f"DEBUG [Mailer]: Email sent to={clean_to} | subject={clean_subject}")
        return True, None
    except Exception as exc:
        log(f"ERROR [Mailer]: Failed to send email to={clean_to}: {exc}")
        return False, "E-Mail konnte nicht versendet werden."


def send_contact_email(sender_email: str, subject: str, message: str) -> tuple[bool, str | None]:
    """Forwards a landing-page contact form submission to CONTACT_RECEIVER_EMAIL (or SMTP_USER)."""
    receiver = (
        os.environ.get("CONTACT_RECEIVER_EMAIL")
        or os.environ.get("SMTP_USER")
        or ""
    ).strip()
    if not receiver and not is_mail_mock_mode():
        log("ERROR [Mailer]: CONTACT_RECEIVER_EMAIL / SMTP_USER missing.")
        return False, "Empfänger-E-Mail ist nicht konfiguriert."

    clean_sender = _sanitize_header(sender_email)
    clean_subject = _sanitize_header(subject)
    text_body = f"Neue Kontaktanfrage von: {clean_sender}\n\nNachricht:\n{message}"
    html_body = (
        f"<p><strong>Neue Kontaktanfrage von:</strong> {html.escape(clean_sender)}</p>"
        f"<p><strong>Nachricht:</strong></p>"
        f"<pre style=\"font-family:sans-serif;white-space:pre-wrap;\">{html.escape(message)}</pre>"
    )
    return send_email(
        to_email=receiver or "mock@gametablesync.local",
        subject=f"[Web Kontakt] {clean_subject}",
        text_body=text_body,
        html_body=html_body,
        reply_to=clean_sender,
        from_name="GameTableSync Kontakt",
    )


def send_password_reset_email(
    to_email: str,
    display_name: str,
    reset_url: str,
    expires_minutes: int = 30,
) -> tuple[bool, str | None]:
    """Sends a password reset link email to a user."""
    text_body = (
        f"Hallo {display_name},\n\n"
        f"du hast angefordert, dein Passwort bei GameTableSync zurückzusetzen.\n"
        f"Nutze den folgenden Link (gültig für {expires_minutes} Minuten):\n\n"
        f"{reset_url}\n\n"
        f"Falls du diese Anfrage nicht gestellt hast, kannst du diese E-Mail ignorieren.\n"
        f"— Dein GameTableSync Team"
    )
    html_body = (
        f"<p>Hallo <strong>{html.escape(display_name)}</strong>,</p>"
        f"<p>du hast angefordert, dein Passwort bei <strong>GameTableSync</strong> zurückzusetzen.</p>"
        f"<p><a href=\"{html.escape(reset_url, quote=True)}\" "
        f"style=\"display:inline-block;padding:10px 18px;background:#2563eb;color:#ffffff;"
        f"text-decoration:none;border-radius:6px;font-weight:600;\">Passwort zurücksetzen</a></p>"
        f"<p style=\"font-size:12px;color:#64748b;\">Der Link ist {expires_minutes} Minuten gültig. "
        f"Falls du diese Anfrage nicht gestellt hast, ignoriere diese E-Mail einfach.</p>"
    )
    return send_email(
        to_email=to_email,
        subject="GameTableSync — Passwort zurücksetzen",
        text_body=text_body,
        html_body=html_body,
    )


def send_admin_credentials_email(
    to_email: str,
    display_name: str,
    generated_password: str,
    login_url: str,
) -> tuple[bool, str | None]:
    """Sends initial generated credentials for a newly created admin account."""
    text_body = (
        f"Hallo {display_name},\n\n"
        f"dein GameTableSync Admin-Account wurde erstellt.\n\n"
        f"E-Mail: {to_email}\n"
        f"Temporäres Passwort: {generated_password}\n"
        f"Login: {login_url}\n\n"
        f"Bitte ändere dein Passwort nach dem ersten Login in deinen Account-Einstellungen.\n"
        f"— GameTableSync"
    )
    html_body = (
        f"<p>Hallo <strong>{html.escape(display_name)}</strong>,</p>"
        f"<p>dein <strong>GameTableSync Admin-Account</strong> wurde erstellt.</p>"
        f"<ul>"
        f"<li><strong>E-Mail:</strong> {html.escape(to_email)}</li>"
        f"<li><strong>Temporäres Passwort:</strong> <code>{html.escape(generated_password)}</code></li>"
        f"</ul>"
        f"<p><a href=\"{html.escape(login_url, quote=True)}\" "
        f"style=\"display:inline-block;padding:10px 18px;background:#2563eb;color:#ffffff;"
        f"text-decoration:none;border-radius:6px;font-weight:600;\">Zum Login</a></p>"
        f"<p style=\"font-size:12px;color:#64748b;\">Bitte ändere dein Passwort direkt nach dem ersten Login.</p>"
    )
    return send_email(
        to_email=to_email,
        subject="GameTableSync — Dein Admin-Zugang",
        text_body=text_body,
        html_body=html_body,
    )
