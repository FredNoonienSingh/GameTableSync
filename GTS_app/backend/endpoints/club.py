import os
import re
import uuid
import secrets
import stripe
from datetime import date, datetime, time, timedelta
from flask import Blueprint, Response, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from extensions import db, limiter
from models import (
    GameFormat,
    GameStatus,
    User,
    Club,
    ClubPicture,
    ClubMember,
    ClubEmployee,
    ClubEmployeeShift,
    ClubEmployeeTimeOffRequest,
    ClubTable,
    ClubTableSchedule,
    ClubTableReservation,
    ClubBan,
    Game,
    GamePlayer,
    Tournament,
    TournamentParticipant,
    Campaign,
    Event,
    League,
)
from models.club import ClubCategory, ReservationStatus, MembershipStatus
from services.leagues import process_expired_leagues, serialize_league
from models.licence import (
    ClubLicense,
    LicenseTier,
    LicenseStatus,
    LicenseType,
    load_club_tiers,
    get_all_tiers,
)
from .tournaments import serialize_tournament
from .campaigns import serialize_campaign
from storage import upload_stream_to_s3
from .auth import ALLOWED_IMAGE_MIMES
from services.discord import update_game_webhook
from services.geocoding import geocode_address, geocode_query
from urllib.parse import urlencode
from services.totp import generate_qr_svg_bytes, generate_qr_svg_data_uri
from services.posters import (
    generate_poster_html,
    generate_poster_svg_bytes,
    generate_poster_svg_data_uri,
)
from .utils import (
    log,
    get_frontend_url,
    is_club_owner,
    is_club_keymaster,
    can_manage_club_events,
    is_banned_from_club,
    get_banned_club_ids,
    get_optional_jwt_user_id,
    is_demo_instance,
)

clubs_bp = Blueprint("clubs", __name__)

VALID_CATEGORIES = {c.value for c in ClubCategory}


SUPPORTED_BILLING_LOCALES = ("de", "en", "fr", "pl")


def _sanitize_billing_locale(raw_locale: str | None) -> str:
    loc = (raw_locale or "de").strip().lower()
    return loc if loc in SUPPORTED_BILLING_LOCALES else "de"


def _is_stripe_mock_mode() -> bool:
    if is_demo_instance():
        return True
    return os.environ.get("STRIPE_MOCK_MODE", "true").strip().lower() in ("true", "1", "yes")


def _is_stripe_tax_enabled() -> bool:
    return os.environ.get("STRIPE_AUTOMATIC_TAX", "false").strip().lower() in ("true", "1", "yes")


def _init_stripe() -> str:
    api_key = (os.environ.get("STRIPE_SECRET_KEY") or "").strip()
    if not api_key:
        raise RuntimeError("STRIPE_SECRET_KEY is not configured in .env")
    stripe.api_key = api_key
    return api_key


def _is_valid_stripe_price_id(value: str | None) -> bool:
    if not value:
        return False
    cleaned = value.strip()
    return cleaned.startswith("price_") and not cleaned.startswith("price_replace_me")


def _resolve_stripe_price_id(
    tier_key: str,
    billing_cycle: str,
    *,
    extra_store: bool = False,
) -> str | None:
    """Resolve live Stripe Price ID for a tier + billing cycle.

    Checks `.env` overrides first (so Test & Live Stripe accounts never collide in Git),
    then falls back to `tiers.json`. Rejects placeholder `price_replace_me*` strings.
    """
    cycle = "yearly" if (billing_cycle or "").strip().lower() == "yearly" else "monthly"
    cycle_upper = cycle.upper()
    tier_upper = tier_key.upper()

    if extra_store:
        env_candidates = [
            f"STRIPE_PRICE_{tier_upper}_EXTRA_STORE_{cycle_upper}",
            f"STRIPE_PRICE_{tier_upper}_EXTRA_STORE",
        ]
    else:
        env_candidates = [
            f"STRIPE_PRICE_{tier_upper}_{cycle_upper}",
            f"STRIPE_PRICE_{tier_upper}",
        ]

    for env_key in env_candidates:
        val = (os.environ.get(env_key) or "").strip()
        if _is_valid_stripe_price_id(val):
            return val

    tier_cfg = get_all_tiers().get(tier_key) or {}
    if extra_store:
        json_candidates = [
            tier_cfg.get(f"stripe_additional_store_price_id_{cycle}"),
            tier_cfg.get("stripe_additional_store_price_id"),
        ]
    else:
        json_candidates = [
            tier_cfg.get(f"stripe_price_id_{cycle}"),
            tier_cfg.get("stripe_price_id"),
        ]

    for val in json_candidates:
        if _is_valid_stripe_price_id(val):
            return val.strip()

    return None


def _is_extra_store_price_id(price_id: str | None) -> bool:
    if not price_id:
        return False
    for cycle in ("monthly", "yearly"):
        resolved = _resolve_stripe_price_id(
            LicenseTier.FORTRESS_OF_TERRA.value, cycle, extra_store=True
        )
        if resolved and resolved == price_id:
            return True
    return False


def _resolve_tier_and_cycle_from_price_id(price_id: str | None) -> tuple[str | None, str | None]:
    if not price_id:
        return None, None
    for tier_key in get_all_tiers().keys():
        for cycle in ("monthly", "yearly"):
            resolved = _resolve_stripe_price_id(tier_key, cycle, extra_store=False)
            if resolved and resolved == price_id:
                return tier_key, cycle
    return None, None


def _resolve_tier_from_price_id(price_id: str) -> str | None:
    tier_key, _ = _resolve_tier_and_cycle_from_price_id(price_id)
    return tier_key


def _extract_subscription_period_end(sub_obj: dict | None) -> datetime | None:
    """Read current_period_end safely across classic & 2025-03-31+ Stripe API versions."""
    if not sub_obj:
        return None
    raw_end = sub_obj.get("current_period_end")
    if not raw_end:
        items = (sub_obj.get("items") or {}).get("data") or []
        if items and isinstance(items[0], dict):
            raw_end = items[0].get("current_period_end")
    if not raw_end:
        return None
    try:
        return datetime.utcfromtimestamp(int(raw_end))
    except (TypeError, ValueError):
        return None


def slugify(value: str) -> str:
    value = value.lower().strip()
    value = re.sub(r"[^a-z0-9\s-]", "", value)
    return re.sub(r"[\s-]+", "-", value).strip("-")


def _is_club_open_at(club: Club, check_start: datetime, check_end: datetime | None = None) -> bool:
    """Return True if a physical club with fixed hours is open across [check_start, check_end].

    Clubs with `opening_hours_on_request=True` or `is_virtual=True` are NOT open on fixed hours,
    so this returns False for live-open status checks (callers check `opening_hours_on_request`
    separately when deciding whether requests are allowed).
    """
    if getattr(club, "is_virtual", False) or getattr(club, "opening_hours_on_request", False):
        return False

    st = check_start.replace(tzinfo=None) if check_start.tzinfo is not None else check_start
    et = (
        (check_end.replace(tzinfo=None) if check_end.tzinfo is not None else check_end)
        if check_end is not None
        else st + timedelta(minutes=1)
    )
    store_hours = club.opening_hours
    if not isinstance(store_hours, dict) or not store_hours:
        return True

    weekday_str = str(st.weekday())
    day_cfg = store_hours.get(weekday_str)
    if not isinstance(day_cfg, dict) or not day_cfg.get("is_open", True):
        return False

    open_str = day_cfg.get("open")
    close_str = day_cfg.get("close")
    if open_str and close_str:
        try:
            target_date = st.date()
            s_open = datetime.combine(target_date, time.fromisoformat(open_str))
            s_close = datetime.combine(target_date, time.fromisoformat(close_str))
        except ValueError:
            return False
        if s_close <= s_open:
            s_close = s_close + timedelta(days=1)
        if st < s_open or et > s_close:
            return False
    return True


def _compute_club_table_live_status(
    club: Club, table: ClubTable, now: datetime, is_occupied: bool
) -> str:
    """Compute canonical live table status: 'occupied' | 'offline' | 'on_request' | 'free'.

    Tables at closed stores or explicitly blocked tables NEVER report 'free' (they report
    'offline'). Tables at on-request clubs NEVER report 'free' (they report 'on_request'
    unless occupied or explicitly blocked/inactive).
    """
    if is_occupied:
        return "occupied"
    if not table.is_open_during(now, now + timedelta(minutes=1)):
        return "offline"
    if bool(getattr(club, "opening_hours_on_request", False)):
        return "on_request"
    return "free"


def find_available_club_tables(
    club_id: str,
    category: str | None,
    start_time: datetime,
    end_time: datetime,
    exclude_game_id: str | None = None,
) -> list[ClubTable]:
    candidate_tables = ClubTable.query.filter_by(club_id=club_id, is_active=True).all()
    capable_tables = [
        t for t in candidate_tables
        if (not category or t.supports_category(category)) and t.is_open_during(start_time, end_time)
    ]
    if not capable_tables:
        return []

    overlap_query = Game.query.filter(
        Game.club_id == club_id,
        Game.status == GameStatus.MATCHED.value,
        Game.is_virtual.is_(False),
        Game.table_id.isnot(None),
        Game.start_time < end_time,
        Game.end_time > start_time,
    )
    if exclude_game_id:
        overlap_query = overlap_query.filter(Game.id != exclude_game_id)

    busy_table_ids = {g.table_id for g in overlap_query.all()}

    res_overlap_query = ClubTableReservation.query.filter(
        ClubTableReservation.club_id == club_id,
        ClubTableReservation.status == ReservationStatus.APPROVED.value,
        ClubTableReservation.start_time < end_time,
        ClubTableReservation.end_time > start_time,
    )
    busy_table_ids.update(r.table_id for r in res_overlap_query.all())

    return [t for t in capable_tables if t.id not in busy_table_ids]


def serialize_club(c: Club, include_internal: bool = False) -> dict:
    is_virtual = bool(getattr(c, "is_virtual", False))
    on_request = bool(getattr(c, "opening_hours_on_request", False))
    allow_virtual = bool(getattr(c, "allow_virtual_games", False))
    payload = {
        "id": c.id,
        "owner_id": c.owner_id,
        "name": c.name,
        "slug": c.slug,
        "description": c.description,
        "logo_url": c.logo_url or (c.theme_config or {}).get("logo_url"),
        "is_private": bool(c.is_private),
        "is_virtual": is_virtual,
        "opening_hours_on_request": on_request,
        "allow_virtual_games": allow_virtual,
        "accepts_virtual_games": bool(is_virtual or allow_virtual),
        "tier": c.tier,
        "tier_limits": c.tier_limits,
        "address": None if is_virtual else {
            "street": c.address_street,
            "city": c.address_city,
            "postal_code": c.address_postal_code,
            "country": c.address_country,
        },
        "contact": {
            "email": c.contact_email,
            "phone": c.contact_phone,
            "website_url": c.website_url,
            "online_store_url": c.online_store_url,
            "social_links": c.social_links or {},
        },
        "discord": {
            "guild_id": c.discord_guild_id,
            "invite_url": c.discord_invite_url,
            "bot_access_level": c.tier_limits.get("discord_bot_access_level", "basic"),
        },
        "theme_config": c.theme_config or {},
        "latitude": None if is_virtual else c.latitude,
        "longitude": None if is_virtual else c.longitude,
        "game_systems": list(c.game_systems or []),
        "categories": [cat for cat in (c.categories or []) if cat in VALID_CATEGORIES],
        "opening_hours": (
            c.opening_hours
            if include_internal and not is_virtual
            else (None if (is_virtual or on_request) else c.opening_hours)
        ),
        "tables": [] if is_virtual else [
            {
                "id": t.id,
                "name": t.name,
                "supports_wargaming": t.supports_wargaming,
                "supports_tcg": t.supports_tcg,
                "supports_rpg": t.supports_rpg,
                "dimensions": t.dimensions,
                "max_players": t.max_players,
                "is_active": t.is_active,
                "schedules": [
                    {
                        "id": s.id,
                        "day_of_week": s.day_of_week,
                        "specific_date": s.specific_date.isoformat() if s.specific_date else None,
                        "open_time": s.open_time.strftime("%H:%M") if s.open_time else None,
                        "close_time": s.close_time.strftime("%H:%M") if s.close_time else None,
                        "is_blocked": s.is_blocked,
                        "note": s.note,
                    }
                    for s in t.schedules.all()
                ] if include_internal else [],
            }
            for t in c.tables
        ],
    }
    if include_internal:
        payload["license_id"] = c.license_id
        payload["discord"]["config"] = c.discord_config or {}
        payload["employees"] = [
            {
                "id": e.id,
                "user_id": e.user_id,
                "display_name": e.user.display_name if e.user else "Unbekannt",
                "email": e.user.email if e.user else None,
                "role_title": e.role_title,
                "weekly_hours": float(e.weekly_hours or 20.0),
                "is_keymaster": e.is_keymaster,
                "can_manage_tournaments": e.can_manage_tournaments,
                "can_manage_events": e.can_manage_events,
            }
            for e in c.employees
        ]
    return payload


# ==========================================
# 1. STRIPE / MOCK BILLING, PORTAL & WEBHOOKS
# ==========================================

def _tier_rank(tier_key: str, tiers: dict) -> int:
    cfg = tiers.get(tier_key) or {}
    return int(cfg.get("rank", 1))


def _compute_license_price(tier_cfg: dict, billing_cycle: str, extra_stores: int = 0) -> float:
    base = (
        float(tier_cfg.get("yearly_monthly_price_eur", tier_cfg.get("monthly_price_eur", 0)))
        if billing_cycle == "yearly"
        else float(tier_cfg.get("monthly_price_eur", 0))
    )
    addon_per_store = float(tier_cfg.get("additional_store_monthly_eur") or 0)
    return round(base + max(0, extra_stores) * addon_per_store, 2)


def _resolve_license_type(tier_key: str) -> str:
    if tier_key == LicenseTier.OUTPOST.value:
        return LicenseType.NON_PROFIT.value
    if tier_key == LicenseTier.FORTRESS_OF_TERRA.value:
        return LicenseType.MULTI_STORE_HOST.value
    return LicenseType.SINGLE_COMMERCIAL.value


def _serialize_license(lic: ClubLicense, tiers: dict) -> dict:
    tier_cfg = tiers.get(lic.tier) or {}
    assigned_clubs = lic.clubs.order_by(Club.created_at.asc()).all()
    primary_club = assigned_clubs[0] if assigned_clubs else None

    return {
        **lic.to_dict(),
        "tier_rank": _tier_rank(lic.tier, tiers),
        "tier_details": tier_cfg,
        "price_eur": lic.price_eur
        if lic.price_eur is not None
        else _compute_license_price(tier_cfg, lic.billing_cycle, lic.extra_stores),
        "is_mock": lic.is_mock,
        "stripe_subscription_id": lic.stripe_subscription_id,
        "club_id": primary_club.id if primary_club else None,
        "club_name": primary_club.name if primary_club else None,
        "clubs": [{"id": c.id, "name": c.name, "slug": c.slug} for c in assigned_clubs],
    }


@clubs_bp.route("/api/billing/pricing", methods=["GET"])
def get_pricing_catalog():
    return jsonify(load_club_tiers()), 200


@clubs_bp.route("/api/billing/tiers", methods=["GET"])
def get_available_tiers():
    return jsonify(get_all_tiers()), 200


