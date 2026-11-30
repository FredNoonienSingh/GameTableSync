from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required

from extensions import db
from models import CatalogSystem, CatalogFaction, CatalogEntry
from services.bsdata_sync import spawn_sync_process, get_sync_status
from .tcg_catalog_data import TCG_DATA_SOURCES, CURATED_TCG_CARDS, live_search_tcg
from .tcg_import_export import import_tcg_deck
from .rpg_compendium import search_rpg_compendium
from .utils import is_app_admin

catalog_bp = Blueprint("catalog", __name__)


@catalog_bp.route("/api/catalog/sync-status", methods=["GET"])
def get_catalog_sync_status():
    return jsonify(get_sync_status()), 200


@catalog_bp.route("/api/catalog/systems", methods=["GET"])
def get_catalog_systems():
    systems = CatalogSystem.query.order_by(CatalogSystem.name.asc()).all()
    return jsonify([
        {
            "id": s.id,
            "name": s.name,
            "github_repo": s.github_repo,
            "last_sync_sha": s.last_sync_sha,
            "last_synced_at": s.last_synced_at.isoformat() if s.last_synced_at else None,
            "factions_count": s.factions.filter_by(is_library=False).count(),
        }
        for s in systems
    ]), 200


@catalog_bp.route("/api/catalog/systems/<string:system_id>/factions", methods=["GET"])
def get_catalog_factions(system_id):
    include_libraries = request.args.get("include_libraries", "false").lower() == "true"
    query = CatalogFaction.query.filter_by(system_id=system_id)
    if not include_libraries:
        query = query.filter_by(is_library=False)

    factions = query.order_by(CatalogFaction.name.asc()).all()
    return jsonify([
        {
            "id": f.id,
            "name": f.name,
            "bs_uuid": f.bs_uuid,
            "revision": f.revision,
            "is_library": f.is_library,
        }
        for f in factions
    ]), 200


@catalog_bp.route("/api/catalog/factions/<string:faction_id>/entries", methods=["GET"])
def get_faction_entries(faction_id):
    entry_type = request.args.get("type")
    search_q = (request.args.get("q") or "").strip()

    query = CatalogEntry.query.filter_by(faction_id=faction_id)
    if entry_type:
        query = query.filter_by(entry_type=entry_type.lower())
    if search_q:
        query = query.filter(CatalogEntry.name.ilike(f"%{search_q}%"))

    entries = query.order_by(CatalogEntry.name.asc()).all()
    return jsonify([
        {
            "id": e.id,
            "bs_uuid": e.bs_uuid,
            "name": e.name,
            "entry_type": e.entry_type,
            "base_points": e.base_points,
            "profile_data": e.raw_profile_data,
        }
        for e in entries
    ]), 200


@catalog_bp.route("/api/admin/catalog/sync", methods=["POST"])
@jwt_required()
def trigger_manual_catalog_sync():
    if not is_app_admin():
        return jsonify({"msg": "Sudo-Zugriff verweigert (Nur AppAdmin)."}), 403

    body = request.get_json(silent=True) or {}
    force = bool(body.get("force", False))
    discover_all_org = bool(body.get("discover_all_org", False))

    app = current_app._get_current_object()
    spawn_sync_process(app, force=force, discover_all_org=discover_all_org)

    return jsonify({"msg": "BSData Katalog-Synchronisation in eigenem Prozess gestartet!"}), 202


@catalog_bp.route("/api/admin/catalog/repos", methods=["POST"])
@jwt_required()
def add_custom_catalog_repo():
    if not is_app_admin():
        return jsonify({"msg": "Sudo-Zugriff verweigert (Nur AppAdmin)."}), 403

    data = request.get_json() or {}
    name = (data.get("name") or "").strip()
    repo = (data.get("github_repo") or "").strip().strip("/")

    if not name or not repo or "/" not in repo:
        return jsonify({"msg": "Name und gültiges GitHub-Repo ('Owner/Repo') erforderlich."}), 400

    existing = CatalogSystem.query.filter_by(github_repo=repo).first()
    if existing:
        return jsonify({"msg": "Dieses Repository ist bereits registriert."}), 409

    sys_rec = CatalogSystem(name=name[:64], github_repo=repo[:128])
    db.session.add(sys_rec)
    db.session.commit()

    return jsonify({"msg": f"System '{name}' ({repo}) hinzugefügt!", "id": sys_rec.id}), 201


@catalog_bp.route("/api/admin/catalog/repos/<string:system_id>", methods=["DELETE"])
@jwt_required()
def delete_catalog_repo(system_id):
    if not is_app_admin():
        return jsonify({"msg": "Sudo-Zugriff verweigert (Nur AppAdmin)."}), 403

    sys_rec = db.session.get(CatalogSystem, system_id)
    if not sys_rec:
        return jsonify({"msg": "System nicht gefunden."}), 404

    db.session.delete(sys_rec)
    db.session.commit()
    return jsonify({"msg": f"System '{sys_rec.name}' gelöscht."}), 200


