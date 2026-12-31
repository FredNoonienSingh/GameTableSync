import uuid
from datetime import datetime, timedelta
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import func

from extensions import db
from models import (
    GameCategory,
    GameFormat,
    GameStatus,
    User,
    Game,
    GamePlayer,
    GameSystemConfig,
    SystemRestrictionDef,
    SystemRestrictionOption,
    GameRestrictionValue,
    FactionCategory,
    Club,
    ClubTable,
)
from .club import find_available_club_tables
from services.discord import (
    create_game_webhook,
    update_game_webhook,
    delete_game_webhook,
)
from services.leagues import (
    apply_pickup_game_elo,
    recalculate_league_standings,
    sync_game_league_associations,
)
from .utils import (
    log,
    is_app_admin,
    validate_and_resolve_army_list,
    is_banned_from_club,
    get_banned_club_ids,
    get_optional_jwt_user_id,
    is_club_keymaster,
    is_club_only_venue,
    is_approved_club_member_or_staff,
    get_accessible_private_club_ids,
)

games_bp = Blueprint("games", __name__)

_TCG_KEYWORDS = (
    "magic", "mtg", "pokémon", "pokemon", "yu-gi-oh", "yugioh",
    "lorcana", "one piece", "flesh and blood", "star wars: unlimited", "tcg",
)
_RPG_KEYWORDS = (
    "d&d", "dungeons", "pathfinder", "call of cthulhu", "shadowrun",
    "warhammer fantasy roleplay", "vampire", "pen & paper", "rpg",
)