@clubs_bp.route("/api/billing/licenses", methods=["GET"])
@jwt_required()
def get_my_licenses():
    user_id = get_jwt_identity()
    licenses = (
        ClubLicense.query.filter_by(owner_id=user_id)
        .order_by(ClubLicense.created_at.asc())
        .all()
    )
    tiers = get_all_tiers()
    return jsonify([_serialize_license(lic, tiers) for lic in licenses]), 200


@clubs_bp.route("/api/billing/checkout", methods=["POST"])
@jwt_required()
def create_checkout_session():
    """
    Provisions or upgrades a ClubLicense:
    - Tiers 1..3: Single Club/Store license (included_stores=1).
    - Tier 4 (Fortress of Terra): Multi-Store Host license (included_stores=3 + extra_stores * 25 EUR/mo).
    """
    user_id = get_jwt_identity()
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"msg": "Benutzer nicht gefunden."}), 404

    data = request.get_json() or {}
    mode = (data.get("mode") or "single").strip().lower()
    tier = data.get("tier") or (
        LicenseTier.FORTRESS_OF_TERRA.value if mode in ("multi_host", "combined") else LicenseTier.OUTPOST.value
    )
    billing_cycle = (data.get("billing_cycle") or data.get("cycle") or "yearly").strip().lower()
    if billing_cycle not in ("monthly", "yearly"):
        billing_cycle = "yearly"

    extra_stores = max(0, int(data.get("extra_stores", 0) or 0)) if tier == LicenseTier.FORTRESS_OF_TERRA.value else 0
    club_id = data.get("club_id")

    pricing_doc = load_club_tiers()
    tiers = pricing_doc["tiers"]

    if tier not in tiers:
        return jsonify({"msg": "Ungültiges Lizenz-Tier ausgewählt."}), 400

    tier_cfg = tiers[tier]
    included_stores = int(tier_cfg.get("included_stores", 3 if tier == LicenseTier.FORTRESS_OF_TERRA.value else 1))
    discount_pct = int(pricing_doc.get("yearly_discount_percent", 15)) if billing_cycle == "yearly" else 0
    price_eur = _compute_license_price(tier_cfg, billing_cycle, extra_stores)

    if club_id:
        club = db.session.get(Club, str(club_id))
        if not club or club.owner_id != user_id:
            return jsonify({"msg": "Club nicht gefunden oder keine Berechtigung."}), 403
        if club.license:
            current_rank = _tier_rank(club.license.tier, tiers)
            target_rank = _tier_rank(tier, tiers)
            if target_rank <= current_rank:
                return jsonify({
                    "msg": "Downgrades sind nicht möglich. Du kannst deine Lizenz nur auf ein höheres Tier upgraden."
                }), 400

    # --- A) MOCK MODE ---
    if _is_stripe_mock_mode():
        if club_id:
            club = db.session.get(Club, str(club_id))
            if club.license:
                lic = club.license
                lic.tier = tier
                lic.status = LicenseStatus.ACTIVE.value
                lic.license_type = _resolve_license_type(tier)
                lic.included_stores = included_stores
                lic.extra_stores = extra_stores
                lic.billing_cycle = billing_cycle
                lic.discount_percent = discount_pct
                lic.price_eur = price_eur
                lic.valid_until = datetime.utcnow() + timedelta(days=365 if billing_cycle == "yearly" else 31)
                db.session.commit()
                return jsonify({
                    "msg": f"Club '{club.name}' erfolgreich auf {tier_cfg['name']} hochgestuft!",
                    "license": _serialize_license(lic, tiers),
                    "license_id": lic.id,
                    "tier": tier,
                    "mock": True,
                }), 200

        new_license = ClubLicense(
            owner_id=user.id,
            tier=tier,
            status=LicenseStatus.ACTIVE.value,
            license_type=_resolve_license_type(tier),
            included_stores=included_stores,
            extra_stores=extra_stores,
            billing_cycle=billing_cycle,
            discount_percent=discount_pct,
            price_eur=price_eur,
            is_mock=True,
            stripe_subscription_id=f"sub_mock_{uuid.uuid4().hex[:12]}",
            issued_at=datetime.utcnow(),
            valid_until=datetime.utcnow() + timedelta(days=365 if billing_cycle == "yearly" else 31),
        )
        db.session.add(new_license)
        db.session.flush()

        if club_id:
            club = db.session.get(Club, str(club_id))
            club.license_id = new_license.id

        db.session.commit()
        return jsonify({
            "msg": f"Lizenz für {tier_cfg['name']} erfolgreich aktiviert!",
            "license": _serialize_license(new_license, tiers),
            "license_id": new_license.id,
            "tier": tier,
            "mock": True,
        }), 201

    # --- B) LIVE STRIPE CHECKOUT ---
    frontend_url = (get_frontend_url() or "https://app.gametablesync.com").rstrip("/")
    locale = _sanitize_billing_locale(data.get("locale"))

    default_success_url = (
        f"{frontend_url}/{locale}/club/licenses?checkout=success&session_id={{CHECKOUT_SESSION_ID}}"
    )
    cancel_qs = f"tier={tier}&cycle={billing_cycle}&canceled=1"
    if tier == LicenseTier.FORTRESS_OF_TERRA.value:
        cancel_qs += f"&mode=multi_host&extra_stores={extra_stores}"
    default_cancel_url = f"{frontend_url}/{locale}/license-checkout?{cancel_qs}"

    success_url = data.get("success_url") or default_success_url
    cancel_url = data.get("cancel_url") or default_cancel_url

    base_price_id = _resolve_stripe_price_id(tier, billing_cycle, extra_store=False)
    if not base_price_id:
        return jsonify({
            "msg": (
                f"Stripe Price-ID für {tier_cfg.get('name', tier)} ({billing_cycle}) ist nicht konfiguriert. "
                "Bitte STRIPE_PRICE_* in .env hinterlegen."
            )
        }), 503

    line_items = [{"price": base_price_id, "quantity": 1}]
    if tier == LicenseTier.FORTRESS_OF_TERRA.value and extra_stores > 0:
        addon_price_id = _resolve_stripe_price_id(tier, billing_cycle, extra_store=True)
        if not addon_price_id:
            return jsonify({
                "msg": (
                    f"Stripe Price-ID für Zusatz-Store-Slots ({billing_cycle}) ist nicht konfiguriert. "
                    "Bitte STRIPE_PRICE_TIER_4_EXTRA_STORE_* in .env hinterlegen."
                )
            }), 503
        line_items.append({"price": addon_price_id, "quantity": extra_stores})

    try:
        _init_stripe()
    except RuntimeError as exc:
        return jsonify({"msg": str(exc)}), 503

    checkout_metadata = {
        "gts_user_id": str(user.id),
        "tier": tier,
        "club_id": str(club_id) if club_id else "",
        "billing_cycle": billing_cycle,
        "extra_stores": str(extra_stores),
    }

    session_kwargs: dict = {
        "mode": "subscription",
        "line_items": line_items,
        "success_url": success_url,
        "cancel_url": cancel_url,
        "billing_address_collection": "required",
        "tax_id_collection": {"enabled": True},
        "allow_promotion_codes": True,
        "metadata": checkout_metadata,
        "subscription_data": {
            "metadata": checkout_metadata,
        },
    }
    if user.stripe_customer_id:
        session_kwargs["customer"] = user.stripe_customer_id
        session_kwargs["customer_update"] = {"address": "auto", "name": "auto"}
    else:
        session_kwargs["customer_email"] = user.email

    if _is_stripe_tax_enabled():
        session_kwargs["automatic_tax"] = {"enabled": True}

    try:
        session = stripe.checkout.Session.create(**session_kwargs)
    except Exception as exc:
        log(f"DEBUG [Stripe Checkout]: Error creating session - {exc}")
        return jsonify({"msg": f"Stripe Checkout konnte nicht gestartet werden: {exc}"}), 502

    return jsonify({"checkout_url": session.url, "session_id": session.id, "mock": False}), 200


@clubs_bp.route("/api/billing/licenses/<string:license_id>/upgrade", methods=["PUT"])
@jwt_required()
def upgrade_club_license(license_id):
    user_id = get_jwt_identity()
    lic = db.session.get(ClubLicense, license_id)
    if not lic or lic.owner_id != user_id:
        return jsonify({"msg": "Lizenz nicht gefunden."}), 404

    data = request.get_json() or {}
    target_tier = data.get("tier")
    tiers = get_all_tiers()

    if target_tier not in tiers:
        return jsonify({"msg": "Ungültiges Ziel-Tier."}), 400

    target_cfg = tiers[target_tier]
    current_rank = _tier_rank(lic.tier, tiers)
    target_rank = _tier_rank(target_tier, tiers)

    if target_rank <= current_rank:
        return jsonify({
            "msg": f"Ein Downgrade oder Wechsel auf dasselbe Tier ({target_cfg.get('name')}) ist nicht erlaubt. Nur Upgrades sind möglich."
        }), 400

    new_extra_stores = (
        max(0, int(data["extra_stores"] or 0))
        if target_tier == LicenseTier.FORTRESS_OF_TERRA.value and "extra_stores" in data
        else (lic.extra_stores or 0)
    )

    if not _is_stripe_mock_mode():
        if lic.is_trial or lic.is_mock or not lic.stripe_subscription_id:
            return jsonify({
                "msg": "Für ein Upgrade einer Trial- oder manuellen Lizenz bitte eine neue Lizenz über den Stripe-Checkout abschließen."
            }), 400

        target_price_id = _resolve_stripe_price_id(target_tier, lic.billing_cycle, extra_store=False)
        if not target_price_id:
            return jsonify({
                "msg": f"Stripe Price-ID für {target_cfg.get('name', target_tier)} ({lic.billing_cycle}) fehlt in .env."
            }), 503

        try:
            _init_stripe()
            sub = stripe.Subscription.retrieve(lic.stripe_subscription_id)
            sub_items = (sub.get("items") or {}).get("data") or []
            base_item = next(
                (it for it in sub_items if not _is_extra_store_price_id((it.get("price") or {}).get("id"))),
                sub_items[0] if sub_items else None,
            )
            if not base_item:
                return jsonify({"msg": "Stripe-Abo-Position konnte nicht ermittelt werden."}), 400

            modify_items = [{"id": base_item["id"], "price": target_price_id, "quantity": 1}]
            if target_tier == LicenseTier.FORTRESS_OF_TERRA.value and new_extra_stores > 0:
                addon_price_id = _resolve_stripe_price_id(
                    target_tier, lic.billing_cycle, extra_store=True
                )
                if not addon_price_id:
                    return jsonify({
                        "msg": f"Stripe Price-ID für Zusatz-Store-Slots ({lic.billing_cycle}) fehlt in .env."
                    }), 503
                existing_addon = next(
                    (it for it in sub_items if _is_extra_store_price_id((it.get("price") or {}).get("id"))),
                    None,
                )
                if existing_addon:
                    modify_items.append({"id": existing_addon["id"], "quantity": new_extra_stores})
                else:
                    modify_items.append({"price": addon_price_id, "quantity": new_extra_stores})

            updated_sub = stripe.Subscription.modify(
                lic.stripe_subscription_id,
                items=modify_items,
                proration_behavior="create_prorations",
                metadata={
                    "gts_user_id": str(user_id),
                    "tier": target_tier,
                    "billing_cycle": lic.billing_cycle,
                    "extra_stores": str(new_extra_stores),
                },
            )
            period_end = _extract_subscription_period_end(updated_sub)
            if period_end:
                lic.valid_until = period_end
        except Exception as exc:
            log(f"DEBUG [Stripe Upgrade]: Error modifying subscription {lic.stripe_subscription_id} - {exc}")
            return jsonify({"msg": f"Stripe-Upgrade fehlgeschlagen: {exc}"}), 502

    lic.tier = target_tier
    lic.license_type = _resolve_license_type(target_tier)
    lic.included_stores = int(target_cfg.get("included_stores", 3 if target_tier == LicenseTier.FORTRESS_OF_TERRA.value else 1))
    if target_tier == LicenseTier.FORTRESS_OF_TERRA.value:
        lic.extra_stores = new_extra_stores
    lic.price_eur = _compute_license_price(target_cfg, lic.billing_cycle, lic.extra_stores)

    db.session.commit()
    return jsonify({
        "msg": f"Lizenz erfolgreich auf {target_cfg.get('name')} hochgestuft!",
        "license": _serialize_license(lic, tiers),
    }), 200


@clubs_bp.route("/api/billing/licenses/add-slot", methods=["POST"])
@jwt_required()
def add_extra_store_slot():
    """
    Adds +1 (or N) extra Store slots (+25 EUR/mo per store) to an active Fortress of Terra (tier_4) license.
    """
    user_id = get_jwt_identity()
    data = request.get_json() or {}
    license_id = data.get("license_id")
    count = max(1, int(data.get("count", 1) or 1))

    if license_id:
        lic = db.session.get(ClubLicense, str(license_id))
    else:
        lic = ClubLicense.query.filter_by(
            owner_id=user_id,
            tier=LicenseTier.FORTRESS_OF_TERRA.value,
            status=LicenseStatus.ACTIVE.value,
        ).first()

    if not lic or lic.owner_id != user_id or lic.tier != LicenseTier.FORTRESS_OF_TERRA.value:
        return jsonify({
            "msg": "Zusätzliche Store-Slots (+25 € / Monat) erfordern eine aktive Fortress of Terra Host-Lizenz."
        }), 400

    tiers = get_all_tiers()
    tier_cfg = tiers[LicenseTier.FORTRESS_OF_TERRA.value]
    new_extra_stores = (lic.extra_stores or 0) + count

    if not _is_stripe_mock_mode():
        if lic.is_trial or lic.is_mock or not lic.stripe_subscription_id:
            return jsonify({
                "msg": "Zusatz-Store-Slots erfordern ein aktives Stripe-Abonnement."
            }), 400

        addon_price_id = _resolve_stripe_price_id(
            LicenseTier.FORTRESS_OF_TERRA.value, lic.billing_cycle, extra_store=True
        )
        if not addon_price_id:
            return jsonify({
                "msg": f"Stripe Price-ID für Zusatz-Store-Slots ({lic.billing_cycle}) fehlt in .env."
            }), 503

        try:
            _init_stripe()
            sub = stripe.Subscription.retrieve(lic.stripe_subscription_id)
            sub_items = (sub.get("items") or {}).get("data") or []
            existing_addon = next(
                (it for it in sub_items if _is_extra_store_price_id((it.get("price") or {}).get("id"))),
                None,
            )
            if existing_addon:
                modify_items = [{"id": existing_addon["id"], "quantity": new_extra_stores}]
            else:
                modify_items = [{"price": addon_price_id, "quantity": new_extra_stores}]

            stripe.Subscription.modify(
                lic.stripe_subscription_id,
                items=modify_items,
                proration_behavior="create_prorations",
                metadata={
                    "gts_user_id": str(user_id),
                    "tier": lic.tier,
                    "billing_cycle": lic.billing_cycle,
                    "extra_stores": str(new_extra_stores),
                },
            )
        except Exception as exc:
            log(f"DEBUG [Stripe Add Slot]: Error modifying subscription {lic.stripe_subscription_id} - {exc}")
            return jsonify({"msg": f"Stripe-Abrechnung für Zusatz-Slot fehlgeschlagen: {exc}"}), 502

    lic.extra_stores = new_extra_stores
    lic.price_eur = _compute_license_price(tier_cfg, lic.billing_cycle, lic.extra_stores)
    db.session.commit()

    return jsonify({
        "msg": f"+{count} zusätzlicher Store-Slot erfolgreich freigeschaltet ({lic.max_allowed_stores} Stores gesamt)!",
        "license": _serialize_license(lic, tiers),
    }), 200


