from datetime import datetime
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import func, or_

from extensions import db
from models import (
    ArmyList,
    Campaign,
    CampaignArchetype,
    CampaignArchetypeState,
    CampaignJournalEntry,
    CampaignParticipant,
    CampaignSession,
    CampaignStatus,
    Club,
    GameCategory,
    User,
)
from services.discord import ensure_campaign_forum_thread
from .utils import (
    can_manage_club_tournaments,
    get_banned_club_ids,
    get_optional_jwt_user_id,
    is_app_admin,
    is_approved_club_member_or_staff,
    is_banned_from_club,
    is_club_only_venue,
)

campaigns_bp = Blueprint("campaigns", __name__)

VALID_CAMPAIGN_CATEGORIES = {GameCategory.WARGAMING.value, GameCategory.RPG.value}
VALID_CAMPAIGN_ARCHETYPES = {a.value for a in CampaignArchetype}


def infer_campaign_archetype(category: str | None, system: str | None) -> str:
    """Maps any platform Wargame or RPG to its canonical CampaignArchetype."""
    s = (system or "").strip().lower()
    cat = (category or GameCategory.WARGAMING.value).strip().lower()
    if cat == GameCategory.RPG.value or any(
        kw in s for kw in ("d&d", "dungeons", "pathfinder", "cthulhu", "schwarze auge", "dsa", "shadowrun", "cyberpunk")
    ):
        if any(kw in s for kw in ("cthulhu", "schwarze auge", "dsa", "shadowrun", "cyberpunk")):
            return CampaignArchetype.RPG_SKILL_GIG.value
        return CampaignArchetype.RPG_HEROIC_LEVEL.value

    if any(kw in s for kw in ("necromunda", "blood bowl", "kill team")):
        return CampaignArchetype.SKIRMISH_LEAGUE.value
    if any(kw in s for kw in ("bolt action", "legion", "crisis protocol", "marvel")):
        return CampaignArchetype.MISSION_TREE.value
    return CampaignArchetype.ARMY_NARRATIVE.value


def _default_archetype_state(archetype: str) -> dict:
    if archetype == CampaignArchetype.SKIRMISH_LEAGUE.value:
        return {
            "phase_name": "Cycle 1",
            "standings": [],
        }
    if archetype == CampaignArchetype.ARMY_NARRATIVE.value:
        return {
            "phase_name": "Phase 1",
            "supply_cap": 1000,
            "territories": [],
        }
    if archetype == CampaignArchetype.MISSION_TREE.value:
        return {
            "active_node_id": "",
            "nodes": [],
        }
    if archetype == CampaignArchetype.RPG_HEROIC_LEVEL.value:
        return {
            "party_level": 1,
            "party_gold": 0,
            "bastion_or_camp": "",
            "quests": [],
        }
    return {
        "threat_clock": 0,
        "threat_clock_max": 6,
        "threat_label": "",
        "leads_or_gigs": [],
    }
VALID_CAMPAIGN_STATUSES = {s.value for s in CampaignStatus}


def _resolve_dm_user(dm_id: str | None, dm_identifier: str | None, fallback_user_id: str | None) -> User | None:
    if dm_id:
        u = db.session.get(User, dm_id.strip())
        if u:
            return u
    if dm_identifier:
        ident = dm_identifier.strip().lower()
        u = User.query.filter(
            or_(func.lower(User.email) == ident, func.lower(User.display_name) == ident)
        ).first()
        if u:
            return u
        return None
    if fallback_user_id:
        return db.session.get(User, fallback_user_id)
    return None


def _serialize_rpg_char_summary(army_list: ArmyList | None) -> dict | None:
    if not army_list or not isinstance(army_list.roster_data, dict):
        return None
    if army_list.roster_data.get("kind") != "rpg_character":
        return None
    sheet = army_list.roster_data.get("sheet") if isinstance(army_list.roster_data.get("sheet"), dict) else {}
    return {
        "id": army_list.id,
        "name": army_list.name,
        "system": army_list.system,
        "role_or_class": sheet.get("roleOrClass") or army_list.faction or "",
        "level": sheet.get("level") or army_list.points or 1,
        "hp_current": sheet.get("hpCurrent", 0),
        "hp_max": sheet.get("hpMax", 0),
        "defense_label": sheet.get("defenseLabel", "AC"),
        "defense_value": sheet.get("defenseValue", 0),
        "resources": (sheet.get("resources") or [])[:3],
    }