@catalog_bp.route("/api/tcg/sources", methods=["GET"])
def get_tcg_data_sources():
    """Returns configured public TCG data sources and their coverage."""
    return jsonify(TCG_DATA_SOURCES), 200


@catalog_bp.route("/api/tcg/cards/search", methods=["GET"])
def search_tcg_cards():
    """Searches live public TCG APIs with structured filters and resilient fallback."""
    system = (request.args.get("system") or "Magic: The Gathering").strip()
    query = (request.args.get("q") or "").strip()
    limit = min(60, max(1, int(request.args.get("limit") or 36)))

    filters = {
        "card_type": (request.args.get("card_type") or "").strip(),
        "attribute": (request.args.get("attribute") or "").strip(),
        "race": (request.args.get("race") or "").strip(),
        "level": (request.args.get("level") or "").strip(),
        "atk_min": (request.args.get("atk_min") or "").strip(),
        "atk_max": (request.args.get("atk_max") or "").strip(),
        "def_min": (request.args.get("def_min") or "").strip(),
        "def_max": (request.args.get("def_max") or "").strip(),
        "color": (request.args.get("color") or "").strip(),
        "cost_min": (request.args.get("cost_min") or "").strip(),
        "cost_max": (request.args.get("cost_max") or "").strip(),
        "hp_min": (request.args.get("hp_min") or "").strip(),
        "hp_max": (request.args.get("hp_max") or "").strip(),
        "inkable": (request.args.get("inkable") or "").strip(),
        "lore_min": (request.args.get("lore_min") or "").strip(),
        "pitch": (request.args.get("pitch") or "").strip(),
        "arena": (request.args.get("arena") or "").strip(),
        "stage": (request.args.get("stage") or "").strip(),
        "rarity": (request.args.get("rarity") or "").strip(),
        "archetype": (request.args.get("archetype") or "").strip(),
        "banlist_status": (request.args.get("banlist_status") or "").strip(),
        "format": (request.args.get("format") or "").strip(),
        "sort": (request.args.get("sort") or "").strip(),
    }

    live_cards, live_ok = live_search_tcg(system, query, limit=limit, filters=filters)
    if live_ok:
        return jsonify({
            "system": system,
            "query": query,
            "source_mode": "live",
            "cards": live_cards,
        }), 200

    pool = CURATED_TCG_CARDS.get(system) or CURATED_TCG_CARDS.get("Magic: The Gathering", [])
    filtered = list(pool)
    if query:
        q_low = query.lower()
        filtered = [
            c
            for c in filtered
            if q_low in c["name"].lower()
            or q_low in c.get("type_line", "").lower()
            or q_low in c.get("oracle_text", "").lower()
            or q_low in (c.get("archetype") or "").lower()
        ]
    if filters["archetype"]:
        arch_low = filters["archetype"].lower()
        filtered = [c for c in filtered if arch_low in (c.get("archetype") or "").lower()]
    if filters["attribute"]:
        attr_up = filters["attribute"].upper()
        filtered = [c for c in filtered if (c.get("attribute") or "").upper() == attr_up]
    if filters["race"]:
        race_low = filters["race"].lower()
        filtered = [c for c in filtered if (c.get("race") or "").lower() == race_low]
    if filters["level"] and filters["level"].isdigit():
        lvl = int(filters["level"])
        filtered = [c for c in filtered if c.get("level") == lvl]
    if filters["atk_min"] and filters["atk_min"].isdigit():
        mn = int(filters["atk_min"])
        filtered = [c for c in filtered if c.get("atk") is not None and c["atk"] >= mn]
    if filters["atk_max"] and filters["atk_max"].isdigit():
        mx = int(filters["atk_max"])
        filtered = [c for c in filtered if c.get("atk") is not None and c["atk"] <= mx]

    return jsonify({
        "system": system,
        "query": query,
        "source_mode": "curated",
        "cards": filtered[:limit],
    }), 200


@catalog_bp.route("/api/tcg/decks/import", methods=["POST"])
def import_tcg_deck_endpoint():
    """Parses and resolves an external decklist (.ydk, ydke://, MTGA, PTCGL, OPTCGSim, Dreamborn, Fabrary, SWUDB)."""
    body = request.get_json(silent=True) or {}
    system = (body.get("system") or "Yu-Gi-Oh!").strip()
    raw_text = body.get("raw_text") or ""
    if not raw_text.strip():
        return jsonify({"msg": "Decklist text is required."}), 400
    result = import_tcg_deck(system, raw_text)
    return jsonify(result), 200


@catalog_bp.route("/api/rpg/compendium/search", methods=["GET"])
def search_rpg_compendium_endpoint():
    """Searches Open5e SRD and system-specific RPG rules compendiums."""
    system = (request.args.get("system") or "D&D 5e").strip()
    category = (request.args.get("category") or "all").strip()
    query = (request.args.get("q") or "").strip()
    limit = min(40, max(1, int(request.args.get("limit") or 24)))
    items, mode = search_rpg_compendium(system=system, category=category, query=query, limit=limit)
    return jsonify({
        "system": system,
        "category": category,
        "query": query,
        "mode": mode,
        "items": items,
    }), 200