@clubs_bp.route("/api/billing/licenses/<string:license_id>/auto-renew", methods=["PUT"])
@jwt_required()
def toggle_license_auto_renew(license_id):
    """Enable or pause automatic renewal (`cancel_at_period_end`) for a subscription license."""
    user_id = get_jwt_identity()
    lic = db.session.get(ClubLicense, license_id)
    if not lic or lic.owner_id != user_id:
        return jsonify({"msg": "Lizenz nicht gefunden."}), 404

    if lic.is_trial or not lic.stripe_subscription_id:
        return jsonify({
            "msg": "Automatische Verlängerung gilt nur für reguläre Stripe-Abonnements."
        }), 400

    if lic.status != LicenseStatus.ACTIVE.value:
        return jsonify({
            "msg": "Nur aktive Abonnements können geändert werden."
        }), 400

    data = request.get_json(silent=True) or {}
    if "auto_renew" not in data:
        return jsonify({"msg": "Parameter 'auto_renew' (true/false) fehlt."}), 400

    enable_auto_renew = bool(data["auto_renew"])
    cancel_at_end = not enable_auto_renew

    if not _is_stripe_mock_mode():
        try:
            _init_stripe()
            updated_sub = stripe.Subscription.modify(
                lic.stripe_subscription_id,
                cancel_at_period_end=cancel_at_end,
            )
            lic.cancel_at_period_end = bool(updated_sub.get("cancel_at_period_end", cancel_at_end))
            period_end = _extract_subscription_period_end(updated_sub)
            if period_end:
                lic.valid_until = period_end
        except Exception as exc:
            log(f"DEBUG [Stripe Auto-Renew]: Error modifying subscription {lic.stripe_subscription_id} - {exc}")
            return jsonify({"msg": f"Stripe-Aktualisierung fehlgeschlagen: {exc}"}), 502
    else:
        lic.cancel_at_period_end = cancel_at_end

    db.session.commit()
    tiers = get_all_tiers()
    return jsonify({
        "msg": (
            "Automatische Verlängerung wieder aktiviert."
            if not lic.cancel_at_period_end
            else "Automatische Verlängerung pausiert — deine Lizenz bleibt bis zum Periodenende aktiv."
        ),
        "license": _serialize_license(lic, tiers),
    }), 200


@clubs_bp.route("/api/billing/portal", methods=["POST"])
@jwt_required()
def create_customer_portal_session():
    user_id = get_jwt_identity()
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"msg": "Benutzer nicht gefunden."}), 404

    frontend_url = (get_frontend_url() or "https://app.gametablesync.com").rstrip("/")
    data = request.get_json(silent=True) or {}
    locale = _sanitize_billing_locale(data.get("locale"))
    return_url = data.get("return_url") or f"{frontend_url}/{locale}/club/licenses"

    if _is_stripe_mock_mode():
        return jsonify({
            "msg": "[MOCK STRIPE] Im Mock-Modus gibt es kein externes Stripe-Portal.",
            "portal_url": return_url,
            "mock": True,
        }), 200

    if not user.stripe_customer_id:
        return jsonify({"msg": "Kein aktives Stripe-Kundenkonto für diesen Account gefunden."}), 400

    try:
        _init_stripe()
        portal_session = stripe.billing_portal.Session.create(
            customer=user.stripe_customer_id,
            return_url=return_url,
        )
        return jsonify({"portal_url": portal_session.url, "mock": False}), 200
    except Exception as e:
        log(f"DEBUG [Stripe Portal]: Error creating portal session - {e}")
        return jsonify({"msg": f"Fehler beim Öffnen des Stripe-Portals: {str(e)}"}), 500


@clubs_bp.route("/api/billing/webhook", methods=["POST"])
def stripe_webhook():
    payload = request.get_data(as_text=False)
    sig_header = request.headers.get("Stripe-Signature")
    webhook_secret = (os.environ.get("STRIPE_WEBHOOK_SECRET") or "").strip()

    if not webhook_secret:
        log("⚠️ [Stripe Webhook]: STRIPE_WEBHOOK_SECRET missing in .env")
        return jsonify({"msg": "Webhook secret not configured"}), 500

    try:
        _init_stripe()
    except RuntimeError as exc:
        log(f"⚠️ [Stripe Webhook]: {exc}")
        return jsonify({"msg": str(exc)}), 500

    try:
        event = stripe.Webhook.construct_event(payload, sig_header, webhook_secret)
    except ValueError:
        return jsonify({"msg": "Invalid payload"}), 400
    except stripe.error.SignatureVerificationError:
        return jsonify({"msg": "Invalid signature"}), 400

    event_type = event["type"]
    data_object = event["data"]["object"]
    tiers = get_all_tiers()

    try:
        if event_type == "checkout.session.completed":
            metadata = data_object.get("metadata") or {}
            gts_user_id = metadata.get("gts_user_id")
            tier = metadata.get("tier", LicenseTier.OUTPOST.value)
            club_id = metadata.get("club_id") or None
            billing_cycle = metadata.get("billing_cycle", "yearly")
            extra_stores = int(metadata.get("extra_stores", 0) or 0)
            subscription_id = data_object.get("subscription")
            session_id = data_object.get("id")
            customer_id = data_object.get("customer")

            if gts_user_id:
                user = db.session.get(User, gts_user_id)
                if user and customer_id and not user.stripe_customer_id:
                    user.stripe_customer_id = customer_id

                valid_until = datetime.utcnow() + timedelta(days=365 if billing_cycle == "yearly" else 32)
                cancel_at_period_end = False
                if subscription_id:
                    sub = stripe.Subscription.retrieve(subscription_id)
                    extracted_end = _extract_subscription_period_end(sub)
                    if extracted_end:
                        valid_until = extracted_end
                    if sub:
                        cancel_at_period_end = bool(sub.get("cancel_at_period_end", False))

                tier_cfg = tiers.get(tier) or {}
                included_stores = int(tier_cfg.get("included_stores", 3 if tier == LicenseTier.FORTRESS_OF_TERRA.value else 1))
                price_eur = _compute_license_price(tier_cfg, billing_cycle, extra_stores)

                existing_lic = (
                    ClubLicense.query.filter_by(stripe_subscription_id=subscription_id).first()
                    if subscription_id else None
                )
                if club_id:
                    club = db.session.get(Club, club_id)
                    if club and club.license:
                        existing_lic = club.license

                if existing_lic:
                    existing_lic.tier = tier
                    existing_lic.status = LicenseStatus.ACTIVE.value
                    existing_lic.license_type = _resolve_license_type(tier)
                    existing_lic.included_stores = included_stores
                    existing_lic.extra_stores = extra_stores
                    existing_lic.billing_cycle = billing_cycle
                    existing_lic.price_eur = price_eur
                    existing_lic.is_mock = False
                    existing_lic.is_trial = False
                    existing_lic.cancel_at_period_end = cancel_at_period_end
                    existing_lic.stripe_subscription_id = subscription_id
                    existing_lic.stripe_checkout_session_id = session_id
                    existing_lic.valid_until = valid_until
                else:
                    new_lic = ClubLicense(
                        owner_id=gts_user_id,
                        tier=tier,
                        status=LicenseStatus.ACTIVE.value,
                        license_type=_resolve_license_type(tier),
                        included_stores=included_stores,
                        extra_stores=extra_stores,
                        billing_cycle=billing_cycle,
                        price_eur=price_eur,
                        is_mock=False,
                        is_trial=False,
                        cancel_at_period_end=cancel_at_period_end,
                        stripe_subscription_id=subscription_id,
                        stripe_checkout_session_id=session_id,
                        issued_at=datetime.utcnow(),
                        valid_until=valid_until,
                    )
                    db.session.add(new_lic)
                    db.session.flush()

                    if club_id:
                        club = db.session.get(Club, club_id)
                        if club and club.owner_id == gts_user_id:
                            club.license_id = new_lic.id

                db.session.commit()

        elif event_type in ("customer.subscription.updated", "customer.subscription.created"):
            subscription_id = data_object.get("id")
            sub_status = data_object.get("status")
            period_end = _extract_subscription_period_end(data_object)

            lic = ClubLicense.query.filter_by(stripe_subscription_id=subscription_id).first()
            if lic:
                items = (data_object.get("items") or {}).get("data") or []
                for item in items:
                    item_price_id = (item.get("price") or {}).get("id")
                    if _is_extra_store_price_id(item_price_id):
                        lic.extra_stores = max(0, int(item.get("quantity") or 0))
                    else:
                        resolved_tier, resolved_cycle = _resolve_tier_and_cycle_from_price_id(
                            item_price_id
                        )
                        if resolved_tier:
                            lic.tier = resolved_tier
                            lic.license_type = _resolve_license_type(resolved_tier)
                            tier_cfg = tiers.get(resolved_tier) or {}
                            lic.included_stores = int(
                                tier_cfg.get(
                                    "included_stores",
                                    3 if resolved_tier == LicenseTier.FORTRESS_OF_TERRA.value else 1,
                                )
                            )
                        if resolved_cycle:
                            lic.billing_cycle = resolved_cycle

                tier_cfg = tiers.get(lic.tier) or {}
                lic.price_eur = _compute_license_price(tier_cfg, lic.billing_cycle, lic.extra_stores)
                lic.cancel_at_period_end = bool(data_object.get("cancel_at_period_end", False))

                if sub_status in ("active", "trialing"):
                    lic.status = LicenseStatus.ACTIVE.value
                elif sub_status in ("past_due", "unpaid"):
                    lic.status = LicenseStatus.PAST_DUE.value
                elif sub_status == "canceled":
                    lic.status = LicenseStatus.CANCELED.value

                if period_end:
                    lic.valid_until = period_end

                db.session.commit()

        elif event_type == "customer.subscription.deleted":
            subscription_id = data_object.get("id")
            lic = ClubLicense.query.filter_by(stripe_subscription_id=subscription_id).first()
            if lic:
                lic.status = LicenseStatus.CANCELED.value
                lic.cancel_at_period_end = False
                db.session.commit()

        elif event_type == "invoice.paid":
            subscription_id = data_object.get("subscription") or (
                (data_object.get("parent") or {}).get("subscription_details") or {}
            ).get("subscription")
            if subscription_id:
                lic = ClubLicense.query.filter_by(stripe_subscription_id=subscription_id).first()
                if lic:
                    lic.status = LicenseStatus.ACTIVE.value
                    period_end = None
                    lines = (data_object.get("lines") or {}).get("data") or []
                    for ln in lines:
                        ln_end = ((ln.get("period") or {}).get("end"))
                        if ln_end:
                            candidate = datetime.utcfromtimestamp(int(ln_end))
                            if period_end is None or candidate > period_end:
                                period_end = candidate
                    if not period_end:
                        sub = stripe.Subscription.retrieve(subscription_id)
                        period_end = _extract_subscription_period_end(sub)
                    if period_end:
                        lic.valid_until = period_end
                    db.session.commit()

        elif event_type == "invoice.payment_failed":
            subscription_id = data_object.get("subscription") or (
                (data_object.get("parent") or {}).get("subscription_details") or {}
            ).get("subscription")
            if subscription_id:
                lic = ClubLicense.query.filter_by(stripe_subscription_id=subscription_id).first()
                if lic:
                    lic.status = LicenseStatus.PAST_DUE.value
                    db.session.commit()

    except Exception as e:
        db.session.rollback()
        log(f"CRITICAL [Stripe Webhook]: Error handling {event_type} - {e}")
        return jsonify({"msg": "Webhook handler error"}), 500

    return jsonify({"received": True}), 200


# ==========================================
# 2. CLUB CRUD, THEMING & METADATA
# ==========================================

GEOCODE_RETRY_AFTER = timedelta(days=7)
GEOCODE_MAX_PER_REQUEST = 2


def _refresh_club_coordinates(club: Club, force: bool = False) -> bool:
    if getattr(club, "is_virtual", False):
        club.latitude = None
        club.longitude = None
        return False
    if not (club.address_city or club.address_postal_code):
        return False
    if not force and club.geocoded_at and datetime.utcnow() - club.geocoded_at < GEOCODE_RETRY_AFTER:
        return False
    coords = geocode_address(
        club.address_street, club.address_postal_code, club.address_city, club.address_country
    )
    club.geocoded_at = datetime.utcnow()
    if coords:
        club.latitude, club.longitude = coords
        return True
    return False


def _clean_categories(raw) -> list[str]:
    if not isinstance(raw, list):
        return []
    wanted = {str(x or "").strip().lower() for x in raw}
    return [c.value for c in ClubCategory if c.value in wanted]


def _clean_game_systems(raw) -> list[str]:
    if not isinstance(raw, list):
        return []
    seen, cleaned = set(), []
    for item in raw:
        name = str(item or "").strip()[:64]
        if name and name.lower() not in seen:
            seen.add(name.lower())
            cleaned.append(name)
    return cleaned[:30]


@clubs_bp.route("/api/clubs", methods=["GET"])
def get_clubs():
    viewer_id = get_optional_jwt_user_id()
    banned_clubs = get_banned_club_ids(viewer_id)
    now = datetime.utcnow()

    clubs = Club.query.order_by(Club.name.asc()).all()

    geocoded = 0
    for c in clubs:
        if geocoded >= GEOCODE_MAX_PER_REQUEST:
            break
        if (
            not getattr(c, "is_virtual", False)
            and c.latitude is None
            and (c.address_city or c.address_postal_code)
            and c.geocoded_at is None
        ):
            _refresh_club_coordinates(c)
            geocoded += 1
    if geocoded:
        db.session.commit()

    games_by_club: dict[str, list[str]] = {}
    for club_id, system in (
        db.session.query(Game.club_id, Game.system)
        .filter(Game.club_id.isnot(None), Game.start_time >= now)
        .all()
    ):
        games_by_club.setdefault(club_id, []).append(system)

    tournaments_by_club: dict[str, list[str]] = {}
    for club_id, system in (
        db.session.query(Tournament.club_id, Tournament.system)
        .filter(Tournament.club_id.isnot(None), Tournament.status.in_(["Registration", "In Progress"]))
        .all()
    ):
        tournaments_by_club.setdefault(club_id, []).append(system)

    result = []
    for c in clubs:
        if c.id in banned_clubs:
            continue
        item = serialize_club(c, include_internal=False)
        item.pop("tables", None)
        membership_status = None
        is_staff = False
        if viewer_id:
            if is_club_keymaster(viewer_id, c.id) or ClubEmployee.query.filter_by(
                club_id=c.id, user_id=viewer_id
            ).first():
                is_staff = True
                membership_status = MembershipStatus.APPROVED.value
            else:
                mem = ClubMember.query.filter_by(club_id=c.id, user_id=viewer_id).first()
                if mem:
                    membership_status = mem.status
        item["membership_status"] = membership_status
        item["is_owner_or_staff"] = is_staff

        is_approved = is_staff or (membership_status == MembershipStatus.APPROVED.value)
        restricted = bool(c.is_private) and not is_approved

        game_systems = games_by_club.get(c.id, [])
        tournament_systems = tournaments_by_club.get(c.id, [])
        item["upcoming_games_count"] = 0 if restricted else len(game_systems)
        item["open_tournaments_count"] = 0 if restricted else len(tournament_systems)
        item["active_systems"] = [] if restricted else sorted(set(game_systems + tournament_systems))

        if restricted:
            item["address"] = None
            item["contact"] = None
            item["opening_hours"] = None
            item["latitude"] = None
            item["longitude"] = None

        result.append(item)
    return jsonify(result), 200


