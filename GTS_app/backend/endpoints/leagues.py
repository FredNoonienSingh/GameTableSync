"""Club & Store seasonal leagues API."""

from __future__ import annotations

from datetime import datetime, timedelta
from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from extensions import db
from models import (
    Club,
    Game,
    GameStatus,
    League,
    LeagueParticipant,
    LeagueStatus,
)
from services.leagues import (
    finalize_league,
    process_expired_leagues,
    recalculate_league_standings,
    serialize_league,
    sync_game_league_associations,
)
from .utils import (
    can_manage_club_events,
    get_optional_jwt_user_id,
    is_approved_club_member_or_staff,
    is_banned_from_club,
    is_club_keymaster,
    is_club_only_venue,
)

leagues_bp = Blueprint("leagues", __name__)


def _parse_iso_dt(raw: str | None) -> datetime | None:
    if not raw or not isinstance(raw, str):
        return None
    cleaned = raw.strip()
    if not cleaned:
        return None
    try:
        return datetime.fromisoformat(cleaned.replace("Z", "+00:00")).replace(tzinfo=None)
    except ValueError:
        return None


@leagues_bp.route("/api/clubs/<string:club_id>/leagues", methods=["GET"])
def list_club_leagues(club_id: str):
    process_expired_leagues()
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"msg": "Club nicht gefunden."}), 404

    viewer_id = get_optional_jwt_user_id()
    if club.is_private and not is_approved_club_member_or_staff(viewer_id, club.id):
        return jsonify({"msg": "Zugriff verweigert."}), 403

    rows = (
        League.query.filter_by(club_id=club.id)
        .order_by(League.status.asc(), League.starts_at.desc())
        .all()
    )
    return jsonify([
        serialize_league(lg, viewer_user_id=viewer_id, include_standings=True)
        for lg in rows
    ]), 200


@leagues_bp.route("/api/clubs/<string:club_id>/leagues", methods=["POST"])
@jwt_required()
def create_club_league(club_id: str):
    user_id = get_jwt_identity()
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"msg": "Club nicht gefunden."}), 404
    if not (is_club_keymaster(user_id, club.id) or can_manage_club_events(user_id, club.id)):
        return jsonify({"msg": "Keine Berechtigung zum Erstellen von Ligen in diesem Store/Club."}), 403

    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()[:120]
    if not name:
        return jsonify({"msg": "Ein Liga-Name ist erforderlich."}), 400

    system = (data.get("system") or "Warhammer 40k").strip()[:64] or "Warhammer 40k"
    description = (data.get("description") or "").strip()[:2000] or None

    try:
        season_months = max(1, min(12, int(data.get("season_months", 3) or 3)))
    except (TypeError, ValueError):
        season_months = 3

    try:
        min_games = max(1, min(30, int(data.get("min_games_for_full_weight", 5) or 5)))
    except (TypeError, ValueError):
        min_games = 5

    now = datetime.utcnow()
    starts_at = _parse_iso_dt(data.get("starts_at")) or now
    ends_at = _parse_iso_dt(data.get("ends_at")) or (starts_at + timedelta(days=30 * season_months))
    if ends_at <= starts_at:
        return jsonify({"msg": "Das Saisonende muss nach dem Saisonstart liegen."}), 400

    status = LeagueStatus.UPCOMING.value if starts_at > now + timedelta(minutes=5) else LeagueStatus.ACTIVE.value

    league = League(
        club_id=club.id,
        created_by_id=user_id,
        name=name,
        system=system,
        description=description,
        status=status,
        season_months=season_months,
        starts_at=starts_at,
        ends_at=ends_at,
        min_games_for_full_weight=min_games,
        auto_enroll_club_games=bool(data.get("auto_enroll_club_games", True)),
    )
    db.session.add(league)
    db.session.flush()

    # Auto-link any already-completed club games inside this season window
    if status == LeagueStatus.ACTIVE.value:
        existing_games = Game.query.filter(
            Game.club_id == club.id,
            Game.status == GameStatus.COMPLETED.value,
            Game.start_time >= starts_at,
            Game.start_time <= ends_at,
        ).all()
        for gm in existing_games:
            sync_game_league_associations(gm)
        recalculate_league_standings(league)

    db.session.commit()
    return jsonify({
        "msg": f"Liga '{league.name}' erstellt!",
        "league": serialize_league(league, viewer_user_id=user_id, include_standings=True),
    }), 201


@leagues_bp.route("/api/leagues/<string:league_id>", methods=["GET"])
def get_league_detail(league_id: str):
    process_expired_leagues()
    league = db.session.get(League, league_id)
    if not league:
        return jsonify({"msg": "Liga nicht gefunden."}), 404

    viewer_id = get_optional_jwt_user_id()
    if league.club and league.club.is_private and not is_approved_club_member_or_staff(viewer_id, league.club_id):
        return jsonify({"msg": "Zugriff verweigert."}), 403

    return jsonify(
        serialize_league(
            league,
            viewer_user_id=viewer_id,
            include_standings=True,
            include_recent_games=True,
        )
    ), 200