_DEFAULT_SYSTEMS_SEED = [
    {
        "name": "Warhammer 40k",
        "category": "wargaming",
        "uses_points": True,
        "default_points": 2000,
        "uses_army_lists": True,
        "sort_order": 10,
        "restrictions": [
            {
                "key": "mission_pack",
                "label_en": "Mission Pack",
                "label_de": "Missionspaket",
                "field_type": "select",
                "default_value": "Pariah Nexus",
                "is_required": False,
                "sort_order": 1,
                "options": [
                    ("Pariah Nexus", "Pariah Nexus", "Pariah Nexus"),
                    ("Leviathan", "Leviathan", "Leviathan"),
                    ("Only War", "Only War / Open Play", "Only War / Freies Spiel"),
                    ("Crusade", "Crusade (Narrative)", "Kreuzzug (Narrativ)"),
                ],
            },
            {
                "key": "legends_allowed",
                "label_en": "Warhammer Legends Allowed",
                "label_de": "Warhammer Legends erlaubt",
                "field_type": "boolean",
                "default_value": "false",
                "is_required": False,
                "sort_order": 2,
                "options": [],
            },
        ],
    },
    {
        "name": "Horus Heresy (30k)",
        "category": "wargaming",
        "uses_points": True,
        "default_points": 3000,
        "uses_army_lists": True,
        "sort_order": 20,
        "restrictions": [
            {
                "key": "primarchs_allowed",
                "label_en": "Primarchs Allowed",
                "label_de": "Primarchen erlaubt",
                "field_type": "boolean",
                "default_value": "true",
                "is_required": False,
                "sort_order": 1,
                "options": [],
            },
        ],
    },
    {
        "name": "Age of Sigmar",
        "category": "wargaming",
        "uses_points": True,
        "default_points": 2000,
        "uses_army_lists": True,
        "sort_order": 30,
        "restrictions": [
            {
                "key": "ghb_season",
                "label_en": "General's Handbook",
                "label_de": "General's Handbook",
                "field_type": "select",
                "default_value": "Current Season",
                "is_required": False,
                "sort_order": 1,
                "options": [
                    ("Current Season", "Current Season", "Aktuelle Saison"),
                    ("Spearhead", "Spearhead", "Spearhead"),
                    ("Path to Glory", "Path to Glory", "Pfad des Ruhms"),
                ],
            },
        ],
    },
    {
        "name": "Kill Team",
        "category": "wargaming",
        "uses_points": False,
        "default_points": None,
        "uses_army_lists": True,
        "sort_order": 40,
        "restrictions": [
            {
                "key": "killzone_type",
                "label_en": "Killzone",
                "label_de": "Killzone",
                "field_type": "select",
                "default_value": "Open Board",
                "is_required": False,
                "sort_order": 1,
                "options": [
                    ("Open Board", "Open Board (Volkus / Bheta-Decima)", "Offenes Spielfeld (Volkus / Bheta-Decima)"),
                    ("Close Quarters", "Close Quarters (Gallowdark)", "Enge Räume (Gallowdark)"),
                ],
            },
        ],
    },
    {
        "name": "Trench Crusade",
        "category": "wargaming",
        "uses_points": True,
        "default_points": 700,
        "uses_army_lists": True,
        "sort_order": 50,
        "restrictions": [],
    },
    {
        "name": "The Old World",
        "category": "wargaming",
        "uses_points": True,
        "default_points": 2000,
        "uses_army_lists": True,
        "sort_order": 60,
        "restrictions": [],
    },
    {
        "name": "Necromunda",
        "category": "wargaming",
        "uses_points": True,
        "default_points": 1000,
        "uses_army_lists": True,
        "sort_order": 65,
        "restrictions": [],
    },
    {
        "name": "Blood Bowl",
        "category": "wargaming",
        "uses_points": True,
        "default_points": 1000,
        "uses_army_lists": False,
        "sort_order": 70,
        "restrictions": [],
    },
    {
        "name": "Bolt Action",
        "category": "wargaming",
        "uses_points": True,
        "default_points": 1000,
        "uses_army_lists": True,
        "sort_order": 75,
        "restrictions": [],
    },
    {
        "name": "Star Wars: Legion",
        "category": "wargaming",
        "uses_points": True,
        "default_points": 800,
        "uses_army_lists": True,
        "sort_order": 80,
        "restrictions": [],
    },
    {
        "name": "Marvel Crisis Protocol",
        "category": "wargaming",
        "uses_points": True,
        "default_points": 20,
        "uses_army_lists": False,
        "sort_order": 85,
        "restrictions": [],
    },
    {
        "name": "Yu-Gi-Oh!",
        "category": "tcg",
        "uses_points": False,
        "default_points": None,
        "uses_army_lists": False,
        "sort_order": 110,
        "restrictions": [
            {
                "key": "use_banlist",
                "label_en": "Official Banlist Active",
                "label_de": "Offizielle Banlist aktiv",
                "field_type": "boolean",
                "default_value": "true",
                "is_required": True,
                "sort_order": 1,
                "options": [],
            },
            {
                "key": "banlist_format",
                "label_en": "Format",
                "label_de": "Format",
                "field_type": "select",
                "default_value": "Advanced",
                "is_required": True,
                "sort_order": 2,
                "options": [
                    ("Advanced", "Advanced (Current Banlist)", "Advanced (Aktuelle Banlist)"),
                    ("Goat", "Goat Format", "Goat Format"),
                    ("Edison", "Edison Format", "Edison Format"),
                    ("Traditional", "Traditional", "Traditional"),
                ],
            },
        ],
    },
    {
        "name": "Magic: The Gathering",
        "category": "tcg",
        "uses_points": False,
        "default_points": None,
        "uses_army_lists": False,
        "sort_order": 120,
        "restrictions": [
            {
                "key": "mtg_format",
                "label_en": "Format",
                "label_de": "Format",
                "field_type": "select",
                "default_value": "Commander",
                "is_required": True,
                "sort_order": 1,
                "options": [
                    ("Commander", "Commander (EDH)", "Commander (EDH)"),
                    ("Modern", "Modern", "Modern"),
                    ("Standard", "Standard", "Standard"),
                    ("Pioneer", "Pioneer", "Pioneer"),
                    ("Legacy", "Legacy", "Legacy"),
                    ("Pauper", "Pauper", "Pauper"),
                ],
            },
            {
                "key": "use_banlist",
                "label_en": "Official Banlist Active",
                "label_de": "Offizielle Banlist aktiv",
                "field_type": "boolean",
                "default_value": "true",
                "is_required": False,
                "sort_order": 2,
                "options": [],
            },
            {
                "key": "allow_proxies",
                "label_en": "Proxies Allowed",
                "label_de": "Proxies erlaubt",
                "field_type": "boolean",
                "default_value": "false",
                "is_required": False,
                "sort_order": 3,
                "options": [],
            },
        ],
    },
    {
        "name": "Pokémon TCG",
        "category": "tcg",
        "uses_points": False,
        "default_points": None,
        "uses_army_lists": False,
        "sort_order": 130,
        "restrictions": [
            {
                "key": "pkmn_format",
                "label_en": "Format",
                "label_de": "Format",
                "field_type": "select",
                "default_value": "Standard",
                "is_required": True,
                "sort_order": 1,
                "options": [
                    ("Standard", "Standard", "Standard"),
                    ("Expanded", "Expanded", "Expanded"),
                    ("GLC", "Gym Leader Challenge (GLC)", "Gym Leader Challenge (GLC)"),
                ],
            },
            {
                "key": "use_banlist",
                "label_en": "Official Banlist Active",
                "label_de": "Offizielle Banlist aktiv",
                "field_type": "boolean",
                "default_value": "true",
                "is_required": False,
                "sort_order": 2,
                "options": [],
            },
        ],
    },
    {
        "name": "One Piece Card Game",
        "category": "tcg",
        "uses_points": False,
        "default_points": None,
        "uses_army_lists": False,
        "sort_order": 140,
        "restrictions": [
            {
                "key": "use_banlist",
                "label_en": "Official Banlist Active",
                "label_de": "Offizielle Banlist aktiv",
                "field_type": "boolean",
                "default_value": "true",
                "is_required": False,
                "sort_order": 1,
                "options": [],
            },
        ],
    },
    {
        "name": "Disney Lorcana",
        "category": "tcg",
        "uses_points": False,
        "default_points": None,
        "uses_army_lists": False,
        "sort_order": 150,
        "restrictions": [],
    },
    {
        "name": "Flesh and Blood",
        "category": "tcg",
        "uses_points": False,
        "default_points": None,
        "uses_army_lists": False,
        "sort_order": 160,
        "restrictions": [],
    },
    {
        "name": "Star Wars: Unlimited",
        "category": "tcg",
        "uses_points": False,
        "default_points": None,
        "uses_army_lists": False,
        "sort_order": 170,
        "restrictions": [],
    },
    {
        "name": "Dungeons & Dragons 5e",
        "category": "rpg",
        "uses_points": False,
        "default_points": None,
        "uses_army_lists": False,
        "sort_order": 210,
        "restrictions": [
            {
                "key": "starting_level",
                "label_en": "Character Level",
                "label_de": "Charakter-Level",
                "field_type": "number",
                "default_value": "3",
                "is_required": False,
                "sort_order": 1,
                "options": [],
            },
            {
                "key": "allow_homebrew",
                "label_en": "Homebrew Allowed",
                "label_de": "Homebrew erlaubt",
                "field_type": "boolean",
                "default_value": "false",
                "is_required": False,
                "sort_order": 2,
                "options": [],
            },
        ],
    },
    {
        "name": "Pathfinder 2e",
        "category": "rpg",
        "uses_points": False,
        "default_points": None,
        "uses_army_lists": False,
        "sort_order": 220,
        "restrictions": [
            {
                "key": "starting_level",
                "label_en": "Character Level",
                "label_de": "Charakter-Level",
                "field_type": "number",
                "default_value": "1",
                "is_required": False,
                "sort_order": 1,
                "options": [],
            },
            {
                "key": "free_archetype",
                "label_en": "Free Archetype Rule",
                "label_de": "Free-Archetype-Regel",
                "field_type": "boolean",
                "default_value": "true",
                "is_required": False,
                "sort_order": 2,
                "options": [],
            },
        ],
    },
    {
        "name": "Call of Cthulhu 7e",
        "category": "rpg",
        "uses_points": False,
        "default_points": None,
        "uses_army_lists": False,
        "sort_order": 230,
        "restrictions": [],
    },
    {
        "name": "Das Schwarze Auge",
        "category": "rpg",
        "uses_points": False,
        "default_points": None,
        "uses_army_lists": False,
        "sort_order": 240,
        "restrictions": [],
    },
    {
        "name": "Shadowrun",
        "category": "rpg",
        "uses_points": False,
        "default_points": None,
        "uses_army_lists": False,
        "sort_order": 250,
        "restrictions": [],
    },
    {
        "name": "Cyberpunk RED",
        "category": "rpg",
        "uses_points": False,
        "default_points": None,
        "uses_army_lists": False,
        "sort_order": 260,
        "restrictions": [],
    },
]

