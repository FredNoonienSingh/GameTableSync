import os
import uuid
from datetime import datetime, timedelta
from flask import Blueprint, request, jsonify
from werkzeug.security import check_password_hash, generate_password_hash
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy.exc import IntegrityError

from extensions import db
from models import (
    Announcement,
    Campaign,
    Club,
    ClubLicense,
    ClubTable,
    Event,
    Game,
    PlatformSetting,
    Tournament,
    User,
    get_all_tiers,
)
from models.licence import LicenseStatus, LicenseTier, LicenseType
from services.mailer import generate_safe_password, send_admin_credentials_email
from .utils import is_app_admin, is_admin_or_salesman, is_club_only_venue

admin_bp = Blueprint("admin", __name__)


@admin_bp.route("/api/admin/users", methods=["POST"])
@jwt_required()
def sudo_create_admin_user():
    """Creates a new user/admin account with a cryptographically generated safe password and emails the credentials."""
    if not is_app_admin():
        return jsonify({"msg": "Sudo-Zugriff verweigert (Nur AppAdmin)."}), 403

    data = request.get_json(silent=True) or {}
    username = (data.get("username") or data.get("display_name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    discord_account = (data.get("discord_account") or "").strip() or None
    grant_admin = bool(data.get("is_app_admin", True))
    grant_salesman = bool(data.get("is_salesman", False))

    if not username or not email or "@" not in email:
        return jsonify({"msg": "Benutzername und gültige E-Mail-Adresse sind erforderlich."}), 400

    generated_password = generate_safe_password(20)
    new_user = User(
        display_name=username,
        email=email,
        discord_account=discord_account,
        password_hash=generate_password_hash(generated_password),
        is_app_admin=grant_admin,
        is_salesman=grant_salesman,
    )

    try:
        db.session.add(new_user)
        db.session.flush()
    except IntegrityError:
        db.session.rollback()
        return jsonify({
            "msg": "Benutzername, E-Mail oder Discord-Account ist bereits vergeben."
        }), 409

    frontend_url = (os.environ.get("FRONTEND_URL") or "").strip().rstrip("/")
    login_url = f"{frontend_url}/de"
    ok, err = send_admin_credentials_email(
        to_email=new_user.email,
        display_name=new_user.display_name,
        generated_password=generated_password,
        login_url=login_url,
    )
    if not ok:
        db.session.rollback()
        return jsonify({
            "msg": err or "Zugangsdaten konnten nicht per E-Mail versendet werden. Account wurde nicht erstellt."
        }), 503

    db.session.commit()
    return jsonify({
        "msg": f"Account '{new_user.display_name}' erstellt und sicheres Passwort an {new_user.email} gesendet.",
        "user": {
            "id": new_user.id,
            "display_name": new_user.display_name,
            "email": new_user.email,
            "is_app_admin": new_user.is_app_admin,
        },
    }), 201


@admin_bp.route("/api/admin/users", methods=["GET"])
@jwt_required()
def get_all_users():
    if not is_app_admin():
        return jsonify({"msg": "Sudo-Zugriff verweigert (Nur AppAdmin)."}), 403

    users = User.query.order_by(User.created_at.desc()).all()
    return jsonify([
        {
            "id": u.id,
            "display_name": u.display_name,
            "email": u.email,
            "discord_account": u.discord_account,
            "is_app_admin": u.is_app_admin,
            "is_salesman": bool(getattr(u, "is_salesman", False)),
            "totp_enabled": bool(getattr(u, "totp_enabled", False)),
            "owned_clubs_count": u.owned_clubs.count(),
            "created_at": u.created_at.isoformat() if u.created_at else None,
        }
        for u in users
    ]), 200


@admin_bp.route("/api/admin/users/<string:user_id>/sudo-role", methods=["PUT"])
@jwt_required()
def toggle_app_admin_role(user_id):
    if not is_app_admin():
        return jsonify({"msg": "Sudo-Zugriff verweigert."}), 403

    admin_id = get_jwt_identity()
    if str(admin_id) == str(user_id):
        return jsonify({"msg": "Du kannst dir nicht selbst den AppAdmin-Status entziehen."}), 400

    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"msg": "Benutzer nicht gefunden."}), 404

    user.is_app_admin = not user.is_app_admin
    db.session.commit()
    return jsonify({"msg": "AppAdmin-Rolle aktualisiert.", "is_app_admin": user.is_app_admin}), 200