def _serialize_wargaming_force_summary(army_list: ArmyList | None) -> dict | None:
    """Universal campaign force serializer for Necromunda gangs, generalized wargaming campaign forces, and standard uploaded ArmyLists."""
    if not army_list or not isinstance(army_list.roster_data, dict):
        return None
    kind = army_list.roster_data.get("kind")
    if kind in ("tcg_deck", "rpg_character"):
        return None

    if kind == "necromunda_gang":
        gang = army_list.roster_data.get("gang") if isinstance(army_list.roster_data.get("gang"), dict) else {}
        units = []
        for f in (gang.get("fighters") or [])[:25]:
            if not isinstance(f, dict):
                continue
            units.append({
                "id": f.get("id"),
                "name": f.get("name") or "",
                "role": f.get("role") or "Ganger",
                "status": f.get("status") or "Active",
                "cost": int(f.get("cost") or 0),
                "xp": int(f.get("xp") or 0),
                "injuries": f.get("injuries") or [],
                "advancements": f.get("advancements") or [],
                "imageUrl": f.get("imageUrl"),
                "backstory": f.get("backstory") or "",
            })
        return {
            "id": army_list.id,
            "kind": "necromunda_gang",
            "system": army_list.system or "Necromunda",
            "name": army_list.name,
            "faction": army_list.faction or gang.get("house") or "House Escher",
            "rating": army_list.points or 0,
            "treasury": int(gang.get("credits") or 0),
            "reputation": int(gang.get("reputation") or 1),
            "territories_count": len(gang.get("territories") or []),
            "units": units,
        }

    if kind == "wargaming_force":
        force = army_list.roster_data.get("force") if isinstance(army_list.roster_data.get("force"), dict) else {}
        units = []
        for u in (force.get("units") or force.get("fighters") or [])[:25]:
            if not isinstance(u, dict):
                continue
            units.append({
                "id": u.get("id"),
                "name": u.get("name") or "",
                "role": u.get("role") or "Unit",
                "status": u.get("status") or "Active",
                "cost": int(u.get("cost") or 0),
                "xp": int(u.get("xp") or 0),
                "injuries": u.get("injuries") or [],
                "advancements": u.get("advancements") or [],
                "imageUrl": u.get("imageUrl"),
                "backstory": u.get("backstory") or "",
            })
        return {
            "id": army_list.id,
            "kind": "wargaming_force",
            "system": army_list.system or "Warhammer 40k",
            "name": army_list.name,
            "faction": army_list.faction or force.get("faction") or "",
            "rating": army_list.points or 0,
            "treasury": int(force.get("treasury") or force.get("requisition") or 0),
            "reputation": int(force.get("reputation") or force.get("glory") or 0),
            "territories_count": len(force.get("territories") or []),
            "units": units,
        }

    # Fallback: Standard uploaded NewRecruit / BattleScribe ArmyList linked to a wargaming campaign
    roster_obj = army_list.roster_data.get("roster") if isinstance(army_list.roster_data.get("roster"), dict) else {}
    units = []
    for force_node in (roster_obj.get("forces") or [])[:4]:
        if not isinstance(force_node, dict):
            continue
        for sel in (force_node.get("selections") or []):
            if not isinstance(sel, dict):
                continue
            sel_type = (sel.get("type") or "").lower()
            if sel_type in ("unit", "model"):
                cost_val = 0
                for c_item in (sel.get("costs") or []):
                    if isinstance(c_item, dict):
                        try:
                            cost_val += int(round(float(c_item.get("value") or 0)))
                        except (TypeError, ValueError):
                            pass
                units.append({
                    "id": sel.get("id") or f"u-{len(units)}",
                    "name": sel.get("name") or "Unit",
                    "role": sel_type.title(),
                    "status": "Active",
                    "cost": cost_val,
                    "xp": 0,
                    "injuries": [],
                    "advancements": [],
                    "imageUrl": None,
                    "backstory": "",
                })
            if len(units) >= 25:
                break
    return {
        "id": army_list.id,
        "kind": "army_list",
        "system": army_list.system or "Wargaming",
        "name": army_list.name,
        "faction": army_list.faction or "",
        "rating": army_list.points or 0,
        "treasury": 0,
        "reputation": 0,
        "territories_count": 0,
        "units": units,
    }


