import json
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from extensions import db, limiter
from models import ArmyList
from .utils import log, parse_roster_metadata
from .rpg_import import import_rpg_character

armylists_bp = Blueprint("armylists", __name__)


@armylists_bp.route("/api/armylists", methods=["POST"])
@limiter.limit("20 per minute")
@jwt_required()
def upload_army_list():
    user_id = get_jwt_identity()

    if "file" not in request.files:
        return jsonify({"msg": "Keine Datei hochgeladen"}), 400

    file = request.files["file"]
    if not file.filename.endswith(".json"):
        return jsonify({"msg": "Nur .json Dateien sind erlaubt"}), 400

    try:
        data = json.load(file)
        meta = parse_roster_metadata(data)

        new_list = ArmyList(
            user_id=user_id,
            name=meta["name"],
            system=meta["system"],
            faction=meta["faction"],
            points=meta["points"],
            points_limit=meta["points_limit"],
            roster_data=data,
        )

        db.session.add(new_list)
        db.session.commit()

        return jsonify({"msg": "Armeeliste erfolgreich gespeichert!", "id": new_list.id}), 201

    except json.JSONDecodeError:
        return jsonify({"msg": "Die Datei ist kein gültiges JSON Format."}), 400
    except Exception as e:
        db.session.rollback()
        log(f"DEBUG [ArmyList]: Error saving list - {e}")
        return jsonify({"msg": "Serverfehler beim Verarbeiten der Liste."}), 500


@armylists_bp.route("/api/armylists", methods=["GET"])
@jwt_required()
def get_user_army_lists():
    user_id = get_jwt_identity()
    lists = ArmyList.query.filter_by(user_id=user_id).order_by(ArmyList.created_at.desc()).all()

    result = []
    for l in lists:
        rdata = l.roster_data if isinstance(l.roster_data, dict) else {}
        if rdata.get("kind") in ("tcg_deck", "rpg_character", "necromunda_gang", "wargaming_force"):
            continue
        meta = parse_roster_metadata(l.roster_data) if l.roster_data else {}
        result.append(
            {
                "id": l.id,
                "name": l.name,
                "system": meta.get("system") or l.system,
                "faction": meta.get("faction") if l.faction in (None, "Unknown Faction") else l.faction,
                "detachment": meta.get("detachment"),
                "points": l.points,
                "points_limit": meta.get("points_limit") or l.points_limit,
                "created_at": l.created_at.isoformat(),
            }
        )
    return jsonify(result), 200


@armylists_bp.route("/api/armylists/<string:list_id>", methods=["GET"])
def get_army_list_detail(list_id):
    army_list = db.session.get(ArmyList, list_id)
    if not army_list:
        return jsonify({"msg": "Liste nicht gefunden"}), 404

    meta = parse_roster_metadata(army_list.roster_data)
    return (
        jsonify(
            {
                "metadata": {
                    "name": army_list.name,
                    "system": meta["system"],
                    "raw_system": meta["raw_system"],
                    "faction": meta["faction"],
                    "detachment": meta["detachment"],
                    "points": meta["points"],
                    "points_limit": meta["points_limit"],
                },
                "roster_data": army_list.roster_data,
            }
        ),
        200,
    )


@armylists_bp.route("/api/armylists/<string:list_id>", methods=["DELETE"])
@jwt_required()
def delete_army_list(list_id):
    user_id = get_jwt_identity()
    army_list = db.session.get(ArmyList, list_id)

    if not army_list:
        return jsonify({"msg": "Liste nicht gefunden"}), 404

    if army_list.user_id != user_id:
        return jsonify({"msg": "Keine Berechtigung"}), 403

    db.session.delete(army_list)
    db.session.commit()
    return jsonify({"msg": "Liste gelöscht"}), 200


@armylists_bp.route("/api/decks", methods=["GET"])
@jwt_required()
def get_user_tcg_decks():
    """Returns the authenticated user's saved TCG decks stored in ArmyList."""
    user_id = get_jwt_identity()
    lists = ArmyList.query.filter_by(user_id=user_id).order_by(ArmyList.created_at.desc()).all()
    decks = []
    for item in lists:
        rdata = item.roster_data if isinstance(item.roster_data, dict) else {}
        if rdata.get("kind") != "tcg_deck":
            continue
        decks.append({
            "id": item.id,
            "name": item.name,
            "system": item.system,
            "format": rdata.get("format") or item.faction or "",
            "is_legal": bool(rdata.get("is_legal", False)),
            "cards_count": item.points or 0,
            "entries": rdata.get("entries") or [],
            "created_at": item.created_at.isoformat() if item.created_at else None,
        })
    return jsonify(decks), 200