@admin_bp.route("/api/admin/users/<string:user_id>/salesman-role", methods=["PUT"])
@jwt_required()
def toggle_salesman_role(user_id):
    if not is_app_admin():
        return jsonify({"msg": "Sudo-Zugriff verweigert."}), 403

    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"msg": "Benutzer nicht gefunden."}), 404

    user.is_salesman = not bool(getattr(user, "is_salesman", False))
    db.session.commit()
    return jsonify({"msg": "Salesman-Rolle aktualisiert.", "is_salesman": user.is_salesman}), 200


@admin_bp.route("/api/admin/users/<string:user_id>", methods=["DELETE"])
@jwt_required()
def sudo_delete_user(user_id):
    """Global account deletion — strictly reserved for AppAdmin."""
    if not is_app_admin():
        return jsonify({"msg": "Sudo-Zugriff verweigert."}), 403

    data = request.get_json() or {}
    admin_password = data.get("password")

    admin_id = get_jwt_identity()
    admin_user = db.session.get(User, admin_id)

    if not admin_user or not admin_password or not check_password_hash(admin_user.password_hash, admin_password):
        return jsonify({"msg": "Falsches AppAdmin-Passwort. Löschung abgebrochen."}), 401

    if str(admin_user.id) == str(user_id):
        return jsonify({"msg": "Du kannst deinen eigenen Sudo-Account nicht löschen."}), 400

    user_to_delete = db.session.get(User, user_id)
    if not user_to_delete:
        return jsonify({"msg": "Benutzer nicht gefunden."}), 404

    db.session.delete(user_to_delete)
    db.session.commit()
    return jsonify({"msg": f"Benutzer '{user_to_delete.display_name}' global gelöscht."}), 200


@admin_bp.route("/api/admin/users/<string:user_id>/reset-2fa", methods=["POST"])
@jwt_required()
def sudo_reset_user_2fa(user_id):
    """Allows an MFA-verified AppAdmin to reset 2FA for a locked-out Store Owner, Salesman, or User."""
    if not is_app_admin():
        return jsonify({"msg": "Sudo-Zugriff verweigert."}), 403

    data = request.get_json(silent=True) or {}
    admin_password = data.get("password") or ""
    admin_id = get_jwt_identity()
    admin_user = db.session.get(User, admin_id)
    if (
        not admin_user
        or (admin_user.password_hash and not check_password_hash(admin_user.password_hash, admin_password))
    ):
        return jsonify({"msg": "Falsches AppAdmin-Passwort. 2FA-Reset abgebrochen."}), 401

    target = db.session.get(User, user_id)
    if not target:
        return jsonify({"msg": "Benutzer nicht gefunden."}), 404

    target.totp_enabled = False
    target.totp_secret_enc = None
    target.totp_pending_secret_enc = None
    target.totp_backup_codes = []
    db.session.commit()
    return jsonify({
        "msg": f"2FA für '{target.display_name}' zurückgesetzt. Bei der nächsten Anmeldung kann Google Authenticator neu eingerichtet werden.",
    }), 200


@admin_bp.route("/api/admin/clubs", methods=["GET"])
@jwt_required()
def sudo_get_all_clubs():
    if not is_app_admin():
        return jsonify({"msg": "Sudo-Zugriff verweigert."}), 403

    clubs = Club.query.order_by(Club.created_at.desc()).all()
    return jsonify([
        {
            "id": c.id,
            "name": c.name,
            "slug": c.slug,
            "owner_id": c.owner_id,
            "owner_name": c.owner.display_name if c.owner else None,
            "owner_email": c.owner.email if c.owner else None,
            "tier": c.tier,
            "tier_limits": c.tier_limits,
            "discord_guild_id": c.discord_guild_id,
            "is_virtual": bool(getattr(c, "is_virtual", False)),
            "tables_count": c.tables.count(),
            "employees_count": c.employees.count(),
            "bans_count": c.bans.count(),
        }
        for c in clubs
    ]), 200