def _serialize_necromunda_gang_summary(army_list: ArmyList | None) -> dict | None:
    if not army_list or not isinstance(army_list.roster_data, dict):
        return None
    if army_list.roster_data.get("kind") != "necromunda_gang":
        return None
    summary = _serialize_wargaming_force_summary(army_list)
    if not summary:
        return None
    return {
        "id": summary["id"],
        "name": summary["name"],
        "house": summary["faction"],
        "rating": summary["rating"],
        "credits": summary["treasury"],
        "reputation": summary["reputation"],
        "territories_count": summary["territories_count"],
        "fighters": summary["units"],
    }


def _serialize_campaign(c: Campaign, viewer_id: str | None = None) -> dict:
    participants = c.participants.order_by(CampaignParticipant.joined_at.asc()).all()
    sessions = c.sessions.order_by(CampaignSession.chapter_number.asc()).all()
    journal_entries = c.journal_entries.order_by(
        CampaignJournalEntry.chapter_number.asc(),
        CampaignJournalEntry.created_at.asc(),
    ).all()
    dm_user = c.dm or c.creator
    inferred_arch = infer_campaign_archetype(c.category, c.system)
    state_row = c.archetype_state
    active_arch = (
        state_row.archetype
        if state_row and state_row.archetype in VALID_CAMPAIGN_ARCHETYPES
        else inferred_arch
    )
    raw_state = state_row.state_data if state_row and isinstance(state_row.state_data, dict) else {}
    merged_state = {**_default_archetype_state(active_arch), **raw_state}

    return {
        "id": c.id,
        "club_id": c.club_id,
        "archetype": active_arch,
        "archetype_state": merged_state,
        "club": (
            {
                "id": c.club.id,
                "name": c.club.name,
                "slug": c.club.slug,
                "logo_url": c.club.logo_url,
                "city": c.club.address_city,
                "latitude": c.club.latitude,
                "longitude": c.club.longitude,
            }
            if c.club
            else None
        ),
        "created_by_id": c.created_by_id,
        "creator_name": c.creator.display_name if c.creator else None,
        "dm_id": c.dm_id or c.created_by_id,
        "dm_name": dm_user.display_name if dm_user else None,
        "dm_avatar_url": dm_user.avatar_url if dm_user else None,
        "can_edit": _can_manage_campaign(viewer_id, c) if viewer_id else False,
        "name": c.name,
        "system": c.system,
        "category": c.category,
        "campaign_type": c.campaign_type,
        "setting": c.setting,
        "description": c.description,
        "is_virtual": bool(c.is_virtual),
        "max_players": c.max_players,
        "current_chapter": c.current_chapter,
        "total_chapters": c.total_chapters,
        "session_cadence": c.session_cadence,
        "status": c.status,
        "start_date": c.start_date.isoformat() if c.start_date else None,
        "created_at": c.created_at.isoformat() if c.created_at else None,
        "participants_count": len(participants),
        "participants": [
            {
                "id": p.id,
                "user_id": p.user_id,
                "display_name": p.user.display_name if p.user else "Unbekannt",
                "avatar_url": p.user.avatar_url if p.user else None,
                "role": p.role,
                "faction_or_character": p.faction_or_character,
                "army_list_id": p.army_list_id,
                "army_list_name": p.army_list.name if p.army_list else None,
                "character_summary": _serialize_rpg_char_summary(p.army_list),
                "gang_summary": _serialize_necromunda_gang_summary(p.army_list),
                "force_summary": _serialize_wargaming_force_summary(p.army_list),
                "joined_at": p.joined_at.isoformat() if p.joined_at else None,
            }
            for p in participants
        ],
        "sessions": [
            {
                "id": s.id,
                "chapter_number": s.chapter_number,
                "title": s.title,
                "summary": s.summary,
                "scheduled_at": s.scheduled_at.isoformat() if s.scheduled_at else None,
                "status": s.status,
            }
            for s in sessions
        ],
        "journal_entries": [
            {
                "id": j.id,
                "author_id": j.author_id,
                "author_name": j.author.display_name if j.author else "Arbitrator",
                "author_avatar_url": j.author.avatar_url if j.author else None,
                "entry_type": j.entry_type,
                "chapter_number": j.chapter_number,
                "title": j.title,
                "body": j.body,
                "image_url": j.image_url,
                "created_at": j.created_at.isoformat() if j.created_at else None,
            }
            for j in journal_entries
        ],
    }


