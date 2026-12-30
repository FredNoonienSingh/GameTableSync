"""Unit tests for RFC 6238 TOTP 2FA, backup codes, Fernet encryption, and SVG QR generation."""

import base64
from flask import Flask
import pyotp

from services.totp import (
    build_provisioning_uri,
    consume_backup_code,
    decrypt_totp_secret,
    encrypt_totp_secret,
    generate_backup_codes,
    generate_qr_svg_bytes,
    generate_qr_svg_data_uri,
    generate_totp_secret,
    verify_totp_code,
)


def test_totp_secret_encryption_roundtrip():
    secret = generate_totp_secret()
    assert len(secret) >= 16

    app = Flask(__name__)
    app.config["SECRET_KEY"] = "unit-test-master-secret-key"
    with app.app_context():
        token = encrypt_totp_secret(secret)
        assert token != secret
        assert decrypt_totp_secret(token) == secret

    other_app = Flask(__name__)
    other_app.config["SECRET_KEY"] = "completely-different-key"
    with other_app.app_context():
        assert decrypt_totp_secret(token) is None


def test_totp_code_verification():
    secret = generate_totp_secret()
    valid_code = pyotp.TOTP(secret).now()

    assert verify_totp_code(secret, valid_code) is True
    assert verify_totp_code(secret, f" {valid_code[:3]} {valid_code[3:]} ") is True
    assert verify_totp_code(secret, "000000") is False or valid_code == "000000"
    assert verify_totp_code(secret, "not-a-code") is False
    assert verify_totp_code("", valid_code) is False


def test_provisioning_uri_format():
    secret = generate_totp_secret()
    uri = build_provisioning_uri(secret, "admin@gametablesync.com")
    assert uri.startswith("otpauth://totp/")
    assert "GameTableSync" in uri
    assert secret in uri


def test_backup_codes_single_use():
    plain_codes, hashed_codes = generate_backup_codes(count=8)
    assert len(plain_codes) == 8
    assert len(hashed_codes) == 8
    assert len(set(plain_codes)) == 8

    # First use succeeds and removes that code
    matched, remaining = consume_backup_code(hashed_codes, plain_codes[0])
    assert matched is True
    assert len(remaining) == 7

    # Reusing the same code fails
    matched_again, remaining_again = consume_backup_code(remaining, plain_codes[0])
    assert matched_again is False
    assert len(remaining_again) == 7

    # Normalized lowercase without hyphen also matches
    normalized = plain_codes[1].replace("-", "").lower()
    matched_norm, remaining_norm = consume_backup_code(remaining_again, normalized)
    assert matched_norm is True
    assert len(remaining_norm) == 6


def test_qr_svg_generation():
    svg_bytes = generate_qr_svg_bytes("https://app.gametablesync.com/de/s/test-club")
    assert isinstance(svg_bytes, bytes)
    assert b"<svg" in svg_bytes
    assert b"</svg>" in svg_bytes
    assert b"gts-qr-logo" not in svg_bytes

    branded_svg = generate_qr_svg_bytes(
        "https://app.gametablesync.com/de/s/test-club", embed_logo=True
    )
    assert b'id="gts-qr-logo"' in branded_svg
    assert b"#1d5fdf" in branded_svg

    data_uri = generate_qr_svg_data_uri(
        "https://app.gametablesync.com/de/s/test-club", embed_logo=True
    )
    assert data_uri.startswith("data:image/svg+xml;base64,")
    decoded = base64.b64decode(data_uri.split(",", 1)[1])
    assert b"<svg" in decoded
    assert b'id="gts-qr-logo"' in decoded