_SYSTEMS_SEEDED = False


def _deduplicate_legacy_restrictions() -> None:
    """Idempotently removes legacy duplicate restriction defs (e.g. 'Warhammer Legends erlauben' alongside 'legends_allowed')."""
    try:
        canonical = (
            SystemRestrictionDef.query.filter_by(key="legends_allowed").first()
        )
        if not canonical:
            return
        legacy_dups = (
            SystemRestrictionDef.query.filter(
                SystemRestrictionDef.system_id == canonical.system_id,
                SystemRestrictionDef.id != canonical.id,
                db.or_(
                    SystemRestrictionDef.key.in_(
                        ["allow_legends", "warhammer_legends", "warhammer_legends_erlauben"]
                    ),
                    func.lower(SystemRestrictionDef.label_de) == "warhammer legends erlauben",
                ),
            ).all()
        )
        if not legacy_dups:
            return
        for dup in legacy_dups:
            dup_vals = GameRestrictionValue.query.filter_by(restriction_id=dup.id).all()
            for dv in dup_vals:
                existing = GameRestrictionValue.query.filter_by(
                    game_id=dv.game_id, restriction_id=canonical.id
                ).first()
                if not existing:
                    dv.restriction_id = canonical.id
                else:
                    db.session.delete(dv)
            db.session.delete(dup)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        log(f"WARN [Games]: Could not deduplicate legacy restrictions: {e}")


def _ensure_default_game_systems() -> None:
    """Idempotently ensures all canonical GameSystemConfig, SystemRestrictionDef, and SystemRestrictionOption rows exist."""
    global _SYSTEMS_SEEDED
    if _SYSTEMS_SEEDED:
        return
    try:
        existing_by_name = {
            (c.name or "").strip().lower(): c for c in GameSystemConfig.query.all()
        }
        for s_item in _DEFAULT_SYSTEMS_SEED:
            key = s_item["name"].strip().lower()
            sys_cfg = existing_by_name.get(key)
            if not sys_cfg:
                sys_cfg = GameSystemConfig(
                    name=s_item["name"],
                    category=s_item["category"],
                    uses_points=s_item["uses_points"],
                    default_points=s_item["default_points"],
                    uses_army_lists=s_item["uses_army_lists"],
                    is_active=True,
                    sort_order=s_item["sort_order"],
                )
                db.session.add(sys_cfg)
                db.session.flush()
                existing_by_name[key] = sys_cfg

                for r_item in s_item.get("restrictions", []):
                    r_def = SystemRestrictionDef(
                        system_id=sys_cfg.id,
                        key=r_item["key"],
                        label_en=r_item["label_en"],
                        label_de=r_item["label_de"],
                        field_type=r_item["field_type"],
                        default_value=r_item["default_value"],
                        is_required=r_item["is_required"],
                        sort_order=r_item["sort_order"],
                    )
                    db.session.add(r_def)
                    db.session.flush()

                    for idx, (opt_val, opt_en, opt_de) in enumerate(r_item.get("options", [])):
                        opt = SystemRestrictionOption(
                            restriction_id=r_def.id,
                            value=opt_val,
                            label_en=opt_en,
                            label_de=opt_de,
                            sort_order=idx,
                        )
                        db.session.add(opt)

        db.session.commit()
        _deduplicate_legacy_restrictions()
        _SYSTEMS_SEEDED = True
    except Exception as e:
        db.session.rollback()
        log(f"WARN [Games]: Could not seed default game systems: {e}")


def serialize_system_config(cfg: GameSystemConfig) -> dict:
    return {
        "id": cfg.id,
        "name": cfg.name,
        "category": cfg.category,
        "uses_points": bool(cfg.uses_points),
        "default_points": cfg.default_points,
        "uses_army_lists": bool(cfg.uses_army_lists),
        "is_active": bool(cfg.is_active),
        "sort_order": cfg.sort_order,
        "restrictions": [
            {
                "id": r.id,
                "key": r.key,
                "label": r.label_en,
                "label_en": r.label_en,
                "label_de": r.label_de,
                "field_type": r.field_type,
                "default_value": r.default_value,
                "is_required": bool(r.is_required),
                "sort_order": r.sort_order,
                "options": [
                    {
                        "id": o.id,
                        "value": o.value,
                        "label": o.label_en,
                        "label_en": o.label_en,
                        "label_de": o.label_de,
                        "sort_order": o.sort_order,
                    }
                    for o in (r.options or [])
                ],
            }
            for r in (cfg.restrictions or [])
        ],
    }


def _resolve_required_table_type(system: str | None, explicit_type: str | None = None) -> str:
    """Resolves a valid table category ('wargaming', 'tcg', 'rpg') from explicit input, DB config, or system name."""
    if explicit_type:
        cleaned = str(explicit_type).strip().lower()
        if cleaned == "tabletop":
            return "wargaming"
        if cleaned in {"wargaming", "tcg", "rpg"}:
            return cleaned

    if system:
        cfg = GameSystemConfig.query.filter(
            func.lower(GameSystemConfig.name) == system.strip().lower()
        ).first()
        if cfg and cfg.category in {"wargaming", "tcg", "rpg"}:
            return cfg.category

    s = (system or "").strip().lower()
    if any(k in s for k in _TCG_KEYWORDS):
        return "tcg"
    if any(k in s for k in _RPG_KEYWORDS):
        return "rpg"
    return "wargaming"