@armylists_bp.route("/api/decks", methods=["POST"])
@limiter.limit("30 per minute")
@jwt_required()
def save_user_tcg_deck():
    """Creates or updates a validated TCG deck for the authenticated user."""
    user_id = get_jwt_identity()
    body = request.get_json(silent=True) or {}

    deck_id = body.get("id")
    name = (body.get("name") or "").strip()[:100]
    system = (body.get("system") or "Magic: The Gathering").strip()[:64]
    fmt = (body.get("format") or "Standard").strip()[:64]
    entries = body.get("entries") if isinstance(body.get("entries"), list) else []
    is_legal = bool(body.get("is_legal", False))
    total_cards = sum(max(0, int(e.get("quantity") or 0)) for e in entries if isinstance(e, dict))

    if not name:
        return jsonify({"msg": "Deck name is required."}), 400

    roster_payload = {
        "kind": "tcg_deck",
        "format": fmt,
        "is_legal": is_legal,
        "entries": entries,
    }

    if deck_id:
        existing = db.session.get(ArmyList, deck_id)
        if existing and str(existing.user_id) == str(user_id):
            existing.name = name
            existing.system = system
            existing.faction = fmt
            existing.points = total_cards
            existing.roster_data = roster_payload
            db.session.commit()
            return jsonify({"id": existing.id, "name": existing.name}), 200

    new_deck = ArmyList(
        user_id=user_id,
        name=name,
        system=system,
        faction=fmt,
        points=total_cards,
        points_limit=None,
        roster_data=roster_payload,
    )
    db.session.add(new_deck)
    db.session.commit()
    return jsonify({"id": new_deck.id, "name": new_deck.name}), 201


@armylists_bp.route("/api/rpg/characters", methods=["GET"])
@jwt_required()
def get_user_rpg_characters():
    """Returns all saved RPG character sheets for the authenticated user."""
    user_id = get_jwt_identity()
    system_filter = (request.args.get("system") or "").strip()

    query = ArmyList.query.filter_by(user_id=user_id).order_by(ArmyList.created_at.desc())
    if system_filter:
        query = query.filter_by(system=system_filter)

    rows = query.all()
    characters = []
    for row in rows:
        data = row.roster_data if isinstance(row.roster_data, dict) else {}
        if data.get("kind") != "rpg_character":
            continue
        sheet = data.get("sheet") if isinstance(data.get("sheet"), dict) else {}
        characters.append({
            "id": row.id,
            "name": row.name,
            "system": row.system,
            "subtitle": row.faction or sheet.get("roleOrClass") or "",
            "level": row.points or sheet.get("level") or 1,
            "sheet": sheet,
            "created_at": row.created_at.isoformat() if row.created_at else None,
        })

    return jsonify(characters), 200


@armylists_bp.route("/api/rpg/characters", methods=["POST"])
@limiter.limit("30 per minute")
@jwt_required()
def save_user_rpg_character():
    """Creates or updates a saved RPG character sheet for the authenticated user."""
    user_id = get_jwt_identity()
    body = request.get_json(silent=True) or {}

    char_id = body.get("id")
    name = (body.get("name") or "").strip()[:100]
    system = (body.get("system") or "D&D 5e").strip()[:64]
    subtitle = (body.get("subtitle") or "").strip()[:100]
    level = max(0, int(body.get("level") or 1))
    sheet = body.get("sheet") if isinstance(body.get("sheet"), dict) else {}

    if not name:
        return jsonify({"msg": "Character name is required."}), 400

    roster_payload = {
        "kind": "rpg_character",
        "sheet": sheet,
    }

    if char_id:
        existing = db.session.get(ArmyList, char_id)
        if existing and str(existing.user_id) == str(user_id):
            existing.name = name
            existing.system = system
            existing.faction = subtitle
            existing.points = level
            existing.roster_data = roster_payload
            db.session.commit()
            return jsonify({"id": existing.id, "name": existing.name}), 200

    new_char = ArmyList(
        user_id=user_id,
        name=name,
        system=system,
        faction=subtitle,
        points=level,
        points_limit=None,
        roster_data=roster_payload,
    )
    db.session.add(new_char)
    db.session.commit()
    return jsonify({"id": new_char.id, "name": new_char.name}), 201