@clubs_bp.route("/api/geo/search", methods=["GET"])
def geo_search():
    q = (request.args.get("q") or "").strip()[:120]
    if len(q) < 2:
        return jsonify({"msg": "Suchbegriff zu kurz."}), 400
    hit = geocode_query(q, country_code=request.args.get("country") or None)
    if not hit:
        return jsonify({"msg": "Ort nicht gefunden."}), 404
    return jsonify(hit), 200


@clubs_bp.route("/api/clubs/<string:slug_or_id>", methods=["GET"])
def get_club_detail(slug_or_id):
    viewer_id = get_optional_jwt_user_id()
    club = db.session.get(Club, slug_or_id) or Club.query.filter_by(slug=slug_or_id).first()
    if not club:
        return jsonify({"msg": "Club nicht gefunden."}), 404

    if is_banned_from_club(viewer_id, club.id):
        return jsonify({"msg": "Du hast Hausverbot in diesem Club und kannst dessen Seite nicht aufrufen."}), 403

    return jsonify(serialize_club(club, include_internal=False)), 200


@clubs_bp.route("/api/clubs/<string:slug_or_id>/public", methods=["GET"])
def get_public_club_page(slug_or_id):
    viewer_id = get_optional_jwt_user_id()
    club = Club.query.filter_by(slug=slug_or_id).first()
    if not club:
        try:
            uuid.UUID(str(slug_or_id))
            club = db.session.get(Club, slug_or_id)
        except ValueError:
            club = None

    if not club:
        return jsonify({"msg": "Club oder Store nicht gefunden."}), 404

    if is_banned_from_club(viewer_id, club.id):
        return jsonify({"msg": "Du hast Hausverbot in diesem Club."}), 403

    is_owner_or_staff = False
    membership_status = None

    if viewer_id:
        if is_club_keymaster(viewer_id, club.id) or ClubEmployee.query.filter_by(
            club_id=club.id, user_id=viewer_id
        ).first():
            is_owner_or_staff = True
            membership_status = MembershipStatus.APPROVED.value
        else:
            mem = ClubMember.query.filter_by(club_id=club.id, user_id=viewer_id).first()
            if mem:
                membership_status = mem.status

    is_approved_member = is_owner_or_staff or (membership_status == MembershipStatus.APPROVED.value)
    is_outpost = club.tier == LicenseTier.OUTPOST.value
    is_private_page = bool(club.is_private)
    can_show_logo = bool(club.tier_limits.get("can_edit_logo_and_description", True))

    members_count = ClubMember.query.filter_by(
        club_id=club.id, status=MembershipStatus.APPROVED.value
    ).count() + 1

    if is_private_page and not is_approved_member:
        return jsonify({
            "id": club.id,
            "name": club.name,
            "slug": club.slug,
            "tier": club.tier,
            "tier_limits": club.tier_limits,
            "is_outpost": is_outpost,
            "is_private": is_private_page,
            "is_virtual": bool(getattr(club, "is_virtual", False)),
            "restricted_view": True,
            "restriction_reason": "private",
            "description": club.description,
            "logo_url": club.logo_url if can_show_logo else None,
            "theme_config": club.theme_config or {},
            "membership_status": membership_status,
            "is_owner_or_staff": is_owner_or_staff,
            "members_count": members_count,
            "address": None,
            "contact": None,
            "opening_hours": None,
            "pictures": [],
            "events": [],
            "tournaments": [],
            "campaigns": [],
        }), 200

    now = datetime.utcnow()
    pics = club.pictures.order_by(ClubPicture.created_at.desc()).all()
    upcoming_events = (
        club.events.filter(Event.start_time >= now)
        .order_by(Event.start_time.asc())
        .all()
    )
    club_tournaments = (
        Tournament.query.filter_by(club_id=club.id)
        .order_by(Tournament.start_date.desc())
        .all()
    )
    club_campaigns = (
        Campaign.query.filter_by(club_id=club.id)
        .order_by(Campaign.start_date.desc())
        .all()
    )

    base_data = serialize_club(club, include_internal=False)
    is_virtual_club = bool(getattr(club, "is_virtual", False))

    table_bookings = []
    enriched_tables = []
    if not is_virtual_club:
        raw_reservations = (
            club.table_reservations.filter(
                ClubTableReservation.status.in_([ReservationStatus.APPROVED.value, ReservationStatus.PENDING.value]),
                ClubTableReservation.end_time >= now - timedelta(hours=12),
            )
            .order_by(ClubTableReservation.start_time.asc())
            .all()
        )
        raw_games = (
            Game.query.filter(
                Game.club_id == club.id,
                Game.is_virtual.is_(False),
                Game.table_id.isnot(None),
            )
            .all()
        )

        table_bookings = [
            {
                "id": r.id,
                "table_id": r.table_id,
                "start_time": r.start_time.isoformat(),
                "end_time": r.end_time.isoformat(),
                "status": r.status,
                "system": r.system or "Wargaming",
            }
            for r in raw_reservations
        ]
        for g in raw_games:
            end_dt = g.end_time or (g.start_time + timedelta(hours=3))
            if end_dt >= now - timedelta(hours=12):
                table_bookings.append({
                    "id": g.id,
                    "table_id": g.table_id,
                    "start_time": g.start_time.isoformat(),
                    "end_time": end_dt.isoformat(),
                    "status": ReservationStatus.APPROVED.value if g.is_approved else ReservationStatus.PENDING.value,
                    "system": g.system,
                })

        for t in club.tables.filter_by(is_active=True).all():
            occupied_until = None
            for b in table_bookings:
                if b["table_id"] == t.id and b["status"] == ReservationStatus.APPROVED.value:
                    st = datetime.fromisoformat(b["start_time"])
                    et = datetime.fromisoformat(b["end_time"])
                    if st <= now <= et:
                        occupied_until = b["end_time"]
                        break
            blockers = [
                {
                    "id": s.id,
                    "specific_date": s.specific_date.isoformat() if s.specific_date else None,
                    "open_time": s.open_time.strftime("%H:%M") if s.open_time else None,
                    "close_time": s.close_time.strftime("%H:%M") if s.close_time else None,
                    "is_blocked": s.is_blocked,
                    "note": s.note,
                }
                for s in t.schedules.filter_by(is_blocked=True).all()
            ]
            live_status = _compute_club_table_live_status(
                club, t, now, bool(occupied_until)
            )
            enriched_tables.append({
                "id": t.id,
                "name": t.name,
                "supports_wargaming": t.supports_wargaming,
                "supports_tcg": t.supports_tcg,
                "supports_rpg": t.supports_rpg,
                "dimensions": t.dimensions,
                "max_players": t.max_players,
                "is_active": t.is_active,
                "status": live_status,
                "occupied_until": occupied_until,
                "blockers": blockers,
            })

    upcoming_club_games = (
        Game.query.filter(
            Game.club_id == club.id,
            Game.status.in_([GameStatus.OPEN.value, GameStatus.MATCHED.value]),
            Game.start_time >= now - timedelta(hours=2),
        )
        .order_by(Game.start_time.asc())
        .limit(20)
        .all()
    )
    creator_ids = {g.created_by_id for g in upcoming_club_games if g.created_by_id}
    creators_by_id = (
        {u.id: u.display_name for u in User.query.filter(User.id.in_(creator_ids)).all()}
        if creator_ids
        else {}
    )
    serialized_pickup_games = [
        {
            "id": g.id,
            "system": g.system,
            "category": g.required_table_type or "wargaming",
            "format_type": g.format_type,
            "points": g.points,
            "start_time": g.start_time.isoformat() if g.start_time else None,
            "end_time": g.end_time.isoformat() if g.end_time else None,
            "status": g.status,
            "is_approved": bool(g.is_approved),
            "is_virtual": bool(g.is_virtual),
            "description": g.description,
            "creator_name": creators_by_id.get(g.created_by_id, "Spieler"),
            "players_count": g.participations.count() if g.participations is not None else 1,
            "max_players": 4 if g.format_type == GameFormat.TWO_VS_TWO.value else 2,
        }
        for g in upcoming_club_games
    ]

    return jsonify({
        **base_data,
        "is_open_now": _is_club_open_at(club, now),
        "tables": enriched_tables,
        "table_bookings": table_bookings,
        "pickup_games": serialized_pickup_games,
        "is_outpost": is_outpost,
        "is_private": is_private_page,
        "is_virtual": is_virtual_club,
        "restricted_view": False,
        "restriction_reason": None,
        "logo_url": base_data.get("logo_url") if can_show_logo else None,
        "custom_subdomain_url": f"https://{club.slug}.gametablesync.com"
        if club.tier_limits.get("custom_subdomain") and not is_demo_instance()
        else None,
        "membership_status": membership_status,
        "is_owner_or_staff": is_owner_or_staff,
        "members_count": members_count,
        "pictures": [
            {
                "id": p.id,
                "gallery_name": p.gallery_name or "IMPRESSIONEN // GALERIE",
                "title": p.title or club.name,
                "url": p.url,
            }
            for p in pics
        ],
        "events": [
            {
                "id": e.id,
                "title": e.title,
                "start_time": e.start_time.isoformat() if e.start_time else None,
                "description": e.description,
                "attendees_count": e.attendees.count(),
                "is_attending": bool(
                    viewer_id and e.attendees.filter_by(id=viewer_id).first()
                ),
            }
            for e in upcoming_events
        ],
        "tournaments": [serialize_tournament(t) for t in club_tournaments],
        "campaigns": [serialize_campaign(c) for c in club_campaigns],
        "leagues": _get_serialized_club_leagues(club.id, viewer_id),
    }), 200


def _get_serialized_club_leagues(club_id: str, viewer_id: str | None) -> list[dict]:
    process_expired_leagues()
    rows = (
        League.query.filter_by(club_id=club_id)
        .order_by(League.status.asc(), League.starts_at.desc())
        .all()
    )
    return [serialize_league(lg, viewer_user_id=viewer_id, include_standings=True) for lg in rows]


@clubs_bp.route("/api/clubs/<string:club_id>/manage", methods=["GET"])
@jwt_required()
def get_club_management_detail(club_id):
    user_id = get_jwt_identity()
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"msg": "Club nicht gefunden."}), 404
    is_staff = is_club_keymaster(user_id, club_id) or bool(
        ClubEmployee.query.filter_by(club_id=club_id, user_id=user_id).first()
    )
    if not is_staff:
        return jsonify({"msg": "Zugriff verweigert."}), 403
    return jsonify(serialize_club(club, include_internal=True)), 200


@clubs_bp.route("/api/clubs", methods=["POST"])
@jwt_required()
def create_club():
    user_id = get_jwt_identity()
    data = request.get_json() or {}

    name = (data.get("name") or "").strip()
    if not name:
        return jsonify({"msg": "Club-Name ist erforderlich."}), 400

    license_id = data.get("license_id")
    if license_id:
        lic = db.session.get(ClubLicense, license_id)
        if not lic or lic.owner_id != user_id or lic.status != LicenseStatus.ACTIVE.value:
            return jsonify({"msg": "Ungültige oder inaktive Lizenz."}), 400
        if not lic.can_create_additional_store:
            return jsonify({
                "msg": f"Alle Store-Plätze ({lic.max_allowed_stores}) dieser Lizenz sind bereits belegt."
            }), 400
    else:
        available_licenses = [
            l for l in ClubLicense.query.filter_by(owner_id=user_id, status=LicenseStatus.ACTIVE.value).all()
            if l.can_create_additional_store
        ]
        if available_licenses:
            lic = available_licenses[0]
        elif _is_stripe_mock_mode():
            requested_tier = data.get("tier", LicenseTier.OUTPOST.value)
            tiers = get_all_tiers()
            valid_tier = requested_tier if requested_tier in tiers else LicenseTier.OUTPOST.value
            tier_cfg = tiers[valid_tier]
            lic = ClubLicense(
                owner_id=user_id,
                tier=valid_tier,
                status=LicenseStatus.ACTIVE.value,
                license_type=_resolve_license_type(valid_tier),
                included_stores=int(tier_cfg.get("included_stores", 1)),
                extra_stores=0,
                price_eur=_compute_license_price(tier_cfg, "yearly", 0),
                is_mock=True,
                stripe_subscription_id=f"sub_mock_{uuid.uuid4().hex[:12]}",
                issued_at=datetime.utcnow(),
                valid_until=datetime.utcnow() + timedelta(days=365),
            )
            db.session.add(lic)
            db.session.flush()
        else:
            return jsonify({"msg": "Du benötigst eine aktive Club-Lizenz mit freiem Store-Slot, um einen Club zu gründen."}), 402

    base_slug = slugify(data.get("slug") or name)
    slug = base_slug
    counter = 1
    while Club.query.filter_by(slug=slug).first():
        counter += 1
        slug = f"{base_slug}-{counter}"

    is_virtual = bool(data.get("is_virtual", False))
    club = Club(
        owner_id=user_id,
        license_id=lic.id,
        name=name,
        slug=slug,
        description=data.get("description"),
        is_private=bool(data.get("is_private", False)),
        is_virtual=is_virtual,
        address_street=None if is_virtual else data.get("address_street"),
        address_city=None if is_virtual else data.get("address_city"),
        address_postal_code=None if is_virtual else data.get("address_postal_code"),
        address_country=None if is_virtual else data.get("address_country", "DE"),
        contact_email=data.get("contact_email"),
        contact_phone=data.get("contact_phone"),
        website_url=data.get("website_url"),
        online_store_url=data.get("online_store_url"),
        social_links=data.get("social_links") or {},
        discord_guild_id=data.get("discord_guild_id"),
        discord_invite_url=data.get("discord_invite_url"),
        discord_config=data.get("discord_config") or {},
    )
    if is_virtual:
        club.opening_hours = None
    if isinstance(data.get("theme_config"), dict):
        club.theme_config = data["theme_config"]
    club.game_systems = _clean_game_systems(data.get("game_systems"))
    club.categories = _clean_categories(data.get("categories"))
    if not is_virtual:
        _refresh_club_coordinates(club, force=True)

    db.session.add(club)
    db.session.flush()

    # Automatically enroll the club owner as a schedulable employee in the shift planner
    db.session.add(
        ClubEmployee(
            club_id=club.id,
            user_id=user_id,
            role_title="Owner",
            weekly_hours=40.0,
            is_keymaster=True,
            can_manage_tournaments=True,
            can_manage_events=True,
        )
    )
    db.session.commit()

    return jsonify({"msg": "Club erfolgreich erstellt!", "club": serialize_club(club, include_internal=True)}), 201