def _club_supports_category(club: Club, category: str) -> bool:
    """Checks whether a club/store supports the requested game category via its categories list or active tables."""
    explicit_cats = [
        str(c).strip().lower()
        for c in (club.categories or [])
        if c
    ]
    normalized_cats = [
        "wargaming" if c == "tabletop" else c
        for c in explicit_cats
    ]
    if normalized_cats and category not in normalized_cats:
        return False

    active_tables = [t for t in (club.tables or []) if t.is_active]
    if not active_tables:
        return False

    for t in active_tables:
        if hasattr(t, "supports_category") and t.supports_category(category):
            return True
        if category == "wargaming" and getattr(t, "supports_wargaming", False):
            return True
        if category == "tcg" and getattr(t, "supports_tcg", False):
            return True
        if category == "rpg" and getattr(t, "supports_rpg", False):
            return True
    return False


# ==========================================
# SYSTEM CONFIG & RESTRICTIONS ENDPOINTS
# ==========================================

@games_bp.route("/api/games/systems", methods=["GET"])
def get_game_systems():
    _ensure_default_game_systems()
    include_inactive = request.args.get("include_inactive") == "true" and is_app_admin()
    query = GameSystemConfig.query
    if not include_inactive:
        query = query.filter_by(is_active=True)
    configs = query.order_by(GameSystemConfig.sort_order.asc(), GameSystemConfig.name.asc()).all()
    return jsonify([serialize_system_config(c) for c in configs]), 200


@games_bp.route("/api/admin/game-systems", methods=["POST"])
@jwt_required()
def upsert_game_system():
    """Sudo Admin endpoint to create or update a GameSystemConfig in the DB."""
    if not is_app_admin():
        return jsonify({"msg": "Nur für Sudo-Admins erlaubt."}), 403

    _ensure_default_game_systems()
    data = request.get_json(silent=True) or {}
    sys_id = data.get("id")
    name = (data.get("name") or "").strip()
    category = (data.get("category") or "wargaming").strip().lower()
    if category == "tabletop":
        category = "wargaming"
    if category not in {"wargaming", "tcg", "rpg"}:
        return jsonify({"msg": "Ungültige Kategorie (wargaming, tcg, rpg)."}), 400
    if not name:
        return jsonify({"msg": "Systemname ist erforderlich."}), 400

    uses_points = bool(data.get("uses_points", category == "wargaming"))
    raw_default_pts = data.get("default_points")
    default_points = int(raw_default_pts) if (uses_points and raw_default_pts not in (None, "")) else None
    uses_army_lists = bool(data.get("uses_army_lists", category == "wargaming"))
    is_active = bool(data.get("is_active", True))
    sort_order = int(data.get("sort_order", 100))

    if sys_id:
        cfg = db.session.get(GameSystemConfig, str(sys_id))
        if not cfg:
            return jsonify({"msg": "System nicht gefunden."}), 404
        cfg.name = name
        cfg.category = category
        cfg.uses_points = uses_points
        cfg.default_points = default_points
        cfg.uses_army_lists = uses_army_lists
        cfg.is_active = is_active
        cfg.sort_order = sort_order
    else:
        cfg = GameSystemConfig(
            name=name,
            category=category,
            uses_points=uses_points,
            default_points=default_points,
            uses_army_lists=uses_army_lists,
            is_active=is_active,
            sort_order=sort_order,
        )
        db.session.add(cfg)

    db.session.commit()
    return jsonify({
        "msg": "Spielsystem gespeichert!",
        "system": serialize_system_config(cfg),
    }), 200


@games_bp.route("/api/admin/game-systems/<string:system_id>", methods=["DELETE"])
@jwt_required()
def delete_game_system(system_id):
    if not is_app_admin():
        return jsonify({"msg": "Nur für Sudo-Admins erlaubt."}), 403
    cfg = db.session.get(GameSystemConfig, system_id)
    if not cfg:
        return jsonify({"msg": "System nicht gefunden."}), 404
    db.session.delete(cfg)
    db.session.commit()
    return jsonify({"msg": "Spielsystem gelöscht."}), 200


@games_bp.route("/api/admin/game-systems/<string:system_id>/restrictions", methods=["POST"])
@jwt_required()
def upsert_system_restriction(system_id):
    """Sudo Admin endpoint to create or update a relational SystemRestrictionDef and its options."""
    if not is_app_admin():
        return jsonify({"msg": "Nur für Sudo-Admins erlaubt."}), 403

    cfg = db.session.get(GameSystemConfig, system_id)
    if not cfg:
        return jsonify({"msg": "System nicht gefunden."}), 404

    data = request.get_json(silent=True) or {}
    res_id = data.get("id")
    key = (data.get("key") or "").strip().lower().replace(" ", "_")
    label_en = (data.get("label_en") or data.get("label") or "").strip()
    label_de = (data.get("label_de") or label_en).strip()
    field_type = (data.get("field_type") or "boolean").strip().lower()

    if not key or not label_en or field_type not in {"boolean", "select", "number", "text"}:
        return jsonify({"msg": "Bitte key, label_en, label_de und gültigen field_type angeben."}), 400

    default_value = str(data.get("default_value")) if data.get("default_value") is not None else None
    is_required = bool(data.get("is_required", False))
    sort_order = int(data.get("sort_order", 0))

    if res_id:
        r_def = db.session.get(SystemRestrictionDef, str(res_id))
        if not r_def or r_def.system_id != cfg.id:
            return jsonify({"msg": "Restriktion nicht gefunden."}), 404
        r_def.key = key
        r_def.label_en = label_en
        r_def.label_de = label_de
        r_def.field_type = field_type
        r_def.default_value = default_value
        r_def.is_required = is_required
        r_def.sort_order = sort_order
    else:
        r_def = SystemRestrictionDef(
            system_id=cfg.id,
            key=key,
            label_en=label_en,
            label_de=label_de,
            field_type=field_type,
            default_value=default_value,
            is_required=is_required,
            sort_order=sort_order,
        )
        db.session.add(r_def)
        db.session.flush()

    if "options" in data and isinstance(data["options"], list):
        SystemRestrictionOption.query.filter_by(restriction_id=r_def.id).delete()
        for idx, opt in enumerate(data["options"]):
            val = str(opt.get("value") if isinstance(opt, dict) else opt).strip()
            lbl_en = str(
                (opt.get("label_en") or opt.get("label") or val)
                if isinstance(opt, dict)
                else opt
            ).strip()
            lbl_de = str(
                (opt.get("label_de") or lbl_en)
                if isinstance(opt, dict)
                else opt
            ).strip()
            if val:
                db.session.add(
                    SystemRestrictionOption(
                        restriction_id=r_def.id,
                        value=val,
                        label_en=lbl_en or val,
                        label_de=lbl_de or lbl_en or val,
                        sort_order=idx,
                    )
                )

    db.session.commit()
    db.session.refresh(cfg)
    return jsonify({
        "msg": "Restriktion gespeichert!",
        "system": serialize_system_config(cfg),
    }), 200


