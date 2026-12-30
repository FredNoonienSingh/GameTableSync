"""TOTP (RFC 6238 / Google Authenticator) 2FA service with encrypted-at-rest secrets and backup codes."""

from __future__ import annotations

import base64
import hashlib
import io
import re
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


GTS_LOGO_EMBLEM_PATHS: tuple[str, ...] = (
    "M 511.5 266 L 756 346.5 L 737 379.5 L 733.5 383 L 605.5 431 L 607 428.5 L 647.5 372 L 710 348.5 L 592.5 309 L 589.5 307 L 562.5 299 L 559.5 297 L 555.5 296 L 513 296 L 513 284.5 L 511.5 283 L 461.5 300 L 458 302.5 L 499.5 316 L 502.5 318 L 513 320 L 513 309.5 L 513.5 309 L 553.5 309 L 648.5 341 L 652 343.5 L 580.5 441 L 488.5 475 L 468.5 466 L 466 463.5 L 457 438.5 L 449.5 423 L 329.5 373 L 270 346.5 L 271.5 345 L 397.5 304 L 395 307.5 L 378.5 327 L 314 348.5 L 457.5 410 L 511 410 L 511 421.5 L 513.5 422 L 566 402.5 Q 539.98 391.54 511 385 L 511 395.5 L 510.5 396 L 457.5 396 L 371 359 L 371 356.5 L 404 318.5 L 408 312 Q 410.67 313.13 410 310.5 L 422 296 L 511.5 266 Z",
    "M 278.5 362 L 435.5 428 L 443 432.5 L 458 477.5 L 467 501.5 L 469.5 505 L 486 510 L 508 558.5 L 508 561.5 L 495.5 595 L 479 586 L 433 450 L 292 388 L 278.5 362 Z",
    "M 696.5 410 Q 699.83 408.88 699 411.5 L 729 492.5 L 726.5 495 L 708.5 503 L 652 427 L 667.5 421 L 698.5 460 L 699 458.5 L 683 415.5 L 696.5 410 Z",
    "M 323 416 L 339 422 L 325 460.5 L 327 459.5 L 350.5 428 L 366 434 L 360 444.5 L 315.5 503 L 295 492.5 L 323 416 Z",
    "M 608.5 443 L 659.5 464 L 668 469.5 L 685 493.5 L 683.5 493 L 588 451.5 L 608.5 443 Z",
    "M 397.5 450 L 404.5 451 L 420 458.5 L 393.5 471 L 340 493 L 344 485.5 L 360.5 466 L 397.5 450 Z",
    "M 579.5 454 Q 583.25 452.75 582 456.5 L 536 586 L 506.5 599 L 506 595.5 L 553 464 L 579.5 454 Z",
    "M 538.5 470 Q 541.13 469.17 540 472.5 L 514 545 Q 511.33 546.13 512 543.5 L 501 517.5 L 516 478 L 538.5 470 Z",
)


def _inject_gts_logo_into_qr_svg(svg_bytes: bytes) -> bytes:
    """Embeds a crisp white-backed vector GTS emblem into the center of a QR SVG."""
    svg_text = svg_bytes.decode("utf-8")
    vb_match = re.search(r'viewBox="0\s+0\s+([0-9.]+)\s+([0-9.]+)"', svg_text)
    if not vb_match:
        return svg_bytes

    w = float(vb_match.group(1))
    h = float(vb_match.group(2))

    # Ensure crisp white background inside standalone SVG downloads
    bg_rect = f'<rect x="0" y="0" width="{w:.3f}" height="{h:.3f}" fill="#ffffff"/>'
    svg_text = re.sub(r"(<svg\b[^>]*>)", rf"\1{bg_rect}", svg_text, count=1)

    # Center badge covers ~5% of QR area (well within ERROR_CORRECT_H 30% tolerance)
    badge_w = w * 0.26
    badge_h = h * 0.21
    bx = (w - badge_w) / 2.0
    by = (h - badge_h) / 2.0
    rx = badge_h * 0.22
    stroke_w = max(0.15, w * 0.0065)

    pad_x = badge_w * 0.12
    pad_y = badge_h * 0.14
    lx = bx + pad_x
    ly = by + pad_y
    lw = badge_w - (pad_x * 2.0)
    lh = badge_h - (pad_y * 2.0)

    emblem_paths = "".join(
        f'<path fill="#1d5fdf" d="{d}"/>' for d in GTS_LOGO_EMBLEM_PATHS
    )
    logo_group = (
        '<g id="gts-qr-logo">'
        f'<rect x="{bx:.3f}" y="{by:.3f}" width="{badge_w:.3f}" height="{badge_h:.3f}" '
        f'rx="{rx:.3f}" ry="{rx:.3f}" fill="#ffffff" stroke="#1864ff" stroke-width="{stroke_w:.3f}"/>'
        f'<svg x="{lx:.3f}" y="{ly:.3f}" width="{lw:.3f}" height="{lh:.3f}" '
        'viewBox="266 262 494 341" preserveAspectRatio="xMidYMid meet">'
        f"{emblem_paths}"
        "</svg>"
        "</g>"
    )

    if "</svg>" in svg_text:
        svg_text = svg_text.replace("</svg>", f"{logo_group}</svg>", 1)
    return svg_text.encode("utf-8")


def generate_qr_svg_bytes(
    content: str,
    *,
    box_size: int = 8,
    border: int = 2,
    embed_logo: bool = False,
) -> bytes:
    """Generates raw crisp vector SVG QR code bytes for any content string."""
    qr = qrcode.QRCode(
        version=None,
        error_correction=(
            qrcode.constants.ERROR_CORRECT_H
            if embed_logo
            else qrcode.constants.ERROR_CORRECT_M
        ),
        box_size=box_size,
        border=border,
    )
    qr.add_data(content)
    qr.make(fit=True)
    img = qr.make_image(image_factory=qrcode.image.svg.SvgPathImage)
    buf = io.BytesIO()
    img.save(buf)
    raw_svg = buf.getvalue()
    if embed_logo:
        return _inject_gts_logo_into_qr_svg(raw_svg)
    return raw_svg


def generate_qr_svg_data_uri(provisioning_uri: str, *, embed_logo: bool = False) -> str:
    """Generates a crisp vector SVG QR code data URI (optionally with centered GTS emblem)."""
    encoded = base64.b64encode(
        generate_qr_svg_bytes(provisioning_uri, embed_logo=embed_logo)
    ).decode("ascii")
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