@clubs_bp.route("/api/clubs/<string:club_id>", methods=["PUT"])
@jwt_required()
def update_club_settings(club_id):
    user_id = get_jwt_identity()
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"msg": "Club nicht gefunden."}), 404
    if not is_club_owner(user_id, club_id):
        return jsonify({"msg": "Nur der Club-Besitzer kann die Club-Einstellungen bearbeiten."}), 403

    data = request.get_json() or {}
    address_fields = ("address_street", "address_city", "address_postal_code", "address_country")
    address_before = tuple(getattr(club, f) for f in address_fields)

    for field in (
        "name",
        "description",
        "address_street",
        "address_city",
        "address_postal_code",
        "address_country",
        "contact_email",
        "contact_phone",
        "website_url",
        "online_store_url",
        "discord_guild_id",
        "discord_invite_url",
    ):
        if field in data:
            setattr(club, field, data[field])

    if "is_private" in data:
        club.is_private = bool(data["is_private"])

    if "is_virtual" in data:
        club.is_virtual = bool(data["is_virtual"])
        if club.is_virtual:
            club.latitude = None
            club.longitude = None
            club.geocoded_at = None

    if "opening_hours_on_request" in data:
        club.opening_hours_on_request = bool(data["opening_hours_on_request"])

    if "allow_virtual_games" in data:
        club.allow_virtual_games = bool(data["allow_virtual_games"])

    if "game_systems" in data:
        club.game_systems = _clean_game_systems(data["game_systems"])

    if "categories" in data:
        club.categories = _clean_categories(data["categories"])

    if not club.is_virtual and (
        tuple(getattr(club, f) for f in address_fields) != address_before or club.latitude is None
    ):
        _refresh_club_coordinates(club, force=True)

    if "logo_url" in data:
        if not club.tier_limits.get("can_edit_logo_and_description", True):
            return jsonify({"msg": "Eigenes Store-Logo ist in deinem Tier nicht freigeschaltet."}), 403
        club.logo_url = data["logo_url"]

    if isinstance(data.get("social_links"), dict):
        club.social_links = data["social_links"]

    if isinstance(data.get("theme_config"), dict):
        merged_theme = dict(club.theme_config or {})
        merged_theme.update(data["theme_config"])
        club.theme_config = merged_theme

    if isinstance(data.get("opening_hours"), dict):
        club.opening_hours = data["opening_hours"]

    if isinstance(data.get("discord_config"), dict):
        bot_level = club.tier_limits.get("discord_bot_access_level", "basic")
        incoming_cfg = data["discord_config"]
        if bot_level == "basic" and ("forum_channel_id" in incoming_cfg or "custom_bot_name" in incoming_cfg):
            return jsonify({
                "msg": "Automatische Forum-Threads und Custom-Bot-Features erfordern mindestens Stronghold (Tier 2)."
            }), 403
        merged_discord = dict(club.discord_config or {})
        merged_discord.update(incoming_cfg)
        club.discord_config = merged_discord

    db.session.commit()
    return jsonify({"msg": "Club-Einstellungen aktualisiert!", "club": serialize_club(club, include_internal=True)}), 200


# ==========================================
# 3. EMPLOYEES, KEYMASTERS & SHIFT SCHEDULING
# ==========================================

@clubs_bp.route("/api/clubs/<string:club_id>/employees", methods=["POST"])
@jwt_required()
def add_club_employee(club_id):
    user_id = get_jwt_identity()
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"msg": "Club nicht gefunden."}), 404
    if not is_club_owner(user_id, club_id):
        return jsonify({"msg": "Nur der Club-Besitzer kann Mitarbeiter hinzufügen."}), 403

    data = request.get_json() or {}
    identifier = (data.get("user_identifier") or "").strip()
    target_user_id = data.get("user_id")

    if data.get("self"):
        target_user = db.session.get(User, user_id)
    elif target_user_id:
        target_user = db.session.get(User, str(target_user_id))
    else:
        target_user = User.query.filter(
            (User.email.ilike(identifier)) | (User.display_name.ilike(identifier))
        ).first()

    if not target_user:
        return jsonify({"msg": "Benutzer nicht gefunden."}), 404

    existing = ClubEmployee.query.filter_by(club_id=club.id, user_id=target_user.id).first()
    if existing:
        return jsonify({"msg": "Dieser Benutzer ist bereits als Mitarbeiter eingetragen."}), 409

    is_owner_self = target_user.id == club.owner_id
    default_role = "Owner" if is_owner_self else "Staff"
    emp = ClubEmployee(
        club_id=club.id,
        user_id=target_user.id,
        role_title=(data.get("role_title") or default_role).strip(),
        weekly_hours=float(data.get("weekly_hours", 40.0 if is_owner_self else 20.0)),
        is_keymaster=bool(data.get("is_keymaster", is_owner_self)),
        can_manage_tournaments=bool(data.get("can_manage_tournaments", is_owner_self)),
        can_manage_events=bool(data.get("can_manage_events", is_owner_self)),
    )
    db.session.add(emp)
    db.session.commit()

    return jsonify({
        "msg": f"{target_user.display_name} wurde als Mitarbeiter hinzugefügt!",
        "employee_id": emp.id,
    }), 201


@clubs_bp.route("/api/clubs/<string:club_id>/employees/<string:employee_id>", methods=["PUT", "DELETE"])
@jwt_required()
def manage_club_employee(club_id, employee_id):
    user_id = get_jwt_identity()
    if not is_club_owner(user_id, club_id):
        return jsonify({"msg": "Nur der Club-Besitzer kann Mitarbeiter verwalten."}), 403

    emp = db.session.get(ClubEmployee, employee_id)
    if not emp or emp.club_id != club_id:
        return jsonify({"msg": "Mitarbeiter nicht gefunden."}), 404

    if request.method == "DELETE":
        db.session.delete(emp)
        db.session.commit()
        return jsonify({"msg": "Mitarbeiter entfernt."}), 200

    data = request.get_json() or {}
    if "role_title" in data:
        emp.role_title = (data["role_title"] or "Staff").strip()
    if "weekly_hours" in data:
        emp.weekly_hours = max(0.0, float(data["weekly_hours"]))
    if "is_keymaster" in data:
        emp.is_keymaster = bool(data["is_keymaster"])
    if "can_manage_tournaments" in data:
        emp.can_manage_tournaments = bool(data["can_manage_tournaments"])
    if "can_manage_events" in data:
        emp.can_manage_events = bool(data["can_manage_events"])

    db.session.commit()
    return jsonify({"msg": "Mitarbeiter-Berechtigungen aktualisiert!"}), 200


@clubs_bp.route("/api/clubs/<string:club_id>/shifts", methods=["GET", "POST"])
@jwt_required()
def manage_employee_shifts(club_id):
    user_id = get_jwt_identity()
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"msg": "Club nicht gefunden."}), 404

    if not club.tier_limits.get("can_schedule_employees", False):
        return jsonify({
            "msg": f"Mitarbeiter-Schichtplanung ist erst ab Citadel (Tier 3) enthalten."
        }), 403

    if request.method == "GET":
        if not is_club_keymaster(user_id, club_id) and not ClubEmployee.query.filter_by(club_id=club_id, user_id=user_id).first():
            return jsonify({"msg": "Zugriff verweigert."}), 403

        shifts = club.employee_shifts.order_by(ClubEmployeeShift.start_time.asc()).all()
        return jsonify([
            {
                "id": s.id,
                "employee_id": s.employee_id,
                "user_id": s.employee.user_id if s.employee else None,
                "display_name": s.employee.user.display_name if (s.employee and s.employee.user) else "Unbekannt",
                "is_keymaster": s.employee.is_keymaster if s.employee else False,
                "start_time": s.start_time.isoformat(),
                "end_time": s.end_time.isoformat(),
                "note": s.note,
            }
            for s in shifts
        ]), 200

    if not is_club_owner(user_id, club_id):
        return jsonify({"msg": "Nur der Club-Besitzer kann Mitarbeiter-Schichten einteilen."}), 403

    data = request.get_json() or {}
    employee_id = data.get("employee_id")
    emp = db.session.get(ClubEmployee, str(employee_id)) if employee_id else None
    if not emp or emp.club_id != club_id:
        return jsonify({"msg": "Ungültiger Mitarbeiter ausgewählt."}), 400

    try:
        start_time = datetime.fromisoformat(data["start_time"])
        end_time = datetime.fromisoformat(data["end_time"])
    except (KeyError, ValueError):
        return jsonify({"msg": "Ungültiges Start- oder Enddatum."}), 400

    shift = ClubEmployeeShift(
        club_id=club.id,
        employee_id=emp.id,
        start_time=start_time,
        end_time=end_time,
        note=data.get("note"),
    )
    db.session.add(shift)
    db.session.commit()

    return jsonify({"msg": "Mitarbeiter-Schicht erfolgreich eingetragen!", "id": shift.id}), 201


@clubs_bp.route("/api/clubs/<string:club_id>/shifts/bulk", methods=["POST"])
@jwt_required()
def create_bulk_employee_shifts(club_id):
    """Creates shifts for an employee across a date range (from -> to) with optional weekday filter."""
    user_id = get_jwt_identity()
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"msg": "Club nicht gefunden."}), 404

    if not club.tier_limits.get("can_schedule_employees", False):
        return jsonify({
            "msg": "Mitarbeiter-Schichtplanung ist erst ab Citadel (Tier 3) enthalten."
        }), 403

    if not is_club_owner(user_id, club_id):
        return jsonify({"msg": "Nur der Club-Besitzer kann Mitarbeiter-Schichten einteilen."}), 403

    data = request.get_json(silent=True) or {}
    employee_id = data.get("employee_id")
    emp = db.session.get(ClubEmployee, str(employee_id)) if employee_id else None
    if not emp or emp.club_id != club_id:
        return jsonify({"msg": "Ungültiger Mitarbeiter ausgewählt."}), 400

    raw_from = (data.get("date_from") or "").strip()
    raw_to = (data.get("date_to") or raw_from).strip()
    raw_start_hm = (data.get("start_time") or "").strip()
    raw_end_hm = (data.get("end_time") or "").strip()
    note = (data.get("note") or "").strip()[:200] or None

    try:
        start_date = datetime.strptime(raw_from, "%Y-%m-%d").date()
        end_date = datetime.strptime(raw_to, "%Y-%m-%d").date()
        sh, sm = [int(p) for p in raw_start_hm.split(":")[:2]]
        eh, em = [int(p) for p in raw_end_hm.split(":")[:2]]
        start_t = time(sh, sm)
        end_t = time(eh, em)
    except Exception:
        return jsonify({"msg": "Ungültiger Zeitraum oder ungültige Uhrzeit."}), 400

    if end_date < start_date:
        return jsonify({"msg": "Das Enddatum darf nicht vor dem Startdatum liegen."}), 400
    if (end_date - start_date).days > 90:
        return jsonify({"msg": "Maximal 90 Tage pro Planungslauf erlaubt."}), 400

    raw_weekdays = data.get("weekdays")
    if isinstance(raw_weekdays, list) and len(raw_weekdays) > 0:
        allowed_weekdays = {int(w) for w in raw_weekdays if str(w).isdigit() and 0 <= int(w) <= 6}
    else:
        allowed_weekdays = {0, 1, 2, 3, 4, 5, 6}

    created = 0
    cursor = start_date
    while cursor <= end_date:
        if cursor.weekday() in allowed_weekdays:
            dt_start = datetime.combine(cursor, start_t)
            dt_end = datetime.combine(cursor, end_t)
            if dt_end <= dt_start:
                dt_end = dt_end + timedelta(days=1)
            db.session.add(
                ClubEmployeeShift(
                    club_id=club.id,
                    employee_id=emp.id,
                    start_time=dt_start,
                    end_time=dt_end,
                    note=note,
                )
            )
            created += 1
        cursor += timedelta(days=1)

    if created == 0:
        return jsonify({"msg": "Keine passenden Tage im gewählten Zeitraum gefunden."}), 400

    db.session.commit()
    return jsonify({
        "msg": f"{created} Schicht(en) erfolgreich eingetragen!",
        "created_count": created,
    }), 201


@clubs_bp.route("/api/clubs/<string:club_id>/shifts/<string:shift_id>", methods=["DELETE"])
@jwt_required()
def delete_employee_shift(club_id, shift_id):
    user_id = get_jwt_identity()
    if not is_club_owner(user_id, club_id):
        return jsonify({"msg": "Nur der Club-Besitzer kann Schichten löschen."}), 403

    shift = db.session.get(ClubEmployeeShift, shift_id)
    if not shift or shift.club_id != club_id:
        return jsonify({"msg": "Schicht nicht gefunden."}), 404

    db.session.delete(shift)
    db.session.commit()
    return jsonify({"msg": "Schicht entfernt."}), 200


# ==========================================
# 4. TABLES & KEYMASTER GAME APPROVAL
# ==========================================

@clubs_bp.route("/api/clubs/<string:club_id>/tables", methods=["POST"])
@jwt_required()
def create_club_table(club_id):
    user_id = get_jwt_identity()
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"msg": "Club nicht gefunden."}), 404
    if not is_club_owner(user_id, club_id):
        return jsonify({"msg": "Nur der Club-Besitzer kann neue Tische anlegen."}), 403
    if getattr(club, "is_virtual", False):
        return jsonify({"msg": "Virtuelle Clubs nutzen keine physischen Spieltische."}), 400

    max_tables = club.tier_limits.get("max_tables", 6)
    current_tables = club.tables.count()
    if current_tables >= max_tables:
        return jsonify({
            "msg": f"Dein aktuelles Tier ({club.tier_limits.get('name', 'Outpost')}) erlaubt maximal {max_tables} Tische."
        }), 403

    data = request.get_json() or {}
    name = (data.get("name") or "").strip()
    if not name:
        return jsonify({"msg": "Tischname ist erforderlich."}), 400

    supports_wargaming = data.get("supports_wargaming", data.get("supports_tabletop", True))

    new_table = ClubTable(
        club_id=club.id,
        name=name,
        supports_wargaming=bool(supports_wargaming),
        supports_tcg=bool(data.get("supports_tcg", False)),
        supports_rpg=bool(data.get("supports_rpg", False)),
        dimensions=data.get("dimensions"),
        max_players=int(data.get("max_players", 4)),
        is_active=bool(data.get("is_active", True)),
    )
    db.session.add(new_table)
    db.session.commit()

    return jsonify({"msg": "Tisch erfolgreich angelegt!", "id": new_table.id}), 201


@clubs_bp.route("/api/clubs/<string:club_id>/tables/<string:table_id>", methods=["PUT", "DELETE"])
@jwt_required()
def manage_club_table(club_id, table_id):
    user_id = get_jwt_identity()
    if not is_club_owner(user_id, club_id):
        return jsonify({"msg": "Nur der Club-Besitzer kann Tische bearbeiten oder löschen."}), 403

    table = db.session.get(ClubTable, table_id)
    if not table or table.club_id != club_id:
        return jsonify({"msg": "Tisch nicht gefunden."}), 404

    if request.method == "DELETE":
        db.session.delete(table)
        db.session.commit()
        return jsonify({"msg": "Tisch entfernt."}), 200

    data = request.get_json() or {}
    if "name" in data and (data["name"] or "").strip():
        table.name = data["name"].strip()
    if "supports_wargaming" in data or "supports_tabletop" in data:
        table.supports_wargaming = bool(data.get("supports_wargaming", data.get("supports_tabletop")))
    if "supports_tcg" in data:
        table.supports_tcg = bool(data["supports_tcg"])
    if "supports_rpg" in data:
        table.supports_rpg = bool(data["supports_rpg"])
    if "dimensions" in data:
        table.dimensions = data["dimensions"]
    if "max_players" in data:
        table.max_players = int(data["max_players"])
    if "is_active" in data:
        table.is_active = bool(data["is_active"])

    db.session.commit()
    return jsonify({"msg": "Tisch aktualisiert!"}), 200