@games_bp.route("/api/admin/game-systems/restrictions/<string:restriction_id>", methods=["DELETE"])
@jwt_required()
def delete_system_restriction(restriction_id):
    if not is_app_admin():
        return jsonify({"msg": "Nur für Sudo-Admins erlaubt."}), 403
    r_def = db.session.get(SystemRestrictionDef, restriction_id)
    if not r_def:
        return jsonify({"msg": "Restriktion nicht gefunden."}), 404
    db.session.delete(r_def)
    db.session.commit()
    return jsonify({"msg": "Restriktion gelöscht."}), 200


@games_bp.route("/api/factions/structure", methods=["GET"])
def get_factions_structure():
    categories = FactionCategory.query.all()
    systems_dict = {}

    for cat in categories:
        if cat.system not in systems_dict:
            systems_dict[cat.system] = []

        factions_list = [{"id": f.id, "name": f.name} for f in cat.factions]
        systems_dict[cat.system].append(
            {
                "category_id": cat.id,
                "category_name": cat.name,
                "factions": factions_list,
            }
        )

    return jsonify(systems_dict), 200


# ==========================================
# GAME FINDER ENDPOINTS
# ==========================================

def _serialize_game(g, *, viewer_id, club, sys_cfg):
    club_only = is_club_only_venue(club)
    if g.is_virtual or not club:
        location_type = "virtual"
    elif club_only:
        location_type = "club"
    else:
        location_type = "store"

    uses_points = bool(sys_cfg.uses_points) if sys_cfg else (g.required_table_type == "wargaming")

    serialized_restrictions = []
    seen_restriction_keys = set()
    for rv in (g.restriction_values or []):
        r_def = rv.restriction_def
        if not r_def:
            continue
        dedup_key = (r_def.key or "").strip().lower()
        dedup_label = (r_def.label_en or r_def.label_de or "").strip().lower()
        if dedup_key in seen_restriction_keys or (dedup_label and dedup_label in seen_restriction_keys):
            continue
        seen_restriction_keys.add(dedup_key)
        if dedup_label:
            seen_restriction_keys.add(dedup_label)
        display_en = rv.value
        display_de = rv.value
        if r_def.field_type == "boolean":
            is_true = rv.value.lower() == "true"
            display_en = "Yes" if is_true else "No"
            display_de = "Ja" if is_true else "Nein"
        elif r_def.field_type == "select":
            matched_opt = next((o for o in (r_def.options or []) if o.value == rv.value), None)
            if matched_opt:
                display_en = matched_opt.label_en
                display_de = matched_opt.label_de
        serialized_restrictions.append({
            "restriction_id": r_def.id,
            "key": r_def.key,
            "label": r_def.label_en,
            "label_en": r_def.label_en,
            "label_de": r_def.label_de,
            "field_type": r_def.field_type,
            "value": rv.value,
            "display_value": display_en,
            "display_value_en": display_en,
            "display_value_de": display_de,
        })

    players = []
    for p in g.participations:
        army_name = p.faction.name if p.faction else (p.custom_army or None)
        show_list = bool(
            g.is_open_list
            or (viewer_id and str(p.user_id) == str(viewer_id))
        )
        players.append(
            {
                "user_id": p.user.id,
                "display_name": p.user.display_name,
                "discord_account": p.user.discord_account,
                "army": army_name,
                "team": p.team,
                "score": p.score,
                "faction_id": p.faction_id,
                "custom_army": p.custom_army,
                "army_list_id": p.army_list_id if show_list else None,
                "army_list_name": (
                    p.army_list.name if (show_list and p.army_list) else None
                ),
            }
        )

    return {
        "id": g.id,
        "system": g.system,
        "category": sys_cfg.category if sys_cfg else g.required_table_type,
        "uses_points": uses_points,
        "is_structured": g.is_structured,
        "is_open_list": bool(g.is_open_list),
        "format_type": g.format_type,
        "points": g.points if uses_points else None,
        "restrictions": serialized_restrictions,
        "description": g.description,
        "start_time": g.start_time.isoformat(),
        "end_time": g.end_time.isoformat() if g.end_time else None,
        "created_at": (
            g.created_at.isoformat()
            if getattr(g, "created_at", None)
            else g.start_time.isoformat()
        ),
        "club_id": g.club_id,
        "club_name": club.name if club else None,
        "club_slug": club.slug if club else None,
        "club_logo_url": (club.logo_url or (club.theme_config or {}).get("logo_url")) if club else None,
        "club_city": club.address_city if club else None,
        "club_latitude": club.latitude if club else None,
        "club_longitude": club.longitude if club else None,
        "is_club_only": club_only,
        "location_type": location_type,
        "table_id": g.table_id,
        "required_table_type": g.required_table_type,
        "status": g.status,
        "is_virtual": g.is_virtual,
        "is_approved": g.is_approved,
        "created_by_id": g.created_by_id,
        "players": players,
    }