serialize_campaign = _serialize_campaign


def _can_manage_campaign(user_id: str | None, campaign: Campaign) -> bool:
    if not user_id:
        return False
    if is_app_admin():
        return True
    if campaign.dm_id and str(campaign.dm_id) == str(user_id):
        return True
    if campaign.created_by_id and str(campaign.created_by_id) == str(user_id):
        return True
    if campaign.club_id and can_manage_club_tournaments(user_id, campaign.club_id):
        return True
    gm = CampaignParticipant.query.filter_by(
        campaign_id=campaign.id, user_id=user_id
    ).first()
    return bool(gm and gm.role in ("DM", "GM", "Campaign Master"))


@campaigns_bp.route("/api/campaigns", methods=["GET"])
def list_campaigns():
    viewer_id = get_optional_jwt_user_id()
    banned_clubs = get_banned_club_ids(viewer_id)

    category_filter = (request.args.get("category") or "").strip().lower()
    status_filter = (request.args.get("status") or "").strip()
    club_id_filter = (request.args.get("club_id") or "").strip()

    query = Campaign.query
    if category_filter in VALID_CAMPAIGN_CATEGORIES:
        query = query.filter(Campaign.category == category_filter)
    if status_filter in VALID_CAMPAIGN_STATUSES:
        query = query.filter(Campaign.status == status_filter)
    if club_id_filter:
        query = query.filter(Campaign.club_id == club_id_filter)

    rows = query.order_by(Campaign.start_date.asc()).all()
    visible = []
    for c in rows:
        if c.club_id and c.club_id in banned_clubs:
            continue
        if c.club and is_club_only_venue(c.club) and not is_approved_club_member_or_staff(viewer_id, c.club_id):
            continue
        visible.append(_serialize_campaign(c, viewer_id=viewer_id))

    return jsonify(visible), 200


@campaigns_bp.route("/api/campaigns/<string:campaign_id>", methods=["GET"])
def get_campaign_detail(campaign_id):
    viewer_id = get_optional_jwt_user_id()
    campaign = db.session.get(Campaign, campaign_id)
    if not campaign:
        return jsonify({"msg": "Kampagne nicht gefunden."}), 404

    if campaign.club_id and is_banned_from_club(viewer_id, campaign.club_id):
        return jsonify({"msg": "Du hast Hausverbot in diesem Club."}), 403

    if (
        campaign.club
        and is_club_only_venue(campaign.club)
        and not is_approved_club_member_or_staff(viewer_id, campaign.club_id)
    ):
        return jsonify({"msg": "Diese Kampagne ist nur für Club-Mitglieder sichtbar."}), 403

    return jsonify(_serialize_campaign(campaign, viewer_id=viewer_id)), 200