@admin_bp.route("/api/admin/clubs/<string:club_id>/tier", methods=["PUT"])
@jwt_required()
def sudo_override_club_tier(club_id):
    """Allows AppAdmin to manually set or upgrade any Club's tier without Stripe."""
    if not is_app_admin():
        return jsonify({"msg": "Sudo-Zugriff verweigert."}), 403

    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"msg": "Club nicht gefunden."}), 404

    data = request.get_json() or {}
    tier = data.get("tier")
    tiers = get_all_tiers()
    if tier not in tiers:
        return jsonify({"msg": f"Ungültiges Tier. Verfügbar: {list(tiers.keys())}"}), 400

    if club.license:
        club.license.tier = tier
        club.license.status = "active"
    else:
        lic = ClubLicense(
            owner_id=club.owner_id,
            tier=tier,
            status="active",
            is_mock=True,
            stripe_subscription_id=f"sub_sudo_{uuid.uuid4().hex[:12]}",
            valid_until=datetime.utcnow() + timedelta(days=3650),
        )
        db.session.add(lic)
        db.session.flush()
        club.license_id = lic.id

    db.session.commit()
    tier_name = (tiers.get(tier) or {}).get("name") or tier
    return jsonify({"msg": f"Club '{club.name}' durch AppAdmin auf '{tier_name}' gesetzt!"}), 200


@admin_bp.route("/api/admin/clubs/<string:club_id>/virtual", methods=["PUT"])
@jwt_required()
def sudo_toggle_club_virtual(club_id):
    """Allows AppAdmin to toggle a Club's virtual/online mode."""
    if not is_app_admin():
        return jsonify({"msg": "Sudo-Zugriff verweigert."}), 403

    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"msg": "Club nicht gefunden."}), 404

    data = request.get_json() or {}
    is_virtual = bool(data.get("is_virtual", not getattr(club, "is_virtual", False)))
    club.is_virtual = is_virtual
    if is_virtual:
        club.latitude = None
        club.longitude = None
        club.geocoded_at = None
    db.session.commit()
    return jsonify({
        "msg": f"Club '{club.name}' ist jetzt {'virtuell (Online)' if is_virtual else 'physisch (Vor Ort)'}.",
        "is_virtual": club.is_virtual,
    }), 200


@admin_bp.route("/api/admin/clubs/<string:club_id>", methods=["DELETE"])
@jwt_required()
def sudo_delete_club(club_id):
    if not is_app_admin():
        return jsonify({"msg": "Sudo-Zugriff verweigert."}), 403

    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"msg": "Club nicht gefunden."}), 404

    db.session.delete(club)
    db.session.commit()
    return jsonify({"msg": f"Club '{club.name}' vollständig gelöscht."}), 200


def _tier_name(tiers: dict, tier_key: str) -> str:
    cfg = tiers.get(tier_key) or {}
    return cfg.get("name") or cfg.get("display_label") or tier_key


def _serialize_admin_license(lic: ClubLicense, tiers: dict) -> dict:
    now = datetime.utcnow()
    days_remaining = None
    if lic.valid_until:
        delta = lic.valid_until - now
        days_remaining = max(0, delta.days + (1 if delta.seconds > 0 and delta.days >= 0 else 0))
    return {
        **lic.to_dict(),
        "tier_label": _tier_name(tiers, lic.tier),
        "owner_name": lic.owner.display_name if lic.owner else None,
        "owner_email": lic.owner.email if lic.owner else None,
        "is_unlimited": bool(lic.valid_until is None or lic.billing_cycle == "unlimited"),
        "days_remaining": days_remaining,
        "clubs": [
            {"id": c.id, "name": c.name, "slug": c.slug}
            for c in lic.clubs.all()
        ],
    }