@games_bp.route("/api/games/<string:game_id>", methods=["GET"])
def get_game_detail(game_id):
    _ensure_default_game_systems()
    viewer_id = get_optional_jwt_user_id()

    try:
        normalized_id = str(uuid.UUID(str(game_id)))
    except (ValueError, TypeError):
        return jsonify({"msg": "Spiel nicht gefunden."}), 404

    g = Game.query.get(normalized_id)
    if not g:
        return jsonify({"msg": "Spiel nicht gefunden."}), 404

    banned_clubs = get_banned_club_ids(viewer_id)
    if g.club_id and g.club_id in banned_clubs:
        return jsonify({"msg": "Kein Zugriff auf dieses Spiel."}), 403

    club = Club.query.get(g.club_id) if g.club_id else None
    club_only = is_club_only_venue(club)
    if club and club_only:
        accessible_private_clubs = get_accessible_private_club_ids(viewer_id)
        is_participant = bool(
            viewer_id
            and (
                str(g.created_by_id) == str(viewer_id)
                or any(str(p.user_id) == str(viewer_id) for p in g.participations)
            )
        )
        if g.club_id not in accessible_private_clubs and not is_participant:
            return jsonify({"msg": "Dieses Spiel ist nur für Club-Mitglieder sichtbar."}), 403

    sys_cfg = GameSystemConfig.query.filter(
        func.lower(GameSystemConfig.name) == (g.system or "").lower()
    ).first()

    return jsonify(_serialize_game(g, viewer_id=viewer_id, club=club, sys_cfg=sys_cfg)), 200


@games_bp.route("/api/games", methods=["GET"])
def get_games():
    _ensure_default_game_systems()
    viewer_id = get_optional_jwt_user_id()
    banned_clubs = get_banned_club_ids(viewer_id)
    accessible_private_clubs = get_accessible_private_club_ids(viewer_id)

    now = datetime.utcnow()
    games = (
        Game.query.filter(Game.end_time >= now)
        .order_by(Game.start_time.asc())
        .all()
    )

    club_ids = {g.club_id for g in games if g.club_id}
    clubs_by_id = (
        {c.id: c for c in Club.query.filter(Club.id.in_(club_ids)).all()}
        if club_ids
        else {}
    )

    sys_configs = {
        c.name.lower(): c
        for c in GameSystemConfig.query.all()
    }

    result = []
    for g in games:
        if g.club_id and g.club_id in banned_clubs:
            continue

        club = clubs_by_id.get(g.club_id) if g.club_id else None
        club_only = is_club_only_venue(club)

        # Hide challenges tied to a Club (Outpost tier_1 or is_private) unless viewer is member/staff or participant
        if club and club_only:
            is_participant = bool(
                viewer_id
                and (
                    str(g.created_by_id) == str(viewer_id)
                    or any(str(p.user_id) == str(viewer_id) for p in g.participations)
                )
            )
            if g.club_id not in accessible_private_clubs and not is_participant:
                continue

        sys_cfg = sys_configs.get((g.system or "").lower())
        result.append(_serialize_game(g, viewer_id=viewer_id, club=club, sys_cfg=sys_cfg))

    return jsonify(result), 200