@campaigns_bp.route("/api/campaigns", methods=["POST"])
@jwt_required()
def create_campaign():
    user_id = get_jwt_identity()
    data = request.get_json(silent=True) or {}

    name = (data.get("name") or "").strip()
    system = (data.get("system") or "").strip()
    category = (data.get("category") or "wargaming").strip().lower()
    campaign_type = (data.get("campaign_type") or "Narrative").strip()[:64]
    setting = (data.get("setting") or "").strip()[:140] or None
    description = (data.get("description") or "").strip() or None
    is_virtual = bool(data.get("is_virtual", False))
    club_id = (data.get("club_id") or "").strip() or None
    session_cadence = (data.get("session_cadence") or "").strip()[:64] or None

    if not name or not system:
        return jsonify({"msg": "Name und Spielsystem sind erforderlich."}), 400
    if category not in VALID_CAMPAIGN_CATEGORIES:
        return jsonify({"msg": "Ungültige Kategorie (erlaubt: wargaming, rpg)."}), 400

    club = None
    if club_id:
        club = db.session.get(Club, club_id)
        if not club:
            return jsonify({"msg": "Store/Club nicht gefunden."}), 404
        if not can_manage_club_tournaments(user_id, club.id):
            return jsonify({"msg": "Keine Berechtigung für Kampagnen in diesem Store/Club."}), 403
        if getattr(club, "is_virtual", False):
            is_virtual = True
    elif not is_virtual:
        return jsonify({"msg": "Bitte Store/Club wählen oder virtuell aktivieren."}), 400

    raw_start = data.get("start_date")
    try:
        start_date = datetime.fromisoformat(raw_start.replace("Z", "+00:00")).replace(tzinfo=None) if raw_start else datetime.utcnow()
    except Exception:
        return jsonify({"msg": "Ungültiges Startdatum."}), 400

    raw_dm_id = (data.get("dm_id") or "").strip() or None
    raw_dm_ident = (data.get("dm_identifier") or "").strip() or None
    dm_user = _resolve_dm_user(raw_dm_id, raw_dm_ident, user_id)
    if (raw_dm_id or raw_dm_ident) and not dm_user:
        return jsonify({"msg": "DM-Benutzer wurde nicht gefunden (Name oder E-Mail prüfen)."}), 404

    campaign = Campaign(
        club_id=club_id,
        created_by_id=user_id,
        dm_id=dm_user.id if dm_user else user_id,
        name=name[:150],
        system=system[:64],
        category=category,
        campaign_type=campaign_type,
        setting=setting,
        description=description,
        is_virtual=is_virtual,
        max_players=max(2, int(data.get("max_players") or 8)),
        current_chapter=1,
        total_chapters=int(data.get("total_chapters") or 6),
        session_cadence=session_cadence,
        status="Registration",
        start_date=start_date,
    )
    db.session.add(campaign)
    db.session.flush()

    gm_role = "DM" if category == "rpg" else "Campaign Master"
    db.session.add(
        CampaignParticipant(
            campaign_id=campaign.id,
            user_id=campaign.dm_id,
            role=gm_role,
            faction_or_character=(data.get("faction_or_character") or "").strip()[:120] or None,
        )
    )
    db.session.flush()
    if campaign.club_id:
        ensure_campaign_forum_thread(campaign)
    db.session.commit()
    return jsonify({
        "msg": "Kampagne erstellt!",
        "campaign": _serialize_campaign(campaign, viewer_id=user_id),
    }), 201


@campaigns_bp.route("/api/campaigns/<string:campaign_id>", methods=["PUT"])
@jwt_required()
def update_campaign(campaign_id):
    user_id = get_jwt_identity()
    campaign = db.session.get(Campaign, campaign_id)
    if not campaign:
        return jsonify({"msg": "Kampagne nicht gefunden."}), 404
    if not _can_manage_campaign(user_id, campaign):
        return jsonify({"msg": "Keine Berechtigung."}), 403

    data = request.get_json(silent=True) or {}
    if "status" in data and data["status"] in VALID_CAMPAIGN_STATUSES:
        campaign.status = data["status"]
    if "current_chapter" in data:
        try:
            campaign.current_chapter = max(1, int(data["current_chapter"]))
        except (TypeError, ValueError):
            pass
    if "total_chapters" in data:
        try:
            campaign.total_chapters = max(1, int(data["total_chapters"])) if data["total_chapters"] else None
        except (TypeError, ValueError):
            pass
    if "name" in data and (data["name"] or "").strip():
        campaign.name = data["name"].strip()[:120]
    if "setting" in data:
        campaign.setting = (data["setting"] or "").strip()[:120] or None
    if "description" in data:
        campaign.description = (data["description"] or "").strip() or None
    if "session_cadence" in data:
        campaign.session_cadence = (data["session_cadence"] or "").strip()[:60] or None
    if "max_players" in data:
        try:
            campaign.max_players = max(2, int(data["max_players"]))
        except (TypeError, ValueError):
            pass
    if "dm_id" in data or "dm_identifier" in data:
        dm_user = _resolve_dm_user(data.get("dm_id"), data.get("dm_identifier"), None)
        if not dm_user:
            return jsonify({"msg": "DM-Benutzer nicht gefunden."}), 404
        campaign.dm_id = dm_user.id

    db.session.commit()
    return jsonify({
        "msg": "Kampagne aktualisiert.",
        "campaign": _serialize_campaign(campaign, viewer_id=user_id),
    }), 200