@admin_bp.route("/api/admin/license-targets", methods=["GET"])
@jwt_required()
def sudo_license_targets():
    """Minimal user & club selector list for Trial License generation (AppAdmin & Salesman)."""
    if not is_admin_or_salesman():
        return jsonify({"msg": "Zugriff verweigert (Nur AppAdmin oder Salesman)."}), 403

    users = User.query.order_by(User.display_name.asc()).all()
    clubs = Club.query.order_by(Club.name.asc()).all()
    return jsonify({
        "users": [
            {"id": u.id, "display_name": u.display_name, "email": u.email}
            for u in users
        ],
        "clubs": [
            {"id": c.id, "name": c.name}
            for c in clubs
        ],
    }), 200


@admin_bp.route("/api/admin/licenses", methods=["GET"])
@jwt_required()
def sudo_list_licenses():
    if not is_admin_or_salesman():
        return jsonify({"msg": "Zugriff verweigert (Nur AppAdmin oder Salesman)."}), 403

    tiers = get_all_tiers()
    rows = ClubLicense.query.order_by(ClubLicense.created_at.desc()).all()
    return jsonify([_serialize_admin_license(lic, tiers) for lic in rows]), 200


@admin_bp.route("/api/admin/licenses/trial", methods=["POST"])
@jwt_required()
def sudo_create_trial_license():
    """Generates a time-limited trial license (AppAdmin/Salesman) or an unlimited lifetime license (AppAdmin/Sudo only)."""
    if not is_admin_or_salesman():
        return jsonify({"msg": "Zugriff verweigert (Nur AppAdmin oder Salesman)."}), 403

    data = request.get_json(silent=True) or {}
    owner_id = (data.get("owner_id") or "").strip()
    tier = (data.get("tier") or LicenseTier.STRONGHOLD.value).strip()
    club_id = (data.get("club_id") or "").strip() or None
    trial_note = (data.get("trial_note") or "").strip()[:200] or None
    is_unlimited = bool(data.get("is_unlimited", False))

    if is_unlimited:
        if not is_app_admin():
            return jsonify({"msg": "Unbegrenzte Lizenzen können nur von Sudo-Admins erstellt werden."}), 403
        duration_days = None
    else:
        try:
            duration_days = int(data.get("duration_days") or 30)
        except (TypeError, ValueError):
            return jsonify({"msg": "Ungültige Laufzeit (Tage)."}), 400
        if duration_days < 1 or duration_days > 3650:
            return jsonify({"msg": "Laufzeit muss zwischen 1 und 3650 Tagen liegen."}), 400

    tiers = get_all_tiers()
    if tier not in tiers:
        return jsonify({"msg": f"Ungültiges Tier. Verfügbar: {list(tiers.keys())}"}), 400

    owner = db.session.get(User, owner_id) if owner_id else None
    if not owner:
        return jsonify({"msg": "Benutzer nicht gefunden."}), 404

    club = None
    if club_id:
        club = db.session.get(Club, club_id)
        if not club:
            return jsonify({"msg": "Club nicht gefunden."}), 404

    tier_cfg = tiers[tier]
    if tier == LicenseTier.OUTPOST.value:
        lic_type = LicenseType.NON_PROFIT.value
    elif tier == LicenseTier.FORTRESS_OF_TERRA.value:
        lic_type = LicenseType.MULTI_STORE_HOST.value
    else:
        lic_type = LicenseType.SINGLE_COMMERCIAL.value

    now = datetime.utcnow()
    lic = ClubLicense(
        owner_id=owner.id,
        tier=tier,
        status=LicenseStatus.ACTIVE.value,
        license_type=lic_type,
        included_stores=int(tier_cfg.get("included_stores") or 1),
        extra_stores=0,
        billing_cycle="unlimited" if is_unlimited else "trial",
        discount_percent=100,
        price_eur=0.0,
        stripe_subscription_id=(
            f"sudo_unlimited_{uuid.uuid4().hex[:14]}"
            if is_unlimited
            else f"trial_{uuid.uuid4().hex[:14]}"
        ),
        is_mock=not is_unlimited,
        is_trial=not is_unlimited,
        trial_note=trial_note,
        issued_at=now,
        valid_until=None if is_unlimited else (now + timedelta(days=duration_days)),
    )
    db.session.add(lic)
    db.session.flush()

    if club is not None:
        club.license_id = lic.id

    db.session.commit()
    tier_name = _tier_name(tiers, tier)
    msg = (
        f"Unbegrenzte Lizenz ({tier_name}, ∞) für '{owner.display_name}' erstellt!"
        if is_unlimited
        else f"Trial-Lizenz ({tier_name}, {duration_days} Tage) für '{owner.display_name}' erstellt!"
    )
    return jsonify({
        "msg": msg,
        "license": _serialize_admin_license(lic, tiers),
    }), 201