@games_bp.route("/api/games", methods=["POST"])
@jwt_required()
def create_game():
    _ensure_default_game_systems()
    user_id = get_jwt_identity()
    user = db.session.get(User, user_id)
    data = request.get_json(silent=True) or {}

    if not user:
        return jsonify({"msg": "Sitzung ungültig."}), 401

    is_virtual = bool(data.get("is_virtual", False))
    raw_club_id = (data.get("club_id") or "").strip() or None
    club = None

    if raw_club_id:
        club = db.session.get(Club, str(raw_club_id))
        if not club:
            return jsonify({"msg": "Ausgewählter Store oder Club wurde nicht gefunden."}), 404

        if is_banned_from_club(user_id, club.id):
            return jsonify({"msg": "Du hast Hausverbot in diesem Club."}), 403

        if is_club_only_venue(club) and not is_approved_club_member_or_staff(user_id, club.id):
            return jsonify({
                "msg": "Herausforderungen in diesem Vereins-Club können nur von bestätigten Mitgliedern erstellt werden."
            }), 403

        if getattr(club, "is_virtual", False):
            is_virtual = True
        elif is_virtual and not club.accepts_virtual_games:
            return jsonify({
                "msg": "Dieser Store/Club erlaubt keine Verknüpfung mit virtuellen Spielen."
            }), 400
    elif not is_virtual:
        return jsonify({
            "msg": "Bitte wähle einen Store oder Club für ein Vor-Ort-Spiel aus."
        }), 400

    try:
        start_time = datetime.fromisoformat(data["start_time"])
    except (ValueError, KeyError):
        return jsonify({"msg": "Ungültiges Datumsformat"}), 400

    duration_minutes = max(30, int(data.get("duration_minutes", 180)))
    end_time = start_time + timedelta(minutes=duration_minutes)

    system = (data.get("system") or "").strip()
    if not system:
        return jsonify({"msg": "Bitte wähle ein Spielsystem aus!"}), 400

    sys_cfg = GameSystemConfig.query.filter(
        func.lower(GameSystemConfig.name) == system.lower()
    ).first()

    required_table_type = _resolve_required_table_type(
        system, data.get("required_table_type") or (sys_cfg.category if sys_cfg else None)
    )
    uses_points = bool(sys_cfg.uses_points) if sys_cfg else (required_table_type == "wargaming")
    uses_army_lists = bool(sys_cfg.uses_army_lists) if sys_cfg else (required_table_type == "wargaming")

    raw_points = data.get("points")
    if uses_points:
        points = int(raw_points) if raw_points not in (None, "") else (sys_cfg.default_points if sys_cfg else 2000)
    else:
        points = None

    is_structured = bool(data.get("is_structured", False))
    is_open_list = bool(data.get("is_open_list", False)) if uses_army_lists else False
    format_type = data.get("format_type", GameFormat.ONE_VS_ONE.value)
    team = data.get("team") if format_type == GameFormat.TWO_VS_TWO.value else None
    army_list_id = data.get("army_list_id") if uses_army_lists else None

    if format_type == GameFormat.TWO_VS_TWO.value and not team:
        return jsonify({"msg": "Bitte wähle ein Team (Team 1 oder Team 2) aus!"}), 400

    if is_open_list and not army_list_id:
        return jsonify({"msg": "Für ein 'Open List'-Spiel musst du eine gültige Armeeliste auswählen!"}), 400

    if army_list_id:
        _, faction_id, custom_army, err = validate_and_resolve_army_list(
            str(army_list_id), user_id, system, points
        )
        if err:
            return jsonify({"msg": err}), 400
    else:
        faction_id = data.get("faction_id") if is_structured else None
        custom_army = None if is_structured else (data.get("army") or "").strip()
        if is_structured and not faction_id:
            return jsonify({"msg": "Bitte wähle eine Fraktion aus!"}), 400
        if not is_structured and not custom_army:
            custom_army = system

    conflicting_game = (
        GamePlayer.query.join(Game)
        .filter(
            GamePlayer.user_id == user_id,
            Game.status == GameStatus.MATCHED.value,
            Game.start_time < end_time,
            Game.end_time > start_time,
        )
        .first()
    )
    if conflicting_game:
        return jsonify({
            "msg": "Du bist in diesem Zeitraum bereits für ein anderes bestätigtes Spiel eingetragen."
        }), 400

    if not is_virtual and club:
        if not _club_supports_category(club, required_table_type):
            return jsonify({
                "msg": f"Dieser Standort unterstützt keine '{required_table_type.upper()}'-Spieltische."
            }), 400

        free_tables = find_available_club_tables(club.id, required_table_type, start_time, end_time)
        if not free_tables:
            return jsonify({
                "msg": f"Für diesen Zeitraum gibt es keine freien '{required_table_type.upper()}'-Tische im ausgewählten Store/Club."
            }), 400

    is_approved = (
        True
        if is_virtual
        or (
            club
            and (
                (not is_club_only_venue(club) and not getattr(club, "opening_hours_on_request", False))
                or is_club_keymaster(user.id, club.id)
            )
        )
        else False
    )

    try:
        new_game = Game(
            system=system,
            is_structured=is_structured,
            is_open_list=is_open_list,
            format_type=format_type,
            points=points,
            description=data.get("description"),
            start_time=start_time,
            end_time=end_time,
            club_id=club.id if club else None,
            required_table_type=required_table_type,
            is_virtual=is_virtual,
            is_approved=is_approved,
            created_by_id=user.id,
            status="Open",
        )
        db.session.add(new_game)
        db.session.flush()

        # Persist relational GameRestrictionValue rows
        submitted_restrictions = data.get("restrictions") or {}
        if sys_cfg and isinstance(submitted_restrictions, dict):
            for r_def in (sys_cfg.restrictions or []):
                raw_val = submitted_restrictions.get(r_def.key)
                if raw_val is None and r_def.id in submitted_restrictions:
                    raw_val = submitted_restrictions.get(r_def.id)
                if raw_val is None:
                    raw_val = r_def.default_value
                if raw_val is not None and str(raw_val).strip() != "":
                    val_str = (
                        "true" if raw_val is True
                        else "false" if raw_val is False
                        else str(raw_val).strip()
                    )
                    db.session.add(
                        GameRestrictionValue(
                            game_id=new_game.id,
                            restriction_id=r_def.id,
                            value=val_str,
                        )
                    )

        creator_player = GamePlayer(
            user_id=user.id,
            game_id=new_game.id,
            faction_id=faction_id,
            custom_army=custom_army,
            army_list_id=str(army_list_id) if army_list_id else None,
            team=team,
        )
        db.session.add(creator_player)
        db.session.commit()

        create_game_webhook(new_game)
        db.session.commit()

        return jsonify({
            "msg": (
                "Spiel-Anfrage gesendet! Ein Schlüsselmeister bestätigt deinen Termin."
                if not new_game.is_approved
                else "Herausforderung erstellt!"
            ),
            "id": new_game.id,
            "is_approved": bool(new_game.is_approved),
            "opening_hours_on_request": bool(club and getattr(club, "opening_hours_on_request", False)),
        }), 201

    except Exception as e:
        log(f"DEBUG [Games]: CRITICAL ERROR in create_game: {e}")
        db.session.rollback()
        return jsonify({"msg": f"Serverfehler beim Erstellen: {str(e)}"}), 500