@campaigns_bp.route("/api/campaigns/<string:campaign_id>", methods=["DELETE"])
@jwt_required()
def delete_campaign(campaign_id):
    user_id = get_jwt_identity()
    campaign = db.session.get(Campaign, campaign_id)
    if not campaign:
        return jsonify({"msg": "Kampagne nicht gefunden."}), 404
    if not _can_manage_campaign(user_id, campaign):
        return jsonify({"msg": "Keine Berechtigung."}), 403

    db.session.delete(campaign)
    db.session.commit()
    return jsonify({"msg": "Kampagne gelöscht."}), 200


@campaigns_bp.route("/api/campaigns/<string:campaign_id>/join", methods=["POST"])
@jwt_required()
def join_campaign(campaign_id):
    user_id = get_jwt_identity()
    campaign = db.session.get(Campaign, campaign_id)
    if not campaign:
        return jsonify({"msg": "Kampagne nicht gefunden."}), 404
    if campaign.club_id and is_banned_from_club(user_id, campaign.club_id):
        return jsonify({"msg": "Du hast Hausverbot in diesem Club."}), 403
    if campaign.status == CampaignStatus.COMPLETED.value:
        return jsonify({"msg": "Diese Kampagne ist bereits abgeschlossen."}), 400

    existing = CampaignParticipant.query.filter_by(campaign_id=campaign.id, user_id=user_id).first()
    if existing:
        return jsonify({"msg": "Du bist bereits Teil dieser Kampagne."}), 409

    if campaign.participants.count() >= campaign.max_players:
        return jsonify({"msg": "Diese Kampagne ist bereits voll."}), 400

    data = request.get_json(silent=True) or {}
    db.session.add(
        CampaignParticipant(
            campaign_id=campaign.id,
            user_id=user_id,
            role="Player",
            faction_or_character=(data.get("faction_or_character") or "").strip()[:120] or None,
            army_list_id=data.get("army_list_id") or None,
        )
    )
    db.session.commit()
    return jsonify({"msg": "Erfolgreich der Kampagne beigetreten!"}), 200


@campaigns_bp.route("/api/campaigns/<string:campaign_id>/join", methods=["DELETE"])
@jwt_required()
def leave_campaign(campaign_id):
    user_id = get_jwt_identity()
    part = CampaignParticipant.query.filter_by(campaign_id=campaign_id, user_id=user_id).first()
    if not part:
        return jsonify({"msg": "Du bist kein Teilnehmer dieser Kampagne."}), 404

    db.session.delete(part)
    db.session.commit()
    return jsonify({"msg": "Kampagne verlassen."}), 200


@campaigns_bp.route("/api/campaigns/<string:campaign_id>/sessions", methods=["POST"])
@jwt_required()
def add_campaign_session(campaign_id):
    user_id = get_jwt_identity()
    campaign = db.session.get(Campaign, campaign_id)
    if not campaign:
        return jsonify({"msg": "Kampagne nicht gefunden."}), 404
    if not _can_manage_campaign(user_id, campaign):
        return jsonify({"msg": "Keine Berechtigung."}), 403

    data = request.get_json(silent=True) or {}
    title = (data.get("title") or "").strip()
    if not title:
        return jsonify({"msg": "Titel ist erforderlich."}), 400

    chapter_number = int(data.get("chapter_number") or (campaign.sessions.count() + 1))
    raw_sched = data.get("scheduled_at")
    scheduled_at = None
    if raw_sched:
        try:
            scheduled_at = datetime.fromisoformat(raw_sched.replace("Z", "+00:00")).replace(tzinfo=None)
        except Exception:
            return jsonify({"msg": "Ungültiges Datum."}), 400

    sess = CampaignSession(
        campaign_id=campaign.id,
        chapter_number=chapter_number,
        title=title[:150],
        summary=(data.get("summary") or "").strip() or None,
        scheduled_at=scheduled_at,
        status=(data.get("status") or "Scheduled").strip()[:32],
    )
    db.session.add(sess)
    campaign.current_chapter = max(campaign.current_chapter or 1, chapter_number)
    db.session.commit()
    return jsonify({
        "msg": "Kapitel hinzugefügt!",
        "campaign": _serialize_campaign(campaign, viewer_id=user_id),
    }), 201