@clubs_bp.route("/api/clubs/tables/<string:table_id>/schedules/<string:schedule_id>", methods=["DELETE"])
@jwt_required()
def delete_table_schedule(table_id, schedule_id):
    user_id = get_jwt_identity()
    table = db.session.get(ClubTable, table_id)
    if not table:
        return jsonify({"msg": "Tisch nicht gefunden."}), 404
    if not is_club_keymaster(user_id, table.club_id):
        return jsonify({"msg": "Keine Berechtigung."}), 403

    sched = db.session.get(ClubTableSchedule, schedule_id)
    if not sched or sched.table_id != table.id:
        return jsonify({"msg": "Zeitplan-Eintrag nicht gefunden."}), 404

    db.session.delete(sched)
    db.session.commit()
    return jsonify({"msg": "Zeitplan-Eintrag gelöscht."}), 200


@clubs_bp.route("/api/clubs/tables/<string:table_id>/schedules", methods=["POST"])
@jwt_required()
def add_table_schedule(table_id):
    user_id = get_jwt_identity()
    table = db.session.get(ClubTable, table_id)
    if not table:
        return jsonify({"msg": "Tisch nicht gefunden."}), 404
    if not is_club_keymaster(user_id, table.club_id):
        return jsonify({"msg": "Nur der Club-Besitzer oder ein Keymaster kann Tischzeiten planen."}), 403

    data = request.get_json() or {}
    day_of_week = data.get("day_of_week")
    specific_date_str = data.get("specific_date")
    open_time_str = data.get("open_time")
    close_time_str = data.get("close_time")
    is_blocked = bool(data.get("is_blocked", False))
    note = data.get("note")

    specific_date = datetime.fromisoformat(specific_date_str).date() if specific_date_str else None
    open_t = time.fromisoformat(open_time_str) if open_time_str else None
    close_t = time.fromisoformat(close_time_str) if close_time_str else None

    sched = ClubTableSchedule(
        table_id=table.id,
        day_of_week=int(day_of_week) if day_of_week is not None else None,
        specific_date=specific_date,
        open_time=open_t,
        close_time=close_t,
        is_blocked=is_blocked,
        note=note,
    )
    db.session.add(sched)
    db.session.commit()

    return jsonify({"msg": "Tisch-Zeitplan gespeichert!", "id": sched.id}), 201


@clubs_bp.route("/api/clubs/<string:club_id>/tables/availability", methods=["GET"])
def check_club_table_availability(club_id):
    start_str = request.args.get("start_time")
    duration_minutes = int(request.args.get("duration_minutes", 180))
    category = request.args.get("category")

    if not start_str:
        return jsonify({"msg": "start_time Parameter fehlt."}), 400

    try:
        start_time = datetime.fromisoformat(start_str)
        end_time = start_time + timedelta(minutes=duration_minutes)
    except ValueError:
        return jsonify({"msg": "Ungültiges Datumsformat."}), 400

    club = db.session.get(Club, club_id)
    free_tables = find_available_club_tables(club_id, category, start_time, end_time)
    is_on_request = bool(club and getattr(club, "opening_hours_on_request", False))
    is_open_slot = bool(club and (_is_club_open_at(club, start_time, end_time) or is_on_request))

    return jsonify({
        "club_id": club_id,
        "category": category,
        "start_time": start_time.isoformat(),
        "end_time": end_time.isoformat(),
        "opening_hours_on_request": is_on_request,
        "is_open_during_slot": is_open_slot,
        "available_count": len(free_tables),
        "available_tables": [
            {
                "id": t.id,
                "name": t.name,
                "dimensions": t.dimensions,
                "supports_wargaming": t.supports_wargaming,
                "supports_tcg": t.supports_tcg,
                "supports_rpg": t.supports_rpg,
            }
            for t in free_tables
        ],
    }), 200


@clubs_bp.route("/api/clubs/<string:club_id>/games/<string:game_id>/approve", methods=["PUT"])
@jwt_required()
def keymaster_toggle_game_approval(club_id, game_id):
    user_id = get_jwt_identity()
    if not is_club_keymaster(user_id, club_id):
        return jsonify({"msg": "Nur der Club-Besitzer oder ein Keymaster kann Spiele im Store freigeben."}), 403

    game = db.session.get(Game, game_id)
    if not game or game.club_id != club_id:
        return jsonify({"msg": "Spiel in diesem Club nicht gefunden."}), 404

    game.is_approved = not game.is_approved
    db.session.commit()

    update_game_webhook(game)

    status_text = "genehmigt" if game.is_approved else "auf 'wartend' gesetzt"
    return jsonify({
        "msg": f"Spiel durch Keymaster {status_text}!",
        "is_approved": game.is_approved,
    }), 200


@clubs_bp.route("/api/clubs/<string:club_id>/reservations", methods=["GET", "POST"])
@jwt_required()
def manage_table_reservations(club_id):
    user_id = get_jwt_identity()
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"msg": "Club nicht gefunden."}), 404

    if request.method == "GET":
        if getattr(club, "is_virtual", False):
            return jsonify([]), 200
        reservations = club.table_reservations.order_by(ClubTableReservation.start_time.asc()).all()
        res_list = [
            {
                "id": r.id,
                "source": "reservation",
                "club_id": r.club_id,
                "table_id": r.table_id,
                "table_name": r.table.name if r.table else "Tisch",
                "user_id": r.user_id,
                "user_name": r.user.display_name if r.user else "Unbekannt",
                "system": r.system or "Wargaming",
                "start_time": r.start_time.isoformat(),
                "end_time": r.end_time.isoformat(),
                "status": r.status,
                "is_approved": r.status == ReservationStatus.APPROVED.value,
                "note": r.note,
            }
            for r in reservations
        ]

        club_games = Game.query.filter_by(club_id=club_id, is_virtual=False).order_by(Game.start_time.asc()).all()
        for g in club_games:
            tbl = db.session.get(ClubTable, g.table_id) if g.table_id else None
            creator = db.session.get(User, g.created_by_id) if g.created_by_id else None
            res_list.append({
                "id": g.id,
                "source": "game",
                "club_id": g.club_id,
                "table_id": g.table_id,
                "table_name": tbl.name if tbl else "Auto",
                "user_id": g.created_by_id,
                "user_name": creator.display_name if creator else "LFG Match",
                "system": f"{g.system} ({g.points} Pkt.)" if g.points else g.system,
                "start_time": g.start_time.isoformat(),
                "end_time": g.end_time.isoformat() if g.end_time else g.start_time.isoformat(),
                "status": ReservationStatus.APPROVED.value if g.is_approved else ReservationStatus.PENDING.value,
                "is_approved": bool(g.is_approved),
                "note": g.description,
            })

        res_list.sort(key=lambda x: x["start_time"])
        return jsonify(res_list), 200

    if getattr(club, "is_virtual", False):
        return jsonify({"msg": "Virtuelle Clubs benötigen keine Tischreservierungen."}), 400

    if is_banned_from_club(user_id, club_id):
        return jsonify({"msg": "Du hast Hausverbot in diesem Club."}), 403

    data = request.get_json() or {}
    table_id = data.get("table_id")
    table = db.session.get(ClubTable, str(table_id)) if table_id else None
    if not table or table.club_id != club_id:
        return jsonify({"msg": "Bitte einen gültigen Tisch auswählen."}), 400

    try:
        start_time = datetime.fromisoformat(data["start_time"])
        end_time = datetime.fromisoformat(data["end_time"])
    except (KeyError, ValueError):
        return jsonify({"msg": "Ungültiger Zeitraum."}), 400

    if end_time <= start_time:
        return jsonify({"msg": "Endzeit muss nach der Startzeit liegen."}), 400

    if not table.is_open_during(start_time, end_time):
        return jsonify({
            "msg": (
                "Dieser Tisch ist im gewählten Zeitraum gesperrt oder außerhalb der Öffnungszeiten."
            )
        }), 400

    auto_approve = is_club_keymaster(user_id, club_id)
    new_res = ClubTableReservation(
        club_id=club_id,
        table_id=table.id,
        user_id=user_id,
        system=(data.get("system") or "Wargaming").strip(),
        start_time=start_time,
        end_time=end_time,
        status=ReservationStatus.APPROVED.value if auto_approve else ReservationStatus.PENDING.value,
        note=(data.get("note") or "").strip() or None,
    )
    db.session.add(new_res)
    db.session.commit()

    is_on_request = bool(getattr(club, "opening_hours_on_request", False))
    return jsonify({
        "msg": (
            "Tisch-Anfrage eingetragen! Ein Schlüsselmeister bestätigt deinen Wunschtermin."
            if (is_on_request and not auto_approve)
            else "Tisch-Reservierung eingetragen!"
        ),
        "id": new_res.id,
        "status": new_res.status,
        "opening_hours_on_request": is_on_request,
    }), 201


@clubs_bp.route("/api/clubs/<string:club_id>/reservations/<string:res_id>/status", methods=["PUT"])
@jwt_required()
def update_table_reservation_status(club_id, res_id):
    user_id = get_jwt_identity()
    if not is_club_keymaster(user_id, club_id):
        return jsonify({"msg": "Keine Berechtigung."}), 403

    data = request.get_json() or {}
    new_status = data.get("status", ReservationStatus.APPROVED.value)
    source = data.get("source", "reservation")

    if source == "game":
        game = db.session.get(Game, res_id)
        if not game or game.club_id != club_id:
            return jsonify({"msg": "Spiel nicht gefunden."}), 404
        game.is_approved = (new_status == ReservationStatus.APPROVED.value)
        db.session.commit()
        update_game_webhook(game)
        return jsonify({"msg": "Spiel-Tischreservierung aktualisiert!", "status": new_status}), 200

    res_obj = db.session.get(ClubTableReservation, res_id)
    if not res_obj or res_obj.club_id != club_id:
        return jsonify({"msg": "Reservierung nicht gefunden."}), 404

    if new_status == "Deleted":
        db.session.delete(res_obj)
        db.session.commit()
        return jsonify({"msg": "Reservierung gelöscht."}), 200

    res_obj.status = new_status
    db.session.commit()
    return jsonify({"msg": f"Reservierung auf '{new_status}' gesetzt!", "status": res_obj.status}), 200


# ==========================================
# 5. STORE BANS (CLUB OWNER & KEYMASTER)
# ==========================================

@clubs_bp.route("/api/clubs/<string:club_id>/bans", methods=["GET"])
@jwt_required()
def get_club_bans(club_id):
    user_id = get_jwt_identity()
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"msg": "Club nicht gefunden."}), 404
    if not is_club_keymaster(user_id, club_id):
        return jsonify({"msg": "Zugriff verweigert."}), 403

    bans = ClubBan.query.filter_by(club_id=club_id).order_by(ClubBan.created_at.desc()).all()
    return jsonify([
        {
            "id": b.id,
            "user_id": b.user_id,
            "display_name": b.user.display_name if b.user else "Unbekannt",
            "banned_by_name": b.banned_by.display_name if b.banned_by else None,
            "reason": b.reason,
            "expires_at": b.expires_at.isoformat() if b.expires_at else None,
            "created_at": b.created_at.isoformat(),
        }
        for b in bans
        if b.is_currently_active
    ]), 200


@clubs_bp.route("/api/clubs/<string:club_id>/bans", methods=["POST"])
@jwt_required()
def ban_user_from_club(club_id):
    actor_id = get_jwt_identity()
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"msg": "Club nicht gefunden."}), 404
    if not is_club_keymaster(actor_id, club_id):
        return jsonify({"msg": "Nur der Club-Besitzer oder ein Keymaster kann Hausverbote erteilen."}), 403

    data = request.get_json() or {}
    target_user_id = data.get("user_id")
    identifier = (data.get("user_identifier") or "").strip()

    if target_user_id:
        target_user = db.session.get(User, str(target_user_id))
    else:
        target_user = User.query.filter(
            (User.email.ilike(identifier)) | (User.display_name.ilike(identifier))
        ).first()

    if not target_user:
        return jsonify({"msg": "Benutzer nicht gefunden."}), 404

    if target_user.is_app_admin or target_user.id == club.owner_id:
        return jsonify({"msg": "Der Club-Besitzer oder ein AppAdmin kann nicht gebannt werden."}), 400

    emp = ClubEmployee.query.filter_by(club_id=club.id, user_id=target_user.id).first()
    if emp:
        if not is_club_owner(actor_id, club_id):
            return jsonify({"msg": "Nur der Club-Besitzer kann Mitarbeiter bannen."}), 403
        db.session.delete(emp)

    expires_at_str = data.get("expires_at")
    expires_at = datetime.fromisoformat(expires_at_str) if expires_at_str else None

    existing_ban = ClubBan.query.filter_by(club_id=club.id, user_id=target_user.id).first()
    if existing_ban:
        existing_ban.reason = data.get("reason")
        existing_ban.expires_at = expires_at
        existing_ban.banned_by_id = actor_id
    else:
        new_ban = ClubBan(
            club_id=club.id,
            user_id=target_user.id,
            banned_by_id=actor_id,
            reason=data.get("reason"),
            expires_at=expires_at,
        )
        db.session.add(new_ban)

    now = datetime.utcnow()
    club_games = Game.query.filter(Game.club_id == club.id, Game.start_time >= now).all()
    for g in club_games:
        if g.created_by_id == target_user.id:
            db.session.delete(g)
        else:
            part = GamePlayer.query.filter_by(game_id=g.id, user_id=target_user.id).first()
            if part:
                db.session.delete(part)
                if g.status == GameStatus.MATCHED.value:
                    g.status = "Open"
                    g.table_id = None

    reg_tournaments = Tournament.query.filter_by(club_id=club.id, status="Registration").all()
    for t in reg_tournaments:
        tp = TournamentParticipant.query.filter_by(tournament_id=t.id, user_id=target_user.id).first()
        if tp:
            db.session.delete(tp)

    db.session.commit()
    return jsonify({"msg": f"Hausverbot (Store-Ban) für '{target_user.display_name}' im Club '{club.name}' aktiviert."}), 201


@clubs_bp.route("/api/clubs/<string:club_id>/bans/<string:banned_user_id>", methods=["DELETE"])
@jwt_required()
def unban_user_from_club(club_id, banned_user_id):
    actor_id = get_jwt_identity()
    if not is_club_keymaster(actor_id, club_id):
        return jsonify({"msg": "Keine Berechtigung."}), 403

    ban = ClubBan.query.filter_by(club_id=club_id, user_id=banned_user_id).first()
    if not ban:
        return jsonify({"msg": "Kein aktiver Ban für diesen Benutzer gefunden."}), 404

    db.session.delete(ban)
    db.session.commit()
    return jsonify({"msg": "Hausverbot aufgehoben."}), 200


# ==========================================
# 6. CLUB EVENTS & SHOWCASE PICTURES
# ==========================================