@games_bp.route("/api/games/<string:game_id>/join", methods=["POST"])
@jwt_required()
def join_game(game_id):
    user_id = get_jwt_identity()
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"msg": "Sitzung abgelaufen. Bitte logge dich neu ein!"}), 401

    game = db.session.get(Game, game_id)
    if not game:
        return jsonify({"msg": "Spiel nicht gefunden"}), 404

    if game.club_id:
        if is_banned_from_club(user_id, game.club_id):
            return jsonify({"msg": "Du hast Hausverbot in diesem Club."}), 403
        club = db.session.get(Club, game.club_id)
        if club and is_club_only_venue(club) and not is_approved_club_member_or_staff(user_id, club.id):
            return jsonify({
                "msg": "Diesem Vereinsspiel können nur bestätigte Club-Mitglieder beitreten."
            }), 403

    if game.status != GameStatus.OPEN.value:
        return jsonify({"msg": "Dieses Spiel ist bereits voll oder abgeschlossen."}), 400

    if any(p.user_id == user_id for p in game.participations):
        return jsonify({"msg": "Du bist diesem Spiel bereits beigetreten."}), 400

    data = request.get_json(silent=True) or {}
    team = data.get("team") if game.format_type == GameFormat.TWO_VS_TWO.value else None
    army_list_id = data.get("army_list_id")

    if game.format_type == GameFormat.TWO_VS_TWO.value:
        if not team:
            return jsonify({"msg": "Bitte wähle ein Team (Team 1 oder Team 2) aus!"}), 400
        team_count = GamePlayer.query.filter_by(game_id=game.id, team=team).count()
        if team_count >= 2:
            return jsonify({"msg": f"{team} ist bereits voll (max. 2 Spieler)!"}), 400

    if game.is_open_list and not army_list_id:
        return jsonify({"msg": "Dieses Spiel erfordert eine hochgeladene Armeeliste (Open List)!"}), 400

    if army_list_id:
        _, faction_id, custom_army, err = validate_and_resolve_army_list(
            str(army_list_id), user_id, game.system, game.points
        )
        if err:
            return jsonify({"msg": err}), 400
    else:
        faction_id = data.get("faction_id") if game.is_structured else None
        custom_army = (data.get("army") or "").strip() if not game.is_structured else None
        if game.is_structured and not faction_id:
            return jsonify({"msg": "Bitte wähle eine Fraktion aus!"}), 400
        if not game.is_structured and not custom_army:
            custom_army = game.system

    max_players = 2 if game.format_type == GameFormat.ONE_VS_ONE.value else 4
    current_players = game.participations.count()

    conflicting_game = (
        GamePlayer.query.join(Game)
        .filter(
            GamePlayer.user_id == user_id,
            Game.status == GameStatus.MATCHED.value,
            Game.start_time < game.end_time,
            Game.end_time > game.start_time,
        )
        .first()
    )

    if conflicting_game:
        return jsonify({"msg": "Du bist in diesem Zeitraum bereits für ein anderes Spiel fest eingetragen."}), 400

    resolved_table_type = _resolve_required_table_type(game.system, game.required_table_type)

    if current_players + 1 == max_players and not game.is_virtual:
        if game.club_id:
            free_tables = find_available_club_tables(
                game.club_id,
                resolved_table_type,
                game.start_time,
                game.end_time,
                exclude_game_id=game.id,
            )
            if not free_tables:
                return jsonify({
                    "msg": f"Alle passenden '{resolved_table_type.upper()}'-Tische im Club sind in diesem Zeitraum belegt oder geschlossen!"
                }), 400

            if game.table_id and any(t.id == game.table_id for t in free_tables):
                assigned_table = next(t for t in free_tables if t.id == game.table_id)
            else:
                assigned_table = free_tables[0]
            game.table_id = assigned_table.id

    try:
        new_player = GamePlayer(
            user_id=user_id,
            game_id=game.id,
            faction_id=faction_id,
            custom_army=custom_army,
            army_list_id=str(army_list_id) if army_list_id else None,
            team=team,
        )
        db.session.add(new_player)

        if current_players + 1 == max_players:
            game.status = GameStatus.MATCHED.value
            db.session.flush()
            sync_game_league_associations(game)
            msg = "Match bestätigt! Bereite deine Truppen vor."
        else:
            msg = "Herausforderung angenommen! Warte auf weitere Spieler."

        db.session.commit()
        update_game_webhook(game)

        return jsonify({"msg": msg}), 200
    except Exception as e:
        log(f"DEBUG [Games]: CRITICAL ERROR in join_game: {e}")
        db.session.rollback()
        return jsonify({"msg": "Serverfehler beim Beitreten."}), 500


@games_bp.route("/api/games/<string:game_id>", methods=["DELETE"])
@jwt_required()
def delete_game(game_id):
    user_id = get_jwt_identity()
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"msg": "Sitzung abgelaufen."}), 401

    game = db.session.get(Game, game_id)
    if not game:
        return jsonify({"msg": "Spiel nicht gefunden"}), 404

    if game.created_by_id != user_id and not (game.club_id and is_club_keymaster(user_id, game.club_id)):
        return jsonify({"msg": "Keine Berechtigung"}), 403

    try:
        delete_game_webhook(game)
        db.session.delete(game)
        db.session.commit()
        return jsonify({"msg": "Herausforderung gelöscht."}), 200
    except Exception as e:
        log(f"DEBUG [Games]: Error in delete_game: {e}")
        db.session.rollback()
        return jsonify({"msg": "Serverfehler beim Löschen."}), 500


@games_bp.route("/api/games/<string:game_id>/leave", methods=["POST"])
@jwt_required()
def leave_game(game_id):
    user_id = get_jwt_identity()
    game = db.session.get(Game, game_id)

    if not game:
        return jsonify({"msg": "Spiel nicht gefunden"}), 404

    try:
        if game.created_by_id == user_id:
            delete_game_webhook(game)
            db.session.delete(game)
            db.session.commit()
            return jsonify({"msg": "Da du der Ersteller bist, wurde das Spiel komplett gelöscht."}), 200

        participation = GamePlayer.query.filter_by(game_id=game.id, user_id=user_id).first()
        if not participation:
            return jsonify({"msg": "Du bist nicht in diesem Spiel."}), 400

        leaving_user = db.session.get(User, user_id)
        removed_ids = [leaving_user.discord_id] if (leaving_user and leaving_user.discord_id) else None

        db.session.delete(participation)

        if game.status == GameStatus.MATCHED.value:
            game.status = "Open"
            game.table_id = None

        db.session.commit()
        update_game_webhook(game, removed_discord_ids=removed_ids)
        return jsonify({"msg": "Spiel verlassen. Platz ist wieder frei."}), 200
    except Exception as e:
        log(f"DEBUG [Games]: Error in leave_game: {e}")
        db.session.rollback()
        return jsonify({"msg": "Serverfehler beim Verlassen."}), 500


@games_bp.route("/api/games/<string:game_id>/result", methods=["POST"])
@jwt_required()
def submit_game_result(game_id):
    user_id = get_jwt_identity()
    game = db.session.get(Game, game_id)

    if not game:
        return jsonify({"msg": "Spiel nicht gefunden"}), 404

    if not any(p.user_id == user_id for p in game.participations):
        return jsonify({"msg": "Nur Teilnehmer können Ergebnisse eintragen."}), 403

    data = request.get_json(silent=True) or {}
    scores = data.get("scores", {})

    for p in game.participations:
        uid_str = str(p.user_id)
        if uid_str in scores and scores[uid_str] is not None:
            p.score = int(scores[uid_str])

    game.status = GameStatus.COMPLETED.value
    db.session.flush()

    linked_leagues = sync_game_league_associations(game)
    elo_changes = apply_pickup_game_elo(game)

    for lg in linked_leagues:
        recalculate_league_standings(lg)

    db.session.commit()
    return jsonify({
        "msg": "Spielergebnis gespeichert!",
        "elo_changes": elo_changes,
        "linked_leagues": [{"id": lg.id, "name": lg.name} for lg in linked_leagues],
    }), 200