@campaigns_bp.route("/api/campaigns/<string:campaign_id>/sessions/<string:session_id>", methods=["PUT", "DELETE"])
@jwt_required()
def manage_campaign_session(campaign_id, session_id):
    user_id = get_jwt_identity()
    campaign = db.session.get(Campaign, campaign_id)
    if not campaign:
        return jsonify({"msg": "Kampagne nicht gefunden."}), 404
    if not _can_manage_campaign(user_id, campaign):
        return jsonify({"msg": "Keine Berechtigung."}), 403

    sess = CampaignSession.query.filter_by(id=session_id, campaign_id=campaign.id).first()
    if not sess:
        return jsonify({"msg": "Session nicht gefunden."}), 404

    if request.method == "DELETE":
        db.session.delete(sess)
        db.session.commit()
        return jsonify({
            "msg": "Session entfernt.",
            "campaign": _serialize_campaign(campaign, viewer_id=user_id),
        }), 200

    data = request.get_json(silent=True) or {}
    if "title" in data and (data["title"] or "").strip():
        sess.title = data["title"].strip()[:150]
    if "summary" in data:
        sess.summary = (data["summary"] or "").strip() or None
    if "status" in data and data["status"] in ("Scheduled", "Completed"):
        sess.status = data["status"]

    db.session.commit()
    return jsonify({
        "msg": "Session aktualisiert.",
        "campaign": _serialize_campaign(campaign, viewer_id=user_id),
    }), 200


@campaigns_bp.route("/api/campaigns/<string:campaign_id>/my-character", methods=["PUT"])
@campaigns_bp.route("/api/campaigns/<string:campaign_id>/my-force", methods=["PUT"])
@jwt_required()
def link_my_campaign_character(campaign_id):
    """Links or unlinks one of the authenticated user's saved RPG characters, Necromunda gangs, campaign forces, or uploaded ArmyLists to this campaign."""
    user_id = get_jwt_identity()
    campaign = db.session.get(Campaign, campaign_id)
    if not campaign:
        return jsonify({"msg": "Kampagne nicht gefunden."}), 404

    participant = CampaignParticipant.query.filter_by(
        campaign_id=campaign.id, user_id=user_id
    ).first()
    if not participant:
        return jsonify({"msg": "Du bist kein Teilnehmer dieser Kampagne."}), 403

    body = request.get_json(silent=True) or {}
    char_id = body.get("character_id") or body.get("force_id")
    if not char_id:
        participant.army_list_id = None
        db.session.commit()
        return jsonify({"campaign": _serialize_campaign(campaign, viewer_id=user_id)}), 200

    char_rec = db.session.get(ArmyList, char_id)
    if not char_rec or str(char_rec.user_id) != str(user_id):
        return jsonify({"msg": "Charakter nicht gefunden."}), 404

    participant.army_list_id = char_rec.id
    participant.faction_or_character = char_rec.name[:120]
    db.session.commit()
    return jsonify({"campaign": _serialize_campaign(campaign, viewer_id=user_id)}), 200