@admin_bp.route("/api/admin/licenses/<string:license_id>", methods=["PUT"])
@jwt_required()
def sudo_update_license(license_id):
    if not is_admin_or_salesman():
        return jsonify({"msg": "Zugriff verweigert (Nur AppAdmin oder Salesman)."}), 403

    lic = db.session.get(ClubLicense, license_id)
    if not lic:
        return jsonify({"msg": "Lizenz nicht gefunden."}), 404

    data = request.get_json(silent=True) or {}
    tiers = get_all_tiers()

    if "tier" in data and data["tier"] in tiers:
        lic.tier = data["tier"]
        lic.included_stores = int(tiers[lic.tier].get("included_stores") or 1)
    if data.get("is_unlimited") is True:
        if not is_app_admin():
            return jsonify({"msg": "Unbegrenzte Lizenzen können nur von Sudo-Admins gesetzt werden."}), 403
        lic.valid_until = None
        lic.billing_cycle = "unlimited"
        lic.is_trial = False
        lic.is_mock = False
        lic.status = LicenseStatus.ACTIVE.value
    elif "extend_days" in data:
        try:
            extra_days = int(data["extend_days"])
            if extra_days > 0:
                base = lic.valid_until if (lic.valid_until and lic.valid_until > datetime.utcnow()) else datetime.utcnow()
                lic.valid_until = base + timedelta(days=extra_days)
                if lic.status == LicenseStatus.EXPIRED.value:
                    lic.status = LicenseStatus.ACTIVE.value
        except (TypeError, ValueError):
            pass

    db.session.commit()
    return jsonify({
        "msg": "Lizenz aktualisiert.",
        "license": _serialize_admin_license(lic, tiers),
    }), 200


@admin_bp.route("/api/admin/licenses/<string:license_id>", methods=["DELETE"])
@jwt_required()
def sudo_delete_license(license_id):
    if not is_admin_or_salesman():
        return jsonify({"msg": "Zugriff verweigert (Nur AppAdmin oder Salesman)."}), 403

    lic = db.session.get(ClubLicense, license_id)
    if not lic:
        return jsonify({"msg": "Lizenz nicht gefunden."}), 404

    for club in lic.clubs.all():
        club.license_id = None

    db.session.delete(lic)
    db.session.commit()
    return jsonify({"msg": "Lizenz gelöscht."}), 200