@leagues_bp.route("/api/leagues/<string:league_id>", methods=["PUT"])
@jwt_required()
def update_league(league_id: str):
    user_id = get_jwt_identity()
    league = db.session.get(League, league_id)
    if not league:
        return jsonify({"msg": "Liga nicht gefunden."}), 404
    if not (is_club_keymaster(user_id, league.club_id) or can_manage_club_events(user_id, league.club_id)):
        return jsonify({"msg": "Keine Berechtigung."}), 403

    data = request.get_json(silent=True) or {}
    if "name" in data and (data.get("name") or "").strip():
        league.name = str(data["name"]).strip()[:120]
    if "description" in data:
        league.description = (str(data["description"] or "").strip()[:2000]) or None
    if "min_games_for_full_weight" in data:
        try:
            league.min_games_for_full_weight = max(1, min(30, int(data["min_games_for_full_weight"])))
        except (TypeError, ValueError):
            pass
    if "auto_enroll_club_games" in data:
        league.auto_enroll_club_games = bool(data["auto_enroll_club_games"])
    if "ends_at" in data:
        parsed_end = _parse_iso_dt(data.get("ends_at"))
        if parsed_end and parsed_end > league.starts_at:
            league.ends_at = parsed_end

    recalculate_league_standings(league)
    db.session.commit()
    return jsonify({
        "msg": "Liga aktualisiert.",
        "league": serialize_league(league, viewer_user_id=user_id, include_standings=True),
    }), 200


@leagues_bp.route("/api/leagues/<string:league_id>", methods=["DELETE"])
@jwt_required()
def delete_league(league_id: str):
    user_id = get_jwt_identity()
    league = db.session.get(League, league_id)
    if not league:
        return jsonify({"msg": "Liga nicht gefunden."}), 404
    if not (is_club_keymaster(user_id, league.club_id) or can_manage_club_events(user_id, league.club_id)):
        return jsonify({"msg": "Keine Berechtigung."}), 403

    db.session.delete(league)
    db.session.commit()
    return jsonify({"msg": "Liga gelöscht."}), 200


@leagues_bp.route("/api/leagues/<string:league_id>/join", methods=["POST"])
@jwt_required()
def join_league(league_id: str):
    user_id = get_jwt_identity()
    league = db.session.get(League, league_id)
    if not league:
        return jsonify({"msg": "Liga nicht gefunden."}), 404
    if league.status == LeagueStatus.COMPLETED.value:
        return jsonify({"msg": "Diese Saison ist bereits abgeschlossen."}), 400
    if is_banned_from_club(user_id, league.club_id):
        return jsonify({"msg": "Du hast Hausverbot in diesem Club."}), 403
    if league.club and is_club_only_venue(league.club) and not is_approved_club_member_or_staff(user_id, league.club_id):
        return jsonify({"msg": "Nur bestätigte Vereinsmitglieder können dieser Liga beitreten."}), 403

    existing = LeagueParticipant.query.filter_by(league_id=league.id, user_id=user_id).first()
    if existing:
        return jsonify({
            "msg": "Du bist bereits Teilnehmer dieser Liga.",
            "league": serialize_league(league, viewer_user_id=user_id, include_standings=True),
        }), 200

    db.session.add(LeagueParticipant(league_id=league.id, user_id=user_id))
    db.session.commit()
    return jsonify({
        "msg": f"Erfolgreich der Liga '{league.name}' beigetreten!",
        "league": serialize_league(league, viewer_user_id=user_id, include_standings=True),
    }), 201


@leagues_bp.route("/api/leagues/<string:league_id>/leave", methods=["POST"])
@jwt_required()
def leave_league(league_id: str):
    user_id = get_jwt_identity()
    league = db.session.get(League, league_id)
    if not league:
        return jsonify({"msg": "Liga nicht gefunden."}), 404
    if league.status == LeagueStatus.COMPLETED.value:
        return jsonify({"msg": "Abgeschlossene Saisons können nicht verlassen werden."}), 400

    existing = LeagueParticipant.query.filter_by(league_id=league.id, user_id=user_id).first()
    if not existing:
        return jsonify({"msg": "Du bist kein Teilnehmer dieser Liga."}), 404

    db.session.delete(existing)
    db.session.commit()
    return jsonify({
        "msg": f"Liga '{league.name}' verlassen.",
        "league": serialize_league(league, viewer_user_id=user_id, include_standings=True),
    }), 200


@leagues_bp.route("/api/leagues/<string:league_id>/finalize", methods=["POST"])
@jwt_required()
def finalize_league_endpoint(league_id: str):
    user_id = get_jwt_identity()
    league = db.session.get(League, league_id)
    if not league:
        return jsonify({"msg": "Liga nicht gefunden."}), 404
    if not (is_club_keymaster(user_id, league.club_id) or can_manage_club_events(user_id, league.club_id)):
        return jsonify({"msg": "Keine Berechtigung."}), 403

    res = finalize_league(league)
    winner = res.get("winner")
    msg = (
        f"Saison '{league.name}' abgeschlossen! Champion: {winner['display_name']} (Achievement verliehen)."
        if winner
        else f"Saison '{league.name}' abgeschlossen (keine gewerteten Spiele)."
    )
    return jsonify({
        "msg": msg,
        "result": res,
        "league": serialize_league(league, viewer_user_id=user_id, include_standings=True),
    }), 200


@leagues_bp.route("/api/leagues/<string:league_id>/recalculate", methods=["POST"])
@jwt_required()
def recalculate_league_endpoint(league_id: str):
    user_id = get_jwt_identity()
    league = db.session.get(League, league_id)
    if not league:
        return jsonify({"msg": "Liga nicht gefunden."}), 404
    if not (is_club_keymaster(user_id, league.club_id) or can_manage_club_events(user_id, league.club_id)):
        return jsonify({"msg": "Keine Berechtigung."}), 403

    if league.status == LeagueStatus.ACTIVE.value:
        candidate_games = Game.query.filter(
            Game.status == GameStatus.COMPLETED.value,
            Game.start_time >= league.starts_at,
            Game.start_time <= league.ends_at,
        ).all()
        for gm in candidate_games:
            sync_game_league_associations(gm)

    recalculate_league_standings(league)
    db.session.commit()
    return jsonify({
        "msg": "Liga-Tabelle neu berechnet!",
        "league": serialize_league(league, viewer_user_id=user_id, include_standings=True),
    }), 200