@clubs_bp.route("/api/clubs/<string:club_id>/events", methods=["GET", "POST"])
@jwt_required()
def manage_club_events(club_id):
    user_id = get_jwt_identity()
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"msg": "Club nicht gefunden."}), 404

    if request.method == "GET":
        events = club.events.order_by(Event.start_time.asc()).all()
        return jsonify([
            {
                "id": e.id,
                "title": e.title,
                "club_id": e.club_id,
                "start_time": e.start_time.isoformat() if e.start_time else None,
                "description": e.description,
                "attendees_count": e.attendees.count(),
                "attendees": [
                    {"id": a.id, "display_name": a.display_name}
                    for a in e.attendees.all()
                ],
            }
            for e in events
        ]), 200

    if not can_manage_club_events(user_id, club_id):
        return jsonify({"msg": "Keine Berechtigung zum Erstellen von Events."}), 403

    data = request.get_json() or {}
    title = (data.get("title") or "").strip()
    start_time_str = data.get("start_time")
    description = (data.get("description") or "").strip()

    if not title or not start_time_str:
        return jsonify({"msg": "Titel und Startzeit sind erforderlich."}), 400

    try:
        start_time = datetime.fromisoformat(start_time_str)
    except ValueError:
        return jsonify({"msg": "Ungültiges Datumsformat."}), 400

    new_event = Event(
        club_id=club.id,
        title=title,
        start_time=start_time,
        description=description,
    )
    db.session.add(new_event)
    db.session.commit()
    return jsonify({"msg": "Club-Event erfolgreich erstellt!", "id": new_event.id}), 201


@clubs_bp.route("/api/clubs/<string:club_id>/events/<string:event_id>", methods=["DELETE"])
@jwt_required()
def delete_club_event(club_id, event_id):
    user_id = get_jwt_identity()
    if not can_manage_club_events(user_id, club_id):
        return jsonify({"msg": "Keine Berechtigung."}), 403

    ev = db.session.get(Event, event_id)
    if not ev or ev.club_id != club_id:
        return jsonify({"msg": "Event nicht gefunden."}), 404

    db.session.delete(ev)
    db.session.commit()
    return jsonify({"msg": "Event gelöscht."}), 200


@clubs_bp.route("/api/clubs/<string:club_id>/pictures", methods=["GET", "POST"])
@limiter.limit("20 per minute", methods=["POST"])
@jwt_required()
def manage_club_pictures(club_id):
    user_id = get_jwt_identity()
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"msg": "Club nicht gefunden."}), 404

    if request.method == "GET":
        pics = club.pictures.order_by(ClubPicture.created_at.desc()).all()
        return jsonify([
            {
                "id": p.id,
                "club_id": p.club_id,
                "gallery_name": p.gallery_name or "IMPRESSIONEN // GALERIE",
                "title": p.title or "",
                "s3_key": p.s3_key,
                "url": p.url,
                "created_at": p.created_at.isoformat() if p.created_at else None,
            }
            for p in pics
        ]), 200

    if not is_club_keymaster(user_id, club_id):
        return jsonify({"msg": "Nur der Club-Besitzer oder ein Keymaster kann Club-Bilder hochladen."}), 403

    if "file" not in request.files:
        return jsonify({"msg": "Keine Bilddatei übermittelt."}), 400

    file = request.files["file"]
    content_type = (file.mimetype or "").lower()
    if content_type not in ALLOWED_IMAGE_MIMES:
        return jsonify({"msg": "Nur PNG, JPG, WEBP oder GIF erlaubt."}), 400

    title = (request.form.get("title") or "").strip()[:120]
    gallery_name = (request.form.get("gallery_name") or "").strip()[:120] or "IMPRESSIONEN // GALERIE"

    max_galleries = int(club.tier_limits.get("max_galleries", 1))
    existing_galleries = {
        (p.gallery_name or "IMPRESSIONEN // GALERIE")
        for p in club.pictures.all()
    }
    if gallery_name not in existing_galleries and len(existing_galleries) >= max_galleries:
        return jsonify({
            "msg": f"Dein aktuelles Tier ({club.tier_limits.get('name', club.tier)}) erlaubt maximal {max_galleries} Galerie(n)."
        }), 403

    ext = ALLOWED_IMAGE_MIMES[content_type]
    token_hex = secrets.token_hex(6)
    object_key = f"clubs/{club.id}/gallery/{token_hex}.{ext}"

    s3_url, upload_err = upload_stream_to_s3(
        file.stream, object_key, content_type=content_type, max_bytes=8 * 1024 * 1024
    )
    if upload_err == "too_large":
        return jsonify({"msg": "Bild darf maximal 8 MB groß sein."}), 400
    if not s3_url:
        return jsonify({"msg": "S3-Upload fehlgeschlagen."}), 500

    pic = ClubPicture(
        club_id=club.id,
        uploaded_by_id=user_id,
        gallery_name=gallery_name,
        title=title or None,
        s3_key=object_key,
        url=s3_url,
    )
    db.session.add(pic)
    db.session.commit()

    return jsonify({
        "msg": "Club-Bild erfolgreich hochgeladen!",
        "picture": {
            "id": pic.id,
            "club_id": pic.club_id,
            "gallery_name": pic.gallery_name,
            "title": pic.title or "",
            "s3_key": pic.s3_key,
            "url": pic.url,
            "created_at": pic.created_at.isoformat() if pic.created_at else None,
        },
    }), 201


@clubs_bp.route("/api/clubs/<string:club_id>/pictures/<string:picture_id>", methods=["DELETE"])
@jwt_required()
def delete_club_picture(club_id, picture_id):
    user_id = get_jwt_identity()
    if not is_club_keymaster(user_id, club_id):
        return jsonify({"msg": "Keine Berechtigung."}), 403

    pic = db.session.get(ClubPicture, picture_id)
    if not pic or pic.club_id != club_id:
        return jsonify({"msg": "Bild nicht gefunden."}), 404

    db.session.delete(pic)
    db.session.commit()
    return jsonify({"msg": "Bild entfernt."}), 200


# ==========================================
# 7. CLUB LOGO UPLOAD & PLAYER MEMBERSHIP / JOIN REQUESTS
# ==========================================

@clubs_bp.route("/api/clubs/<string:club_id>/logo", methods=["POST"])
@limiter.limit("10 per minute")
@jwt_required()
def upload_club_logo(club_id):
    user_id = get_jwt_identity()
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"msg": "Club nicht gefunden."}), 404
    if not is_club_owner(user_id, club_id):
        return jsonify({"msg": "Nur der Club-Besitzer kann das Store-Logo hochladen."}), 403

    if not club.tier_limits.get("can_edit_logo_and_description", True):
        return jsonify({
            "msg": "Ein eigenes Store-Logo ist in deinem Tier nicht verfügbar."
        }), 403

    if "file" not in request.files:
        return jsonify({"msg": "Keine Bilddatei übermittelt."}), 400

    file = request.files["file"]
    content_type = (file.mimetype or "").lower()
    if content_type not in ALLOWED_IMAGE_MIMES:
        return jsonify({"msg": "Nur PNG, JPG, WEBP oder GIF erlaubt."}), 400

    ext = ALLOWED_IMAGE_MIMES[content_type]
    token_hex = secrets.token_hex(6)
    object_key = f"clubs/{club.id}/logo/{token_hex}.{ext}"

    s3_url, upload_err = upload_stream_to_s3(
        file.stream, object_key, content_type=content_type, max_bytes=5 * 1024 * 1024
    )
    if upload_err == "too_large":
        return jsonify({"msg": "Logo darf maximal 5 MB groß sein."}), 400
    if not s3_url:
        return jsonify({"msg": "S3-Upload fehlgeschlagen."}), 500

    club.logo_url = s3_url
    merged_theme = dict(club.theme_config or {})
    merged_theme["logo_url"] = s3_url
    club.theme_config = merged_theme
    db.session.commit()

    return jsonify({
        "msg": "Store-Logo erfolgreich hochgeladen!",
        "logo_url": s3_url,
    }), 200


@clubs_bp.route("/api/clubs/<string:slug_or_id>/join", methods=["POST", "DELETE"])
@jwt_required()
def player_join_or_leave_club(slug_or_id):
    user_id = get_jwt_identity()
    club = Club.query.filter_by(slug=slug_or_id).first()
    if not club:
        try:
            uuid.UUID(str(slug_or_id))
            club = db.session.get(Club, slug_or_id)
        except ValueError:
            club = None

    if not club:
        return jsonify({"msg": "Club nicht gefunden."}), 404

    if is_banned_from_club(user_id, club.id):
        return jsonify({"msg": "Du hast Hausverbot in diesem Club."}), 403

    existing = ClubMember.query.filter_by(club_id=club.id, user_id=user_id).first()

    if request.method == "DELETE":
        if not existing:
            return jsonify({"msg": "Du bist nicht mit diesem Club verknüpft."}), 404
        db.session.delete(existing)
        db.session.commit()
        return jsonify({"msg": "Mitgliedschaft / Zuordnung beendet.", "membership_status": None}), 200

    if existing:
        return jsonify({
            "msg": "Anfrage oder Mitgliedschaft besteht bereits.",
            "membership_status": existing.status,
        }), 200

    requires_approval = (club.tier == LicenseTier.OUTPOST.value) or bool(club.is_private)
    initial_status = MembershipStatus.PENDING.value if requires_approval else MembershipStatus.APPROVED.value

    mem = ClubMember(
        club_id=club.id,
        user_id=user_id,
        status=initial_status,
    )
    db.session.add(mem)
    db.session.commit()

    msg = (
        "Beitrittsanfrage gesendet! Ein Admin oder Keymaster muss deine Anfrage bestätigen."
        if initial_status == MembershipStatus.PENDING.value
        else f"Du bist jetzt mit '{club.name}' verknüpft!"
    )
    return jsonify({"msg": msg, "membership_status": initial_status}), 201


@clubs_bp.route("/api/clubs/<string:club_id>/members", methods=["GET"])
@jwt_required()
def get_club_members_and_requests(club_id):
    user_id = get_jwt_identity()
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"msg": "Club nicht gefunden."}), 404

    if not is_club_keymaster(user_id, club_id) and not ClubEmployee.query.filter_by(
        club_id=club_id, user_id=user_id
    ).first():
        return jsonify({"msg": "Zugriff verweigert."}), 403

    members = club.members.order_by(ClubMember.created_at.desc()).all()
    return jsonify([
        {
            "id": m.id,
            "user_id": m.user_id,
            "display_name": m.user.display_name if m.user else "Unbekannt",
            "email": m.user.email if m.user else None,
            "discord_account": m.user.discord_account if m.user else None,
            "status": m.status,
            "created_at": m.created_at.isoformat() if m.created_at else None,
        }
        for m in members
    ]), 200


@clubs_bp.route("/api/clubs/<string:club_id>/members/<string:member_id>", methods=["PUT", "DELETE"])
@jwt_required()
def manage_club_member_request(club_id, member_id):
    user_id = get_jwt_identity()
    if not is_club_keymaster(user_id, club_id):
        return jsonify({"msg": "Nur der Club-Besitzer oder ein Keymaster kann Beitrittsanfragen bestätigen."}), 403

    mem = db.session.get(ClubMember, member_id)
    if not mem or mem.club_id != club_id:
        return jsonify({"msg": "Mitglieds-Eintrag nicht gefunden."}), 404

    if request.method == "DELETE":
        db.session.delete(mem)
        db.session.commit()
        return jsonify({"msg": "Mitglied / Anfrage entfernt."}), 200

    data = request.get_json() or {}
    new_status = data.get("status", MembershipStatus.APPROVED.value)
    mem.status = new_status
    db.session.commit()
    return jsonify({"msg": "Mitgliedsstatus aktualisiert!", "status": mem.status}), 200


# ==============================================================================
# STAFF PORTAL & TIME-OFF REQUESTS
# ==============================================================================
VALID_TIME_OFF_TYPES = {"vacation", "sick", "personal", "other"}
VALID_TIME_OFF_REVIEW_STATUSES = {"approved", "rejected"}


def _serialize_time_off(req: ClubEmployeeTimeOffRequest) -> dict:
    days = max(1, (req.end_date - req.start_date).days + 1)
    return {
        "id": req.id,
        "club_id": req.club_id,
        "club_name": req.club.name if req.club else "",
        "club_slug": req.club.slug if req.club else "",
        "employee_id": req.employee_id,
        "employee_name": req.employee.user.display_name if (req.employee and req.employee.user) else "",
        "employee_role": req.employee.role_title if req.employee else "",
        "start_date": req.start_date.isoformat(),
        "end_date": req.end_date.isoformat(),
        "days": days,
        "request_type": req.request_type,
        "reason": req.reason,
        "status": req.status,
        "reviewer_name": req.reviewer.display_name if req.reviewer else None,
        "reviewer_note": req.reviewer_note,
        "created_at": req.created_at.isoformat() if req.created_at else None,
    }


@clubs_bp.route("/api/staff/overview", methods=["GET"])
@jwt_required()
def get_staff_overview():
    """Returns the logged-in employee's employments, shifts, colleague shifts, and time-off requests."""
    user_id = get_jwt_identity()
    employments = (
        ClubEmployee.query.filter_by(user_id=user_id)
        .order_by(ClubEmployee.created_at.asc())
        .all()
    )

    if not employments:
        return jsonify({
            "employments": [],
            "shifts": [],
            "colleague_shifts": [],
            "time_off_requests": [],
        }), 200

    now = datetime.utcnow()
    week_start = (now - timedelta(days=now.weekday())).replace(hour=0, minute=0, second=0, microsecond=0)
    week_end = week_start + timedelta(days=7)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    next_month = (month_start + timedelta(days=32)).replace(day=1)

    emp_ids = [e.id for e in employments]
    club_ids = list({e.club_id for e in employments})

    # Compute weekly and monthly scheduled hours per employment
    month_shifts = ClubEmployeeShift.query.filter(
        ClubEmployeeShift.employee_id.in_(emp_ids),
        ClubEmployeeShift.start_time >= min(week_start, month_start),
        ClubEmployeeShift.start_time < max(week_end, next_month),
    ).all()

    hours_week_by_emp: dict[str, float] = {eid: 0.0 for eid in emp_ids}
    hours_month_by_emp: dict[str, float] = {eid: 0.0 for eid in emp_ids}
    for s in month_shifts:
        dur = max(0.0, (s.end_time - s.start_time).total_seconds() / 3600.0)
        if week_start <= s.start_time < week_end:
            hours_week_by_emp[s.employee_id] = hours_week_by_emp.get(s.employee_id, 0.0) + dur
        if month_start <= s.start_time < next_month:
            hours_month_by_emp[s.employee_id] = hours_month_by_emp.get(s.employee_id, 0.0) + dur

    employments_payload = [
        {
            "id": e.id,
            "club_id": e.club_id,
            "club_name": e.club.name if e.club else "",
            "club_slug": e.club.slug if e.club else "",
            "club_logo_url": e.club.logo_url if e.club else None,
            "role_title": e.role_title,
            "weekly_hours": round(float(e.weekly_hours or 0.0), 1),
            "hours_this_week": round(hours_week_by_emp.get(e.id, 0.0), 1),
            "hours_this_month": round(hours_month_by_emp.get(e.id, 0.0), 1),
            "is_keymaster": bool(e.is_keymaster),
            "can_manage_tournaments": bool(e.can_manage_tournaments),
            "can_manage_events": bool(e.can_manage_events),
        }
        for e in employments
    ]

    # My shifts (last 14 days + all upcoming)
    since = now - timedelta(days=14)
    my_shifts = (
        ClubEmployeeShift.query.filter(
            ClubEmployeeShift.employee_id.in_(emp_ids),
            ClubEmployeeShift.end_time >= since,
        )
        .order_by(ClubEmployeeShift.start_time.asc())
        .limit(100)
        .all()
    )

    shifts_payload = [
        {
            "id": s.id,
            "club_id": s.club_id,
            "club_name": s.club.name if s.club else "",
            "club_slug": s.club.slug if s.club else "",
            "employee_id": s.employee_id,
            "role_title": s.employee.role_title if s.employee else "",
            "start_time": s.start_time.isoformat(),
            "end_time": s.end_time.isoformat(),
            "duration_hours": round(max(0.0, (s.end_time - s.start_time).total_seconds() / 3600.0), 2),
            "note": s.note,
            "is_past": s.end_time < now,
        }
        for s in my_shifts
    ]

    # Colleague upcoming shifts (next 14 days) across my clubs for team schedule awareness
    horizon = now + timedelta(days=14)
    team_shifts = (
        ClubEmployeeShift.query.filter(
            ClubEmployeeShift.club_id.in_(club_ids),
            ClubEmployeeShift.end_time >= now,
            ClubEmployeeShift.start_time <= horizon,
        )
        .order_by(ClubEmployeeShift.start_time.asc())
        .limit(120)
        .all()
    )

    colleague_shifts_payload = [
        {
            "id": s.id,
            "club_id": s.club_id,
            "club_name": s.club.name if s.club else "",
            "employee_id": s.employee_id,
            "display_name": s.employee.user.display_name if (s.employee and s.employee.user) else "",
            "role_title": s.employee.role_title if s.employee else "",
            "is_me": s.employee_id in emp_ids,
            "start_time": s.start_time.isoformat(),
            "end_time": s.end_time.isoformat(),
            "note": s.note,
        }
        for s in team_shifts
    ]

    # My time-off requests
    my_requests = (
        ClubEmployeeTimeOffRequest.query.filter(
            ClubEmployeeTimeOffRequest.employee_id.in_(emp_ids)
        )
        .order_by(ClubEmployeeTimeOffRequest.start_date.desc(), ClubEmployeeTimeOffRequest.created_at.desc())
        .limit(60)
        .all()
    )

    return jsonify({
        "employments": employments_payload,
        "shifts": shifts_payload,
        "colleague_shifts": colleague_shifts_payload,
        "time_off_requests": [_serialize_time_off(r) for r in my_requests],
    }), 200