@admin_bp.route("/api/admin/stats", methods=["GET"])
@jwt_required()
def sudo_platform_stats():
    if not is_admin_or_salesman():
        return jsonify({"msg": "Zugriff verweigert (Nur AppAdmin oder Salesman)."}), 403

    now = datetime.utcnow()
    cutoff_30d = now - timedelta(days=30)
    tiers = get_all_tiers()

    clubs = Club.query.all()
    clubs_by_tier = {k: 0 for k in tiers.keys()}
    stores_count = 0
    clubs_only_count = 0
    for c in clubs:
        t_key = c.tier
        clubs_by_tier[t_key] = clubs_by_tier.get(t_key, 0) + 1
        if is_club_only_venue(c):
            clubs_only_count += 1
        else:
            stores_count += 1

    licenses = ClubLicense.query.all()
    licenses_by_tier = {k: 0 for k in tiers.keys()}
    licenses_active = 0
    licenses_trial_active = 0
    for lic in licenses:
        licenses_by_tier[lic.tier] = licenses_by_tier.get(lic.tier, 0) + 1
        if lic.status == LicenseStatus.ACTIVE.value and not lic.is_expired:
            licenses_active += 1
            if lic.is_trial:
                licenses_trial_active += 1

    return jsonify({
        "users_total": User.query.count(),
        "admins_count": User.query.filter_by(is_app_admin=True).count(),
        "clubs_total": len(clubs),
        "stores_count": stores_count,
        "clubs_only_count": clubs_only_count,
        "tables_total": ClubTable.query.count(),
        "games_total": Game.query.count(),
        "games_open": Game.query.filter_by(status="Open").count(),
        "tournaments_total": Tournament.query.count(),
        "tournaments_active": Tournament.query.filter(Tournament.status.in_(["Registration", "In Progress"])).count(),
        "campaigns_total": Campaign.query.count(),
        "campaigns_active": Campaign.query.filter(Campaign.status.in_(["Registration", "In Progress"])).count(),
        "events_total": Event.query.count(),
        "announcements_total": Announcement.query.count(),
        "licenses_total": len(licenses),
        "licenses_active": licenses_active,
        "licenses_trial_active": licenses_trial_active,
        "recent_users_30d": User.query.filter(User.created_at >= cutoff_30d).count(),
        "recent_clubs_30d": Club.query.filter(Club.created_at >= cutoff_30d).count(),
        "recent_games_30d": Game.query.filter(Game.start_time >= cutoff_30d).count(),
        "recent_tournaments_30d": Tournament.query.filter(Tournament.start_date >= cutoff_30d).count(),
        "clubs_by_tier": [
            {"tier": k, "label": _tier_name(tiers, k), "count": clubs_by_tier.get(k, 0)}
            for k in tiers.keys()
        ],
        "licenses_by_tier": [
            {"tier": k, "label": _tier_name(tiers, k), "count": licenses_by_tier.get(k, 0)}
            for k in tiers.keys()
        ],
    }), 200


@admin_bp.route("/api/platform/features", methods=["GET"])
def get_public_platform_features():
    """Public lightweight feature-flag read used by the web app (e.g. onboarding hint tour toggle)."""
    return jsonify({
        "onboarding_tour_enabled": PlatformSetting.get_bool("onboarding_tour_enabled", default=True),
    }), 200


@admin_bp.route("/api/admin/settings", methods=["GET"])
@jwt_required()
def sudo_get_platform_settings():
    """Returns global Sudo-Admin platform toggles."""
    if not is_app_admin():
        return jsonify({"msg": "Sudo-Zugriff verweigert (Nur AppAdmin)."}), 403
    return jsonify({
        "onboarding_tour_enabled": PlatformSetting.get_bool("onboarding_tour_enabled", default=True),
    }), 200


@admin_bp.route("/api/admin/settings", methods=["PUT"])
@jwt_required()
def sudo_update_platform_settings():
    """Updates global Sudo-Admin platform toggles (e.g. onboarding hint tour on/off)."""
    if not is_app_admin():
        return jsonify({"msg": "Sudo-Zugriff verweigert (Nur AppAdmin)."}), 403

    data = request.get_json(silent=True) or {}
    if "onboarding_tour_enabled" in data:
        PlatformSetting.set_value(
            "onboarding_tour_enabled", bool(data["onboarding_tour_enabled"])
        )
    db.session.commit()

    return jsonify({
        "onboarding_tour_enabled": PlatformSetting.get_bool("onboarding_tour_enabled", default=True),
    }), 200