@armylists_bp.route("/api/rpg/characters/<string:char_id>", methods=["DELETE"])
@jwt_required()
def delete_user_rpg_character(char_id):
    """Deletes a saved RPG character sheet owned by the authenticated user."""
    user_id = get_jwt_identity()
    existing = db.session.get(ArmyList, char_id)
    if not existing or str(existing.user_id) != str(user_id):
        return jsonify({"msg": "Character not found."}), 404
    data = existing.roster_data if isinstance(existing.roster_data, dict) else {}
    if data.get("kind") != "rpg_character":
        return jsonify({"msg": "Not an RPG character."}), 400
    db.session.delete(existing)
    db.session.commit()
    return jsonify({"deleted": True}), 200


@armylists_bp.route("/api/rpg/characters/import", methods=["POST"])
def import_rpg_character_endpoint():
    """Parses external RPG character JSON (Pathbuilder 2e, Optolith DSA5, Dhole's House CoC, Foundry 5e, Cyberpunk RED)."""
    body = request.get_json(silent=True) or {}
    system = (body.get("system") or "D&D 5e").strip()
    raw_json = body.get("raw_json") or ""
    pathbuilder_id = body.get("pathbuilder_id") or ""
    try:
        parsed = import_rpg_character(system=system, raw_json=raw_json, pathbuilder_id=pathbuilder_id)
        return jsonify(parsed), 200
    except ValueError as exc:
        return jsonify({"msg": str(exc)}), 400
    except Exception:
        return jsonify({"msg": "Invalid character JSON format."}), 400


@armylists_bp.route("/api/wargaming/gangs", methods=["GET"])
@jwt_required()
def get_user_necromunda_gangs():
    """Returns all saved Necromunda campaign gangs for the authenticated user."""
    user_id = get_jwt_identity()
    rows = ArmyList.query.filter_by(user_id=user_id).order_by(ArmyList.created_at.desc()).all()
    gangs = []
    for row in rows:
        data = row.roster_data if isinstance(row.roster_data, dict) else {}
        if data.get("kind") != "necromunda_gang":
            continue
        gang_data = data.get("gang") if isinstance(data.get("gang"), dict) else {}
        gangs.append({
            "id": row.id,
            "name": row.name,
            "house": row.faction or gang_data.get("house") or "House Escher",
            "rating": row.points or 0,
            "credits": int(gang_data.get("credits") or 0),
            "reputation": int(gang_data.get("reputation") or 1),
            "fighters_count": len(gang_data.get("fighters") or []),
            "gang": gang_data,
            "created_at": row.created_at.isoformat() if row.created_at else None,
        })
    return jsonify(gangs), 200


@armylists_bp.route("/api/wargaming/gangs", methods=["POST"])
@limiter.limit("30 per minute")
@jwt_required()
def save_user_necromunda_gang():
    """Creates or updates a Necromunda campaign gang (fighters, XP, injuries, vault, territories)."""
    user_id = get_jwt_identity()
    body = request.get_json(silent=True) or {}

    gang_id = body.get("id")
    name = (body.get("name") or "").strip()[:100]
    house = (body.get("house") or "House Escher").strip()[:64]
    rating = max(0, int(body.get("rating") or 0))
    gang_data = body.get("gang") if isinstance(body.get("gang"), dict) else {}

    if not name:
        return jsonify({"msg": "Gang name is required."}), 400

    roster_payload = {
        "kind": "necromunda_gang",
        "gang": gang_data,
    }

    if gang_id:
        existing = db.session.get(ArmyList, gang_id)
        if existing and str(existing.user_id) == str(user_id):
            existing.name = name
            existing.system = "Necromunda"
            existing.faction = house
            existing.points = rating
            existing.roster_data = roster_payload
            db.session.commit()
            return jsonify({"id": existing.id, "name": existing.name}), 200

    new_gang = ArmyList(
        user_id=user_id,
        name=name,
        system="Necromunda",
        faction=house,
        points=rating,
        points_limit=None,
        roster_data=roster_payload,
    )
    db.session.add(new_gang)
    db.session.commit()
    return jsonify({"id": new_gang.id, "name": new_gang.name}), 201


