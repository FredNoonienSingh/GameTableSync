import os
import json
import hashlib
from datetime import timedelta
from flask import Flask, jsonify
from flask_cors import CORS
from werkzeug.middleware.proxy_fix import ProxyFix
from werkzeug.security import generate_password_hash
from flask_jwt_extended import JWTManager
from sqlalchemy import func
from flasgger import Swagger
from services.bsdata_sync import start_catalog_scheduler
from services.blog_publisher import seed_default_blog_schedule, start_blog_scheduler
from services.mailer import generate_safe_password, send_admin_credentials_email

from extensions import db, limiter
from models import User, FactionCategory, Faction
from endpoints import register_blueprints
from endpoints.auth import _ensure_user_profile_columns
from endpoints.utils import get_frontend_url, is_demo_instance, log

app = Flask(__name__)

app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1, x_prefix=1)

app.config["SQLALCHEMY_DATABASE_URI"] = os.environ.get("DATABASE_URL")
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {
    "pool_size": int(os.environ.get("DB_POOL_SIZE", "8")),
    "max_overflow": int(os.environ.get("DB_MAX_OVERFLOW", "8")),
    "pool_pre_ping": True,
    "pool_recycle": 300,
}

# Match Nginx client_max_body_size (default 25 MB) so oversized uploads fail fast
app.config["MAX_CONTENT_LENGTH"] = (
    int(os.environ.get("MAX_CONTENT_LENGTH_MB", "25")) * 1024 * 1024
)

# Rate limiting: enabled in prod (backed by Redis when REDIS_URL is set), off by default in dev
_is_dev_env = os.environ.get("FLASK_ENV") == "development"
_ratelimit_env = os.environ.get("RATELIMIT_ENABLED")
app.config["RATELIMIT_ENABLED"] = (
    (not _is_dev_env)
    if _ratelimit_env is None
    else _ratelimit_env.strip().lower() in ("1", "true", "yes", "on")
)

_raw_secret_key = os.environ.get("SECRET_KEY")
_raw_jwt_secret_key = os.environ.get("JWT_SECRET_KEY")
if is_demo_instance():
    # Domain-separate Demo signing keys so Demo JWTs/sessions can never be replayed on Prod
    app.config["SECRET_KEY"] = (
        hashlib.sha256(f"gts-demo-secret:{_raw_secret_key}".encode()).hexdigest()
        if _raw_secret_key
        else None
    )
    app.config["JWT_SECRET_KEY"] = (
        hashlib.sha256(f"gts-demo-jwt:{_raw_jwt_secret_key}".encode()).hexdigest()
        if _raw_jwt_secret_key
        else None
    )
else:
    app.config["SECRET_KEY"] = _raw_secret_key
    app.config["JWT_SECRET_KEY"] = _raw_jwt_secret_key
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(
    hours=int(os.environ.get("JWT_EXPIRES_HOURS", "24"))
)

cors_origins_env = os.environ.get("CORS_ORIGINS", "*")
cors_origins = (
    "*"
    if cors_origins_env.strip() == "*"
    else [o.strip() for o in cors_origins_env.split(",") if o.strip()]
)
CORS(app, resources={r"/api/*": {"origins": cors_origins}}, supports_credentials=True)

db.init_app(app)
limiter.init_app(app)
jwt = JWTManager(app)

register_blueprints(app)


@app.errorhandler(413)
def handle_request_entity_too_large(_err):
    max_mb = int(os.environ.get("MAX_CONTENT_LENGTH_MB", "25"))
    return jsonify({"msg": f"Datei ist zu groß (maximal {max_mb} MB erlaubt)."}), 413


@app.errorhandler(429)
def handle_rate_limit_exceeded(_err):
    return jsonify({"msg": "Zu viele Anfragen. Bitte warte einen Moment und versuche es erneut."}), 429

# ==========================================
# DEV-ONLY API DOCUMENTATION (SWAGGER)
# ==========================================
if os.environ.get("FLASK_ENV") == "development":
    swagger = Swagger(app, template={
        "info": {
            "title": "GameTableSync API",
            "description": "Internal API endpoints for GTS Dev Environment",
            "version": "1.0.0"
        }
    })
    log("📘 Swagger UI enabled at /apidocs")