@clubs_bp.route("/api/staff/time-off", methods=["POST"])
@jwt_required()
def create_staff_time_off_request():
    """Allows an employee to submit a time-off request for a club where they are employed."""
    user_id = get_jwt_identity()
    data = request.get_json() or {}

    club_id = (data.get("club_id") or "").strip()
    if not club_id:
        return jsonify({"msg": "Club ID is required."}), 400

    emp = ClubEmployee.query.filter_by(club_id=club_id, user_id=user_id).first()
    if not emp:
        return jsonify({"msg": "Not employed at this club."}), 403

    try:
        start_d = date.fromisoformat(str(data.get("start_date", "")).strip()[:10])
        end_d = date.fromisoformat(str(data.get("end_date", "")).strip()[:10])
    except ValueError:
        return jsonify({"msg": "Invalid start or end date."}), 400

    if end_d < start_d:
        return jsonify({"msg": "End date cannot be before start date."}), 400

    request_type = str(data.get("request_type") or "vacation").strip().lower()
    if request_type not in VALID_TIME_OFF_TYPES:
        request_type = "other"

    reason = (data.get("reason") or "").strip()[:500] or None

    overlap = ClubEmployeeTimeOffRequest.query.filter(
        ClubEmployeeTimeOffRequest.employee_id == emp.id,
        ClubEmployeeTimeOffRequest.status.in_(["pending", "approved"]),
        ClubEmployeeTimeOffRequest.start_date <= end_d,
        ClubEmployeeTimeOffRequest.end_date >= start_d,
    ).first()
    if overlap:
        return jsonify({"msg": "An overlapping time-off request already exists for these dates."}), 409

    req = ClubEmployeeTimeOffRequest(
        club_id=club_id,
        employee_id=emp.id,
        start_date=start_d,
        end_date=end_d,
        request_type=request_type,
        reason=reason,
        status="pending",
    )
    db.session.add(req)
    db.session.commit()

    return jsonify(_serialize_time_off(req)), 201


@clubs_bp.route("/api/staff/time-off/<string:request_id>", methods=["DELETE"])
@jwt_required()
def cancel_staff_time_off_request(request_id):
    """Allows an employee to cancel their own pending time-off request."""
    user_id = get_jwt_identity()
    req = db.session.get(ClubEmployeeTimeOffRequest, request_id)
    if not req:
        return jsonify({"msg": "Time-off request not found."}), 404

    if not req.employee or req.employee.user_id != user_id:
        return jsonify({"msg": "Access denied."}), 403

    if req.status != "pending":
        return jsonify({"msg": "Only pending requests can be cancelled."}), 400

    req.status = "cancelled"
    db.session.commit()
    return jsonify(_serialize_time_off(req)), 200


@clubs_bp.route("/api/clubs/<string:club_id>/time-off", methods=["GET"])
@jwt_required()
def list_club_time_off_requests(club_id):
    """Lists all employee time-off requests for a club (owner or keymaster)."""
    user_id = get_jwt_identity()
    if not is_club_keymaster(user_id, club_id):
        return jsonify({"msg": "Access denied."}), 403

    requests_list = (
        ClubEmployeeTimeOffRequest.query.filter_by(club_id=club_id)
        .order_by(ClubEmployeeTimeOffRequest.created_at.desc())
        .limit(100)
        .all()
    )
    return jsonify([_serialize_time_off(r) for r in requests_list]), 200


@clubs_bp.route("/api/clubs/<string:club_id>/time-off/<string:request_id>", methods=["PATCH"])
@jwt_required()
def review_club_time_off_request(club_id, request_id):
    """Allows a club owner to approve or reject an employee time-off request."""
    user_id = get_jwt_identity()
    if not is_club_owner(user_id, club_id):
        return jsonify({"msg": "Only the club owner can review time-off requests."}), 403

    req = db.session.get(ClubEmployeeTimeOffRequest, request_id)
    if not req or req.club_id != club_id:
        return jsonify({"msg": "Time-off request not found."}), 404

    data = request.get_json() or {}
    new_status = str(data.get("status") or "").strip().lower()
    if new_status not in VALID_TIME_OFF_REVIEW_STATUSES:
        return jsonify({"msg": "Status must be 'approved' or 'rejected'."}), 400

    req.status = new_status
    req.reviewer_id = user_id
    req.reviewer_note = (data.get("reviewer_note") or "").strip()[:300] or None
    db.session.commit()

    return jsonify(_serialize_time_off(req)), 200


# ==========================================
# SHAREABLE QR CODES & PRINTABLE A4 POSTERS (STORE, TOURNAMENTS, CAMPAIGNS)
# ==========================================

def _resolve_qr_entity(kind: str, target: str, locale: str):
    """Resolve and validate a verified GameTableSync entity for QR & poster generation."""
    norm_kind = (kind or "").strip().lower()
    norm_target = (target or "").strip()
    norm_locale = (locale or "de").strip().lower()
    if norm_locale not in ("de", "en", "fr", "pl"):
        norm_locale = "de"

    if norm_kind not in ("store", "tournament", "campaign") or not norm_target:
        return None, (jsonify({"msg": "Ungültige QR-Code-Anfrage."}), 400)

    def _as_uuid_str(val: str) -> str | None:
        try:
            return str(uuid.UUID(val))
        except (ValueError, TypeError):
            return None

    base_url = get_frontend_url() or request.host_url.rstrip("/")

    categories: list[str] = []

    if norm_kind == "store":
        club = Club.query.filter_by(slug=norm_target).first()
        if not club:
            target_uuid = _as_uuid_str(norm_target)
            club = db.session.get(Club, target_uuid) if target_uuid else None
        if not club:
            return None, (jsonify({"msg": "Store oder Club nicht gefunden."}), 404)
        title = club.name
        store_name = club.name
        headline = None
        subtitle = None if getattr(club, "is_virtual", False) else (club.address_city or None)
        safe_slug = club.slug
        path = f"/{norm_locale}/s/{club.slug}"
        raw_cats = [str(c).strip().lower() for c in (club.categories or []) if c]
        if not raw_cats:
            active_tables = club.tables.filter_by(is_active=True).all()
            if any(t.supports_wargaming for t in active_tables):
                raw_cats.append(ClubCategory.WARGAMING.value)
            if any(t.supports_tcg for t in active_tables):
                raw_cats.append(ClubCategory.TCG.value)
            if any(t.supports_rpg for t in active_tables):
                raw_cats.append(ClubCategory.RPG.value)
        categories = [
            cat.value
            for cat in (ClubCategory.WARGAMING, ClubCategory.TCG, ClubCategory.RPG)
            if cat.value in raw_cats
        ]
    elif norm_kind == "tournament":
        target_uuid = _as_uuid_str(norm_target)
        tourney = db.session.get(Tournament, target_uuid) if target_uuid else None
        if not tourney:
            return None, (jsonify({"msg": "Turnier nicht gefunden."}), 404)
        host_club = db.session.get(Club, tourney.club_id) if tourney.club_id else None
        title = tourney.name
        headline = tourney.name
        store_name = host_club.name if host_club else tourney.name
        subtitle_parts = [p for p in (tourney.system, tourney.format_type) if p]
        subtitle = " · ".join(subtitle_parts) or None
        safe_slug = slugify(tourney.name) or tourney.id[:8]
        path = f"/{norm_locale}/tournaments/{tourney.id}"
    else:
        target_uuid = _as_uuid_str(norm_target)
        campaign = db.session.get(Campaign, target_uuid) if target_uuid else None
        if not campaign:
            return None, (jsonify({"msg": "Kampagne nicht gefunden."}), 404)
        host_club = db.session.get(Club, campaign.club_id) if campaign.club_id else None
        title = campaign.name
        headline = campaign.name
        store_name = host_club.name if host_club else campaign.name
        subtitle_parts = [p for p in (campaign.system, campaign.campaign_type) if p]
        subtitle = " · ".join(subtitle_parts) or None
        safe_slug = slugify(campaign.name) or campaign.id[:8]
        path = f"/{norm_locale}/campaigns/{campaign.id}"

    return {
        "kind": norm_kind,
        "target": norm_target,
        "locale": norm_locale,
        "title": title,
        "store_name": store_name,
        "headline": headline,
        "subtitle": subtitle,
        "categories": categories,
        "safe_slug": safe_slug,
        "url": f"{base_url}{path}",
    }, None


@clubs_bp.route("/api/qr", methods=["GET"])
@limiter.limit("60 per minute")
def generate_entity_qr_code():
    """
    Generates a crisp vector SVG QR code strictly for verified GameTableSync entities:
    - kind=store      -> /{locale}/s/{club.slug}
    - kind=tournament -> /{locale}/tournaments/{tournament.id}
    - kind=campaign   -> /{locale}/campaigns/{campaign.id}
    """
    entity, err = _resolve_qr_entity(
        request.args.get("kind") or "",
        request.args.get("target") or "",
        request.args.get("locale") or "de",
    )
    if err:
        return err

    filename_base = f"gts-{entity['kind']}-{entity['safe_slug']}"

    if (request.args.get("download") or "").strip().lower() == "svg":
        svg_bytes = generate_qr_svg_bytes(entity["url"], box_size=10, border=3, embed_logo=True)
        return Response(
            svg_bytes,
            mimetype="image/svg+xml",
            headers={
                "Content-Disposition": f'attachment; filename="{filename_base}.svg"',
                "Cache-Control": "public, max-age=300",
            },
        )

    svg_data_uri = generate_qr_svg_data_uri(entity["url"], embed_logo=True)
    return jsonify({
        "kind": entity["kind"],
        "title": entity["title"],
        "url": entity["url"],
        "filename": filename_base,
        "svg_data_uri": svg_data_uri,
    }), 200


@clubs_bp.route("/api/qr/poster", methods=["GET"])
@limiter.limit("60 per minute")
def generate_entity_poster():
    """
    Generates a print-ready A4 vector poster (GTS logo & wordmark at top,
    branded QR code in center, Store/Club name at bottom, dark-mode app
    tactical grid background by default).

    Query params:
      - kind: store | tournament | campaign
      - target: club slug/id, tournament id, or campaign id
      - locale: de | en | fr | pl
      - theme: dark (default — exact GTS dark-mode grid) | light
      - format: json (default) | svg | html
    """
    entity, err = _resolve_qr_entity(
        request.args.get("kind") or "",
        request.args.get("target") or "",
        request.args.get("locale") or "de",
    )
    if err:
        return err

    theme = (request.args.get("theme") or "dark").strip().lower()
    if theme not in ("dark", "light"):
        theme = "dark"
    alt_theme = "light" if theme == "dark" else "dark"

    fmt = (request.args.get("format") or "json").strip().lower()
    if (request.args.get("download") or "").strip().lower() == "svg":
        fmt = "svg"
    if fmt not in ("json", "svg", "html"):
        fmt = "json"

    filename_base = f"gts-poster-{entity['kind']}-{entity['safe_slug']}-{theme}"

    base_params = {
        "kind": entity["kind"],
        "target": entity["target"],
        "locale": entity["locale"],
        "theme": theme,
    }
    download_svg_url = f"/api/qr/poster?{urlencode({**base_params, 'format': 'svg'})}"
    print_html_url = f"/api/qr/poster?{urlencode({**base_params, 'format': 'html'})}"
    alt_html_url = f"/api/qr/poster?{urlencode({**base_params, 'theme': alt_theme, 'format': 'html'})}"

    if fmt == "svg":
        svg_bytes = generate_poster_svg_bytes(
            entity["url"],
            entity["store_name"],
            kind=entity["kind"],
            headline=entity["headline"],
            subtitle=entity["subtitle"],
            categories=entity["categories"],
            locale=entity["locale"],
            theme=theme,
        )
        return Response(
            svg_bytes,
            mimetype="image/svg+xml",
            headers={
                "Content-Disposition": f'attachment; filename="{filename_base}.svg"',
                "Cache-Control": "public, max-age=300",
            },
        )

    if fmt == "html":
        svg_bytes = generate_poster_svg_bytes(
            entity["url"],
            entity["store_name"],
            kind=entity["kind"],
            headline=entity["headline"],
            subtitle=entity["subtitle"],
            categories=entity["categories"],
            locale=entity["locale"],
            theme=theme,
        )
        html_doc = generate_poster_html(
            svg_bytes,
            document_title=entity["store_name"],
            locale=entity["locale"],
            theme=theme,
            download_svg_url=download_svg_url,
            alternate_theme_url=alt_html_url,
        )
        return Response(
            html_doc,
            mimetype="text/html; charset=utf-8",
            headers={"Cache-Control": "public, max-age=300"},
        )

    svg_data_uri = generate_poster_svg_data_uri(
        entity["url"],
        entity["store_name"],
        kind=entity["kind"],
        headline=entity["headline"],
        subtitle=entity["subtitle"],
        categories=entity["categories"],
        locale=entity["locale"],
        theme=theme,
    )
    return jsonify({
        "kind": entity["kind"],
        "title": entity["title"],
        "store_name": entity["store_name"],
        "headline": entity["headline"],
        "subtitle": entity["subtitle"],
        "categories": entity["categories"],
        "url": entity["url"],
        "filename": filename_base,
        "theme": theme,
        "svg_data_uri": svg_data_uri,
        "download_svg_url": download_svg_url,
        "print_html_url": print_html_url,
    }), 200