@campaigns_bp.route("/api/campaigns/<string:campaign_id>/journal", methods=["POST"])
@jwt_required()
def create_campaign_journal_entry(campaign_id):
    """Adds a GM Chronicle (with optional image) or Player Mission Log to a campaign journal."""
    user_id = get_jwt_identity()
    campaign = db.session.get(Campaign, campaign_id)
    if not campaign:
        return jsonify({"msg": "Kampagne nicht gefunden."}), 404

    can_manage = _can_manage_campaign(user_id, campaign)
    is_member = (
        CampaignParticipant.query.filter_by(campaign_id=campaign.id, user_id=user_id).first()
        is not None
    )
    if not can_manage and not is_member:
        return jsonify({"msg": "Nur Teilnehmer oder der Spielleiter dürfen Einträge verfassen."}), 403

    body = request.get_json(silent=True) or {}
    entry_type = (body.get("entry_type") or "mission_log").strip()
    if entry_type == "gm_chronicle" and not can_manage:
        entry_type = "mission_log"
    if entry_type not in ("gm_chronicle", "mission_log"):
        entry_type = "mission_log"

    title = (body.get("title") or "").strip()[:160]
    text_body = (body.get("body") or "").strip()
    chapter_number = max(1, int(body.get("chapter_number") or campaign.current_chapter or 1))
    image_url = (body.get("image_url") or "").strip() or None
    if image_url and len(image_url) > 600_000:
        return jsonify({"msg": "Bild ist zu groß (max. ~450 KB komprimiert)."}), 400

    if not title or not text_body:
        return jsonify({"msg": "Titel und Text sind erforderlich."}), 400

    entry = CampaignJournalEntry(
        campaign_id=campaign.id,
        author_id=user_id,
        entry_type=entry_type,
        chapter_number=chapter_number,
        title=title,
        body=text_body,
        image_url=image_url,
    )
    db.session.add(entry)
    db.session.commit()
    return jsonify({"campaign": _serialize_campaign(campaign, viewer_id=user_id)}), 201


@campaigns_bp.route("/api/campaigns/<string:campaign_id>/journal/<string:entry_id>", methods=["DELETE"])
@jwt_required()
def delete_campaign_journal_entry(campaign_id, entry_id):
    """Deletes a campaign journal entry (author or GM/Admin only)."""
    user_id = get_jwt_identity()
    campaign = db.session.get(Campaign, campaign_id)
    if not campaign:
        return jsonify({"msg": "Kampagne nicht gefunden."}), 404

    entry = CampaignJournalEntry.query.filter_by(id=entry_id, campaign_id=campaign.id).first()
    if not entry:
        return jsonify({"msg": "Eintrag nicht gefunden."}), 404

    if str(entry.author_id) != str(user_id) and not _can_manage_campaign(user_id, campaign):
        return jsonify({"msg": "Keine Berechtigung."}), 403

    db.session.delete(entry)
    db.session.commit()
    return jsonify({"campaign": _serialize_campaign(campaign, viewer_id=user_id)}), 200


@campaigns_bp.route("/api/campaigns/<string:campaign_id>/archetype-state", methods=["PUT"])
@jwt_required()
def update_campaign_archetype_state(campaign_id):
    """Persists the campaign-wide archetype board state (League Standings, Hex/Sector Map, Mission Tree, Party Quest Vault, or Clue/Heat Clock)."""
    user_id = get_jwt_identity()
    campaign = db.session.get(Campaign, campaign_id)
    if not campaign:
        return jsonify({"msg": "Kampagne nicht gefunden."}), 404

    if not _can_manage_campaign(user_id, campaign):
        return jsonify({"msg": "Nur der Spielleiter / Arbitrator darf das Kampagnen-Board bearbeiten."}), 403

    body = request.get_json(silent=True) or {}
    requested_arch = (body.get("archetype") or "").strip()
    inferred_arch = infer_campaign_archetype(campaign.category, campaign.system)
    state_row = campaign.archetype_state

    next_arch = (
        requested_arch
        if requested_arch in VALID_CAMPAIGN_ARCHETYPES
        else (state_row.archetype if state_row and state_row.archetype in VALID_CAMPAIGN_ARCHETYPES else inferred_arch)
    )
    incoming_state = body.get("state_data") if isinstance(body.get("state_data"), dict) else {}
    merged_state = {**_default_archetype_state(next_arch), **incoming_state}

    if state_row:
        state_row.archetype = next_arch
        state_row.state_data = merged_state
    else:
        state_row = CampaignArchetypeState(
            campaign_id=campaign.id,
            archetype=next_arch,
            state_data=merged_state,
        )
        db.session.add(state_row)

    db.session.commit()
    return jsonify({"campaign": _serialize_campaign(campaign, viewer_id=user_id)}), 200