def init_factions():
    json_path = os.path.join(os.path.dirname(__file__), "factions.json")
    if not os.path.exists(json_path):
        log("⚠️ factions.json nicht gefunden; überspringe Fraktions-Seeding.")
        return

    with open(json_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    existing_categories = {
        (c.name, c.system): c for c in FactionCategory.query.all()
    }
    existing_factions = {
        (f.name, f.category_id) for f in Faction.query.all()
    }

    for sys_data in data.get("systems", []):
        sys_code = sys_data["system"]

        for cat_data in sys_data.get("categories", []):
            cat_name = cat_data["name"]
            cat_key = (cat_name, sys_code)

            category = existing_categories.get(cat_key)
            if not category:
                category = FactionCategory(name=cat_name, system=sys_code)
                db.session.add(category)
                db.session.flush()
                existing_categories[cat_key] = category

            for fac_name in cat_data.get("factions", []):
                fac_key = (fac_name, category.id)
                if fac_key not in existing_factions:
                    faction = Faction(name=fac_name, category_id=category.id)
                    db.session.add(faction)
                    existing_factions.add(fac_key)

    db.session.commit()
    log("🎲 Fraktionen aus factions.json erfolgreich synchronisiert.")


def _ensure_club_columns():
    try:
        db.session.execute(
            db.text("ALTER TABLE clubs ADD COLUMN IF NOT EXISTS is_virtual BOOLEAN NOT NULL DEFAULT FALSE")
        )
        db.session.execute(
            db.text(
                "ALTER TABLE clubs ADD COLUMN IF NOT EXISTS opening_hours_on_request BOOLEAN NOT NULL DEFAULT FALSE"
            )
        )
        db.session.execute(
            db.text(
                "ALTER TABLE clubs ADD COLUMN IF NOT EXISTS allow_virtual_games BOOLEAN NOT NULL DEFAULT FALSE"
            )
        )
        db.session.execute(
            db.text("ALTER TABLE announcements ADD COLUMN IF NOT EXISTS link_url VARCHAR(512)")
        )
        db.session.execute(
            db.text("ALTER TABLE games ADD COLUMN IF NOT EXISTS elo_processed BOOLEAN NOT NULL DEFAULT FALSE")
        )
        db.session.execute(
            db.text("ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_secret_enc TEXT")
        )
        db.session.execute(
            db.text("ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_pending_secret_enc TEXT")
        )
        db.session.execute(
            db.text("ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_enabled BOOLEAN NOT NULL DEFAULT FALSE")
        )
        db.session.execute(
            db.text("ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_backup_codes JSONB NOT NULL DEFAULT '[]'::jsonb")
        )
        db.session.execute(
            db.text("ALTER TABLE bug_reports ADD COLUMN IF NOT EXISTS report_type VARCHAR(16) NOT NULL DEFAULT 'bug'")
        )
        db.session.execute(
            db.text(
                "ALTER TABLE club_licenses ADD COLUMN IF NOT EXISTS cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE"
            )
        )
        db.session.commit()
    except Exception as exc:
        db.session.rollback()
        log(f"⚠️ _ensure_club_columns skipped: {exc}")


def init_db_and_admin():
    with app.app_context():
        db.create_all()
        _ensure_user_profile_columns()
        _ensure_club_columns()
        init_factions()
        seed_default_blog_schedule()

        admin_username = os.environ.get("ADMIN_USERNAME")
        admin_email = os.environ.get("ADMIN_EMAIL")
        admin_password = (os.environ.get("ADMIN_PASSWORD") or "").strip()

        if not admin_email or not admin_username:
            log(
                "⚠️ ADMIN_USERNAME or ADMIN_EMAIL missing in .env; skipping admin seed."
            )
            return

        admin_email_clean = admin_email.strip().lower()

        existing_admin = User.query.filter(
            (func.lower(User.email) == admin_email_clean)
            | (User.display_name == admin_username)
        ).first()

        if not existing_admin:
            auto_generated = not bool(admin_password)
            effective_password = admin_password or generate_safe_password(20)
            new_admin = User(
                display_name=admin_username.strip(),
                email=admin_email_clean,
                discord_account=f"{admin_username.strip().lower()}_admin",
                password_hash=generate_password_hash(effective_password),
                is_app_admin=True,
            )
            db.session.add(new_admin)
            db.session.commit()
            if auto_generated:
                frontend_url = get_frontend_url()
                ok, err = send_admin_credentials_email(
                    to_email=admin_email_clean,
                    display_name=new_admin.display_name,
                    generated_password=effective_password,
                    login_url=f"{frontend_url}/de",
                )
                if ok:
                    log(f"✅ Default AppAdmin '{admin_username}' created with auto-generated password emailed to {admin_email_clean}.")
                else:
                    log(f"⚠️ Default AppAdmin '{admin_username}' created with auto-generated password, but email failed ({err}). Use password reset once SMTP is configured.")
            else:
                log(f"✅ Default AppAdmin '{admin_username}' ({admin_email_clean}) created with ID={new_admin.id}.")
        else:
            existing_admin.email = admin_email_clean
            existing_admin.is_app_admin = True
            if admin_password:
                existing_admin.password_hash = generate_password_hash(admin_password)
            db.session.commit()
            log(
                f"ℹ️ AppAdmin '{existing_admin.display_name}' ({existing_admin.email}) verified & synced (ID={existing_admin.id})."
            )

        seed_flag = os.environ.get("SEED_MOCK_DATA", "false").strip().lower() in ("1", "true", "yes", "on")
        is_demo_instance = os.environ.get("IS_DEMO_INSTANCE", "false").strip().lower() in ("1", "true", "yes", "on")
        if seed_flag and (is_demo_instance or _is_dev_env):
            try:
                from seed_mock import seed_mock_data

                summary = seed_mock_data()
                log(f"🌱 Dev/Demo mock data seeded: {summary}")
            except Exception as exc:
                log(f"⚠️ Dev/Demo mock seeding failed: {exc}")


@app.cli.command("init-db")
def init_db_command():
    init_db_and_admin()


@app.cli.command("seed-mock")
def seed_mock_command():
    """Populates realistic, idempotent mock data across all domain tables."""
    from seed_mock import seed_mock_data

    init_db_and_admin()
    with app.app_context():
        summary = seed_mock_data()
        log(f"✅ Mock data seeded: {summary}")


@app.cli.command("purge-mock-data")
def purge_mock_data_command():
    """Surgically removes seeded mock/demo records from a database while preserving real users & clubs."""
    from models import (
        Announcement,
        ArmyList,
        Campaign,
        Club,
        ClubLicense,
        Game,
        Tournament,
    )

    MOCK_CLUB_SLUGS = {
        "iron-bastion-tabletop",
        "citadel-forge-berlin",
        "rhinefall-wargames-cologne",
        "elbe-mana-lounge",
        "mainhattan-dice-decks",
        "neckar-tabletop-arena",
        "leipzig-spellforge",
        "franken-warhammer-hub",
        "black-forest-gaming-den",
        "dice-knights",
        "isar-tabletop-ev",
        "spree-und-wuerfel",
        "warp-rift-online",
        "spelltable-commander-guild",
    }
    MOCK_EMAIL_DOMAINS = (
        "@ironbastion.de",
        "@elbemanahub.de",
        "@elbemanaclub.de",
        "@mainhattandice.de",
        "@neckararena.de",
        "@leipzigspellforge.de",
        "@frankenhub.de",
        "@blackforestden.de",
        "@diceknights.de",
        "@isartabletop.de",
        "@spreewuerfel.de",
        "@gts.dev",
        "@gts-mock.de",
        "@gametablesync.mock",
    )
    MOCK_EXACT_EMAILS = {"demo@demo.de"}

    with app.app_context():
        deleted_games = Game.query.filter(Game.description.like("[MOCK]%")).delete(synchronize_session=False)
        deleted_ann = Announcement.query.filter(Announcement.title.like("[MOCK]%")).delete(synchronize_session=False)

        mock_clubs = Club.query.filter(Club.slug.in_(MOCK_CLUB_SLUGS)).all()
        deleted_clubs = len(mock_clubs)
        for c in mock_clubs:
            db.session.delete(c)
        db.session.flush()

        mock_licenses = ClubLicense.query.filter(
            ClubLicense.stripe_subscription_id.like("sub_mock_%")
        ).all()
        deleted_licenses = len(mock_licenses)
        for lic in mock_licenses:
            db.session.delete(lic)
        db.session.flush()

        deleted_mock_campaigns = Campaign.query.filter(
            Campaign.description.like("[MOCK]%")
        ).delete(synchronize_session=False)
        deleted_mock_tournaments = Tournament.query.filter(
            Tournament.name.like("[MOCK]%")
        ).delete(synchronize_session=False)

        mock_users = []
        for u in User.query.all():
            em = (u.email or "").strip().lower()
            if u.is_app_admin:
                continue
            if em in MOCK_EXACT_EMAILS or any(em.endswith(dom) for dom in MOCK_EMAIL_DOMAINS):
                mock_users.append(u)

        deleted_users = len(mock_users)
        for u in mock_users:
            ArmyList.query.filter_by(user_id=u.id).delete(synchronize_session=False)
            db.session.delete(u)

        db.session.commit()
        log(
            f"🧹 Mock data purged: clubs={deleted_clubs}, users={deleted_users}, "
            f"licenses={deleted_licenses}, games={deleted_games}, announcements={deleted_ann}, "
            f"campaigns={deleted_mock_campaigns}, tournaments={deleted_mock_tournaments}"
        )


def reset_user_2fa(email: str) -> bool:
    """Emergency CLI helper to reset 2FA for a user (e.g. lost phone on sole root admin)."""
    with app.app_context():
        user = User.query.filter(db.func.lower(User.email) == email.strip().lower()).first()
        if not user:
            log(f"⚠️ reset_user_2fa: No user found with email '{email}'.")
            return False
        user.totp_enabled = False
        user.totp_secret_enc = None
        user.totp_pending_secret_enc = None
        user.totp_backup_codes = []
        db.session.commit()
        log(f"🔓 2FA reset for '{user.display_name}' ({user.email}).")
        return True


if __name__ == "__main__":
    init_db_and_admin()
    start_catalog_scheduler(app)
    start_blog_scheduler(app)
    app.run(host="0.0.0.0", port=5000)