"""TOTP (RFC 6238 / Google Authenticator) 2FA service with encrypted-at-rest secrets and backup codes."""

from __future__ import annotations

import base64
import hashlib
import io
import secrets
from typing import Iterable

import pyotp
import qrcode
import qrcode.image.svg
from cryptography.fernet import Fernet, InvalidToken
from flask import current_app
from werkzeug.security import check_password_hash, generate_password_hash

TOTP_ISSUER = "GameTableSync"
BACKUP_CODE_COUNT = 8


def _get_fernet() -> Fernet:
    raw_secret = (
        current_app.config.get("SECRET_KEY")
        or current_app.config.get("JWT_SECRET_KEY")
        or ""
    )
    if not raw_secret:
        raise RuntimeError("SECRET_KEY or JWT_SECRET_KEY must be configured for 2FA secret encryption.")
    digest = hashlib.sha256(f"gts-totp-v1:{raw_secret}".encode("utf-8")).digest()
    return Fernet(base64.urlsafe_b64encode(digest))


def encrypt_totp_secret(secret: str) -> str:
    return _get_fernet().encrypt(secret.encode("utf-8")).decode("utf-8")


def decrypt_totp_secret(token: str | None) -> str | None:
    if not token:
        return None
    try:
        return _get_fernet().decrypt(token.encode("utf-8")).decode("utf-8")
    except (InvalidToken, ValueError):
        return None


def generate_totp_secret() -> str:
    return pyotp.random_base32()


def build_provisioning_uri(secret: str, account_email: str, issuer: str = TOTP_ISSUER) -> str:
    totp = pyotp.TOTP(secret)
    return totp.provisioning_uri(name=account_email, issuer_name=issuer)


def generate_qr_svg_bytes(content: str, *, box_size: int = 8, border: int = 2) -> bytes:
    """Generates raw crisp vector SVG QR code bytes for any content string."""
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=box_size,
        border=border,
    )
    qr.add_data(content)
    qr.make(fit=True)
    img = qr.make_image(image_factory=qrcode.image.svg.SvgPathImage)
    buf = io.BytesIO()
    img.save(buf)
    return buf.getvalue()


def generate_qr_svg_data_uri(provisioning_uri: str) -> str:
    """Generates a crisp vector SVG QR code data URI compatible with Google Authenticator."""
    encoded = base64.b64encode(generate_qr_svg_bytes(provisioning_uri)).decode("ascii")
    return f"data:image/svg+xml;base64,{encoded}"


def normalize_totp_code(raw: str | None) -> str:
    return "".join(ch for ch in str(raw or "") if ch.isalnum()).upper()


def verify_totp_code(secret: str | None, code: str | None) -> bool:
    if not secret:
        return False
    clean = "".join(ch for ch in str(code or "") if ch.isdigit())
    if len(clean) != 6:
        return False
    totp = pyotp.TOTP(secret)
    return bool(totp.verify(clean, valid_window=1))


def generate_backup_codes(count: int = BACKUP_CODE_COUNT) -> tuple[list[str], list[str]]:
    """Returns (plaintext_display_codes, hashed_codes_for_db)."""
    alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    plain_codes: list[str] = []
    hashed_codes: list[str] = []
    for _ in range(count):
        raw = "".join(secrets.choice(alphabet) for _ in range(8))
        formatted = f"{raw[:4]}-{raw[4:]}"
        plain_codes.append(formatted)
        hashed_codes.append(generate_password_hash(raw))
    return plain_codes, hashed_codes


def consume_backup_code(
    stored_hashes: Iterable[str] | None, submitted_code: str | None
) -> tuple[bool, list[str]]:
    """Checks a recovery code against stored hashes; removes the matched one (single-use)."""
    hashes = list(stored_hashes or [])
    candidate = normalize_totp_code(submitted_code)
    if len(candidate) != 8 or not hashes:
        return False, hashes

    for idx, h in enumerate(hashes):
        if isinstance(h, str) and check_password_hash(h, candidate):
            remaining = hashes[:idx] + hashes[idx + 1 :]
            return True, remaining
    return False, hashes