@armylists_bp.route("/api/wargaming/gangs/<string:gang_id>", methods=["DELETE"])
@jwt_required()
def delete_user_necromunda_gang(gang_id):
    """Deletes a saved Necromunda campaign gang owned by the authenticated user."""
    user_id = get_jwt_identity()
    existing = db.session.get(ArmyList, gang_id)
    if not existing or str(existing.user_id) != str(user_id):
        return jsonify({"msg": "Gang not found."}), 404
    data = existing.roster_data if isinstance(existing.roster_data, dict) else {}
    if data.get("kind") not in ("necromunda_gang", "wargaming_force"):
        return jsonify({"msg": "Not a campaign force."}), 400
    db.session.delete(existing)
    db.session.commit()
    return jsonify({"deleted": True}), 200


@armylists_bp.route("/api/wargaming/forces", methods=["GET"])
@jwt_required()
def get_user_wargaming_forces():
    """Returns all saved wargaming campaign forces (Necromunda gangs, 40K Crusade, AoS Path to Glory, Blood Bowl teams, etc.)."""
    user_id = get_jwt_identity()
    system_filter = (request.args.get("system") or "").strip().lower()
    rows = ArmyList.query.filter_by(user_id=user_id).order_by(ArmyList.created_at.desc()).all()
    forces = []
    for row in rows:
        data = row.roster_data if isinstance(row.roster_data, dict) else {}
        kind = data.get("kind")
        if kind not in ("necromunda_gang", "wargaming_force"):
            continue
        if system_filter and system_filter not in (row.system or "").lower():
            continue
        payload = data.get("force") if isinstance(data.get("force"), dict) else data.get("gang") if isinstance(data.get("gang"), dict) else {}
        units = payload.get("units") or payload.get("fighters") or []
        forces.append({
            "id": row.id,
            "kind": kind,
            "system": row.system or "Necromunda",
            "name": row.name,
            "faction": row.faction or payload.get("faction") or payload.get("house") or "",
            "rating": row.points or 0,
            "treasury": int(payload.get("treasury") if payload.get("treasury") is not None else (payload.get("credits") or 0)),
            "reputation": int(payload.get("reputation") or 0),
            "units_count": len(units),
            "force": payload,
            "created_at": row.created_at.isoformat() if row.created_at else None,
        })
    return jsonify(forces), 200


@armylists_bp.route("/api/wargaming/forces", methods=["POST"])
@limiter.limit("30 per minute")
@jwt_required()
def save_user_wargaming_force():
    """Creates or updates a generalized wargaming campaign force (Crusade, Path to Glory, Spec Ops, Blood Bowl, Necromunda, etc.)."""
    user_id = get_jwt_identity()
    body = request.get_json(silent=True) or {}

    force_id = body.get("id")
    name = (body.get("name") or "").strip()[:100]
    system = (body.get("system") or "Warhammer 40k").strip()[:64]
    faction = (body.get("faction") or body.get("house") or "").strip()[:64]
    rating = max(0, int(body.get("rating") or body.get("points") or 0))
    force_data = body.get("force") if isinstance(body.get("force"), dict) else body.get("gang") if isinstance(body.get("gang"), dict) else {}

    if not name:
        return jsonify({"msg": "Force name is required."}), 400

    is_necro = "necromunda" in system.lower()
    roster_payload = (
        {"kind": "necromunda_gang", "gang": force_data}
        if is_necro
        else {"kind": "wargaming_force", "force": force_data}
    )

    if force_id:
        existing = db.session.get(ArmyList, force_id)
        if existing and str(existing.user_id) == str(user_id):
            existing.name = name
            existing.system = system
            existing.faction = faction
            existing.points = rating
            existing.roster_data = roster_payload
            db.session.commit()
            return jsonify({"id": existing.id, "name": existing.name}), 200

    new_force = ArmyList(
        user_id=user_id,
        name=name,
        system=system,
        faction=faction,
        points=rating,
        points_limit=None,
        roster_data=roster_payload,
    )
    db.session.add(new_force)
    db.session.commit()
    return jsonify({"id": new_force.id, "name": new_force.name}), 201


@armylists_bp.route("/api/wargaming/forces/<string:force_id>", methods=["DELETE"])
@jwt_required()
def delete_user_wargaming_force(force_id):
    """Deletes a saved wargaming campaign force owned by the authenticated user."""
    return delete_user_necromunda_gang(force_id)