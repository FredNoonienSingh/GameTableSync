import hmac
import os
import uuid
from datetime import datetime, timedelta
from functools import wraps
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from extensions import db
from models import (
    Announcement,
    Campaign,
    Club,
    CommentEntityType,
    CommentSource,
    Event,
    Game,
    GameFormat,
    GamePlayer,
    GameStatus,
    MatchStatus,
    MirroredComment,
    Tournament,
    TournamentMatch,
    TournamentParticipant,
    User,
)
from .club import find_available_club_tables
from .utils import log, is_banned_from_club, is_club_keymaster
from services.discord import (
    bot_list_channels,
    bot_list_roles,
    bot_create_role,
    bot_assign_role,
    bot_create_channel,
    bot_move_players,
    bot_set_locale,
    create_game_webhook,
    update_game_webhook,
    update_event_webhook,
    update_tournament_match_widget,
)

bot_bp = Blueprint("bot", __name__)


def _require_bot_service_token(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        expected = (os.environ.get("DISCORD_BOT_SERVICE_TOKEN") or "").strip()
        if not expected:
            return jsonify({"msg": "DISCORD_BOT_SERVICE_TOKEN is not configured."}), 503
        provided = (request.headers.get("X-Bot-Service-Token") or "").strip()
        if not hmac.compare_digest(provided, expected):
            return jsonify({"msg": "Unauthorized bot service token."}), 401
        return fn(*args, **kwargs)

    return wrapper


def _resolve_club_by_guild(guild_id: str) -> Club | None:
    return Club.query.filter_by(discord_guild_id=str(guild_id)).first()


def _resolve_user_by_discord_id(discord_user_id: str) -> User | None:
    if not discord_user_id:
        return None
    return User.query.filter_by(discord_id=str(discord_user_id).strip()).first()


def _serialize_bot_game(g: Game) -> dict:
    return {
        "id": g.id,
        "system": g.system,
        "format_type": g.format_type,
        "points": g.points,
        "description": g.description,
        "status": g.status,
        "start_time": g.start_time.isoformat() if g.start_time else None,
        "end_time": g.end_time.isoformat() if g.end_time else None,
        "players": [
            {
                "user_id": p.user_id,
                "display_name": p.user.display_name if p.user else "Unknown",
                "team": p.team,
            }
            for p in g.participations.all()
        ],
    }


@bot_bp.route("/api/bot/health", methods=["GET"])
@_require_bot_service_token
def bot_health():
    return jsonify({"status": "ok", "service": "gts-backend"}), 200


@bot_bp.route("/api/bot/guilds/<string:guild_id>", methods=["GET"])
@_require_bot_service_token
def bot_get_guild_club(guild_id):
    club = _resolve_club_by_guild(guild_id)
    if not club:
        return jsonify({"msg": "No club linked to this Discord guild yet."}), 404
    return jsonify({
        "id": club.id,
        "name": club.name,
        "slug": club.slug,
        "tier": club.tier,
        "discord_bot_access_level": club.tier_limits.get("discord_bot_access_level", "basic"),
        "discord_config": club.discord_config or {},
    }), 200


@bot_bp.route("/api/bot/guilds/<string:guild_id>/link", methods=["POST"])
@_require_bot_service_token
def bot_link_guild_to_club(guild_id):
    data = request.get_json() or {}
    discord_user_id = str(data.get("discord_user_id") or "").strip()
    slug_or_id = str(data.get("club_slug_or_id") or "").strip()

    user = _resolve_user_by_discord_id(discord_user_id)
    if not user:
        return jsonify({
            "msg": "Your Discord account is not linked to GameTableSync yet (link it under Account -> Settings)."
        }), 404

    club = Club.query.filter_by(slug=slug_or_id).first()
    if not club:
        try:
            uuid.UUID(slug_or_id)
            club = db.session.get(Club, slug_or_id)
        except ValueError:
            club = None
    if not club:
        return jsonify({"msg": f"Club '{slug_or_id}' not found."}), 404

    if not is_club_keymaster(user.id, club.id):
        return jsonify({"msg": "Only the club owner or a keymaster can link this Discord server."}), 403

    club.discord_guild_id = str(guild_id)
    db.session.commit()
    return jsonify({
        "msg": f"Discord server linked to **{club.name}** (`{club.slug}`)!",
        "club_id": club.id,
        "club_name": club.name,
    }), 200


@bot_bp.route("/api/bot/guilds/<string:guild_id>/games", methods=["GET"])
@_require_bot_service_token
def bot_list_guild_games(guild_id):
    club = _resolve_club_by_guild(guild_id)
    if not club:
        return jsonify({"msg": "No club linked to this Discord server. Use `/link-club` first."}), 404

    now = datetime.utcnow()
    games = (
        Game.query.filter(Game.club_id == club.id, Game.end_time >= now)
        .order_by(Game.start_time.asc())
        .limit(10)
        .all()
    )
    return jsonify({"club_id": club.id, "games": [_serialize_bot_game(g) for g in games]}), 200


@bot_bp.route("/api/bot/guilds/<string:guild_id>/games", methods=["POST"])
@_require_bot_service_token
def bot_create_guild_game(guild_id):
    """Creates a Pick-Up Game from the Discord interactive wizard and opens its Forum Post."""
    club = _resolve_club_by_guild(guild_id)
    if not club:
        return jsonify({"msg": "No club linked to this Discord server. Use `/link-club` first."}), 404

    data = request.get_json() or {}
    user = _resolve_user_by_discord_id(str(data.get("discord_user_id") or ""))
    if not user:
        return jsonify({
            "msg": "Link your Discord account under GameTableSync -> Account Settings first."
        }), 401

    if is_banned_from_club(user.id, club.id):
        return jsonify({"msg": "You are banned from this club."}), 403

    system = (data.get("system") or "Warhammer 40k").strip()[:64]
    format_type = (data.get("format_type") or "1v1").strip()[:10]
    points = data.get("points")
    if points is not None:
        try:
            points = int(points)
        except (TypeError, ValueError):
            points = None
    description = (data.get("description") or "").strip()[:1000] or None

    raw_start = data.get("start_time")
    try:
        start_time = (
            datetime.fromisoformat(str(raw_start).replace("Z", "+00:00")).replace(tzinfo=None)
            if raw_start
            else (datetime.utcnow() + timedelta(hours=2))
        )
    except ValueError:
        return jsonify({"msg": "Invalid start_time format."}), 400
    duration_minutes = int(data.get("duration_minutes") or 180)
    end_time = start_time + timedelta(minutes=max(30, min(duration_minutes, 720)))

    free_tables = find_available_club_tables(club.id, None, start_time, end_time)
    is_virtual = bool(data.get("is_virtual", False)) or (len(free_tables) == 0)

    new_game = Game(
        system=system,
        format_type=format_type,
        points=points,
        description=description,
        start_time=start_time,
        end_time=end_time,
        status="Open",
        club_id=club.id,
        table_id=free_tables[0].id if (free_tables and not is_virtual) else None,
        is_virtual=is_virtual,
        is_approved=True if is_virtual else False,
        created_by_id=user.id,
    )
    db.session.add(new_game)
    db.session.flush()

    creator_player = GamePlayer(
        game_id=new_game.id,
        user_id=user.id,
        team="Team 1" if format_type == "2v2" else None,
    )
    db.session.add(creator_player)
    db.session.flush()

    create_game_webhook(new_game)
    db.session.commit()

    return jsonify({
        "msg": f"Pick-up game **{new_game.system}** created!",
        "game": _serialize_bot_game(new_game),
        "discord_thread_id": new_game.discord_thread_id,
    }), 201


@bot_bp.route("/api/bot/games/<string:game_id>/toggle-join", methods=["POST"])
@_require_bot_service_token
def bot_toggle_game_join(game_id):
    data = request.get_json() or {}
    user = _resolve_user_by_discord_id(str(data.get("discord_user_id") or ""))
    if not user:
        return jsonify({
            "msg": "Link your Discord account under GameTableSync -> Account Settings first."
        }), 401

    game = db.session.get(Game, game_id)
    if not game:
        return jsonify({"msg": "Game not found."}), 404

    if game.club_id and is_banned_from_club(user.id, game.club_id):
        return jsonify({"msg": "You are banned from this club."}), 403

    existing = GamePlayer.query.filter_by(game_id=game.id, user_id=user.id).first()
    if existing:
        if game.created_by_id == user.id:
            return jsonify({"msg": "Game creators cannot leave via button; delete it in the app."}), 400
        db.session.delete(existing)
        if game.status == GameStatus.MATCHED.value:
            game.status = GameStatus.OPEN.value
            game.table_id = None
        db.session.commit()
        update_game_webhook(game)
        return jsonify({"msg": "Left the game.", "joined": False, "game": _serialize_bot_game(game)}), 200

    max_players = 4 if game.format_type == GameFormat.TWO_VS_TWO.value else 2
    current_players = game.participations.all()
    if len(current_players) >= max_players:
        return jsonify({"msg": "This challenge is already full."}), 400

    if not game.is_virtual and game.club_id and len(current_players) + 1 >= max_players:
        if not game.table_id:
            end_dt = game.end_time or (game.start_time + timedelta(hours=3))
            free_tables = find_available_club_tables(
                game.club_id, None, game.start_time, end_dt, exclude_game_id=game.id
            )
            if not free_tables:
                return jsonify({"msg": "No available table for this match window anymore."}), 400
            game.table_id = free_tables[0].id
        game.status = "Matched"

    player = GamePlayer(game_id=game.id, user_id=user.id, team="Team 2" if game.format_type == "2v2" else None)
    db.session.add(player)
    if game.is_virtual and len(current_players) + 1 >= max_players:
        game.status = "Matched"

    db.session.commit()
    update_game_webhook(game)
    return jsonify({"msg": "Joined the game!", "joined": True, "game": _serialize_bot_game(game)}), 200


@bot_bp.route("/api/bot/guilds/<string:guild_id>/events", methods=["GET"])
@_require_bot_service_token
def bot_list_guild_events(guild_id):
    club = _resolve_club_by_guild(guild_id)
    if not club:
        return jsonify({"msg": "No club linked to this Discord server. Use `/link-club` first."}), 404

    now = datetime.utcnow()
    events = (
        Event.query.filter(Event.club_id == club.id, Event.start_time >= now)
        .order_by(Event.start_time.asc())
        .limit(10)
        .all()
    )
    return jsonify({
        "club_id": club.id,
        "events": [
            {
                "id": e.id,
                "title": e.title,
                "start_time": e.start_time.isoformat() if e.start_time else None,
                "description": e.description,
                "attendees_count": e.attendees.count(),
            }
            for e in events
        ],
    }), 200


@bot_bp.route("/api/bot/events/<string:event_id>/toggle-attend", methods=["POST"])
@_require_bot_service_token
def bot_toggle_event_attend(event_id):
    data = request.get_json() or {}
    user = _resolve_user_by_discord_id(str(data.get("discord_user_id") or ""))
    if not user:
        return jsonify({
            "msg": "Link your Discord account under GameTableSync -> Account Settings first."
        }), 401

    event = db.session.get(Event, event_id)
    if not event:
        return jsonify({"msg": "Event not found."}), 404

    if is_banned_from_club(user.id, event.club_id):
        return jsonify({"msg": "You are banned from this club."}), 403

    if event.attendees.filter_by(id=user.id).first():
        event.attendees.remove(user)
        attending = False
        msg = "RSVP removed."
    else:
        event.attendees.append(user)
        attending = True
        msg = "RSVP confirmed!"

    db.session.commit()
    update_event_webhook(event)
    return jsonify({"msg": msg, "attending": attending, "attendees_count": event.attendees.count()}), 200


@bot_bp.route("/api/bot/guilds/<string:guild_id>/tables/availability", methods=["GET"])
@_require_bot_service_token
def bot_table_availability(guild_id):
    club = _resolve_club_by_guild(guild_id)
    if not club:
        return jsonify({"msg": "No club linked to this Discord server."}), 404

    start_str = request.args.get("start_time")
    duration_minutes = int(request.args.get("duration_minutes", 180))
    category = request.args.get("category")

    try:
        start_time = datetime.fromisoformat(start_str) if start_str else datetime.utcnow()
    except ValueError:
        return jsonify({"msg": "Invalid ISO start_time."}), 400
    end_time = start_time + timedelta(minutes=duration_minutes)

    free_tables = find_available_club_tables(club.id, category, start_time, end_time)
    return jsonify({
        "club_id": club.id,
        "available_tables": [
            {"id": t.id, "name": t.name, "dimensions": t.dimensions} for t in free_tables
        ],
    }), 200


@bot_bp.route("/api/bot/tournaments/matches/<string:match_id>/hand-in", methods=["POST"])
@_require_bot_service_token
def bot_tournament_match_hand_in(match_id):
    data = request.get_json() or {}
    user = _resolve_user_by_discord_id(str(data.get("discord_user_id") or ""))
    if not user:
        return jsonify({"msg": "Link your Discord account in GameTableSync first."}), 401

    match = db.session.get(TournamentMatch, match_id)
    if not match:
        return jsonify({"msg": "Match not found."}), 404
    if user.id not in (match.player1_id, match.player2_id):
        return jsonify({"msg": "You are not a participant of this match."}), 403
    if match.status in (MatchStatus.COMPLETED.value, MatchStatus.DISQUALIFIED.value):
        return jsonify({"msg": "This match is already completed."}), 400

    participant = TournamentParticipant.query.filter_by(
        tournament_id=match.tournament_id, user_id=user.id
    ).first()
    if participant and participant.is_disqualified:
        return jsonify({"msg": "You were disqualified from this tournament."}), 400

    my_score = int(data["my_score"])
    opp_score = int(data["opponent_score"])

    if user.id == match.player1_id:
        match.p1_reported_s1 = my_score
        match.p1_reported_s2 = opp_score
        match.p1_submitted = True
    else:
        match.p2_reported_s1 = opp_score
        match.p2_reported_s2 = my_score
        match.p2_submitted = True

    if match.p1_submitted and match.p2_submitted:
        if match.p1_reported_s1 == match.p2_reported_s1 and match.p1_reported_s2 == match.p2_reported_s2:
            match.score_player1 = match.p1_reported_s1
            match.score_player2 = match.p1_reported_s2
            match.status = "Completed"
            if match.score_player1 > match.score_player2:
                match.winner_id = match.player1_id
            elif match.score_player2 > match.score_player1:
                match.winner_id = match.player2_id
            else:
                match.winner_id = None

            if match.player1 and match.player2 and not match.elo_processed:
                User.update_system_elos(
                    player1=match.player1,
                    player2=match.player2,
                    system=match.tournament.system,
                    score1=match.score_player1,
                    score2=match.score_player2,
                )
                match.elo_processed = True
            msg = "Result confirmed! ELO updated."
        else:
            match.status = "Disputed"
            match.winner_id = None
            msg = "Submitted scores differ — match marked Disputed for organizer review."
    else:
        msg = "Score recorded! Waiting for opponent submission."

    update_tournament_match_widget(match, match.tournament)
    db.session.commit()
    return jsonify({"msg": msg, "status": match.status}), 200


def _resolve_entity_by_thread_id(thread_id: str):
    """Finds the GTS entity mapped to a Discord thread ID."""
    if not thread_id:
        return None, None, None
    tid = str(thread_id)
    for entity_type, model in (
        (CommentEntityType.GAME.value, Game),
        (CommentEntityType.ANNOUNCEMENT.value, Announcement),
        (CommentEntityType.EVENT.value, Event),
        (CommentEntityType.TOURNAMENT.value, Tournament),
        (CommentEntityType.CAMPAIGN.value, Campaign),
    ):
        row = model.query.filter_by(discord_thread_id=tid).first()
        if row is not None:
            return entity_type, row, getattr(row, "club", None)
    return None, None, None


@bot_bp.route("/api/bot/events/discord-hook", methods=["POST"])
@_require_bot_service_token
def bot_receive_discord_hook():
    data = request.get_json() or {}
    event_type = data.get("event_type")
    payload = data.get("data") or {}
    log(f"DEBUG [Discord Hook]: {event_type} -> {payload}")

    if event_type == "message_created":
        channel_id = str(payload.get("channel_id") or "")
        message_id = str(payload.get("message_id") or "")
        entity_type, entity, club = _resolve_entity_by_thread_id(channel_id)
        if not entity or not message_id:
            return jsonify({"received": True, "mirrored": False}), 200

        existing = MirroredComment.query.filter_by(discord_message_id=message_id).first()
        if existing:
            return jsonify({"received": True, "mirrored": False, "reason": "duplicate"}), 200

        discord_uid = str(payload.get("discord_user_id") or "")
        linked_user = _resolve_user_by_discord_id(discord_uid)
        allow_unlinked = True
        if club and isinstance(club.discord_config, dict):
            allow_unlinked = bool(club.discord_config.get("allow_unlinked_chat", True))

        if not linked_user and not allow_unlinked:
            return jsonify({"received": True, "mirrored": False, "reason": "unlinked_blocked"}), 200

        content = (payload.get("content") or "").strip()
        attachments = payload.get("attachments") or []
        if not content and not attachments:
            return jsonify({"received": True, "mirrored": False, "reason": "empty"}), 200

        comment = MirroredComment(
            entity_type=entity_type,
            entity_id=entity.id,
            user_id=linked_user.id if linked_user else None,
            external_discord_user_id=discord_uid or None,
            external_author_name=(payload.get("author_name") or payload.get("author_username") or "Discord User")[:100],
            external_author_avatar=payload.get("author_avatar_url"),
            content=content,
            attachments=attachments,
            source=CommentSource.DISCORD.value,
            discord_channel_id=channel_id,
            discord_message_id=message_id,
        )
        db.session.add(comment)
        db.session.commit()
        return jsonify({"received": True, "mirrored": True, "comment_id": comment.id}), 201

    if event_type == "message_edited":
        message_id = str(payload.get("message_id") or "")
        comment = MirroredComment.query.filter_by(discord_message_id=message_id).first()
        if comment and comment.deleted_at is None:
            comment.content = (payload.get("content") or "").strip()
            comment.edited_at = datetime.utcnow()
            db.session.commit()
            return jsonify({"received": True, "updated": True}), 200
        return jsonify({"received": True, "updated": False}), 200

    if event_type == "message_deleted":
        message_id = str(payload.get("message_id") or "")
        comment = MirroredComment.query.filter_by(discord_message_id=message_id).first()
        if comment and comment.deleted_at is None:
            comment.deleted_at = datetime.utcnow()
            db.session.commit()
            return jsonify({"received": True, "deleted": True}), 200
        return jsonify({"received": True, "deleted": False}), 200

    return jsonify({"received": True, "event_type": event_type}), 200


@bot_bp.route("/api/clubs/<string:club_id>/discord/config", methods=["GET", "PUT"])
@jwt_required()
def club_discord_config(club_id):
    user_id = get_jwt_identity()
    if not is_club_keymaster(user_id, club_id):
        return jsonify({"msg": "Keine Berechtigung."}), 403
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"msg": "Club nicht gefunden."}), 404

    if request.method == "GET":
        return jsonify({
            "club_id": club.id,
            "discord_guild_id": club.discord_guild_id,
            "discord_invite_url": club.discord_invite_url,
            "discord_config": club.discord_config or {},
        }), 200

    data = request.get_json(silent=True) or {}
    cfg = dict(club.discord_config or {})
    allowed_keys = (
        "gamefinder_forum_id",
        "gamefinder_channel_id",
        "gamefinder_panel_channel_id",
        "announcements_channel_id",
        "events_channel_id",
        "forum_channel_id",
        "campaigns_forum_id",
        "staff_channel_id",
        "linked_role_id",
        "member_role_id",
        "locale",
        "allow_unlinked_chat",
    )
    for k in allowed_keys:
        if k in data:
            cfg[k] = data[k]

    club.discord_config = cfg
    if "discord_invite_url" in data:
        club.discord_invite_url = (data.get("discord_invite_url") or "").strip()[:256] or None
    db.session.commit()

    if club.discord_guild_id and cfg.get("locale"):
        bot_set_locale(club.discord_guild_id, str(cfg["locale"]))

    return jsonify({
        "msg": "Discord-Konfiguration gespeichert!",
        "discord_guild_id": club.discord_guild_id,
        "discord_config": club.discord_config,
    }), 200


# ==========================================
# BACKEND -> DISCORD BOT CONTROL PROXIES (STAFF / KEYMASTER)
# ==========================================

@bot_bp.route("/api/clubs/<string:club_id>/discord/channels", methods=["GET"])
@jwt_required()
def club_list_discord_channels(club_id):
    user_id = get_jwt_identity()
    if not is_club_keymaster(user_id, club_id):
        return jsonify({"msg": "Keine Berechtigung."}), 403
    club = db.session.get(Club, club_id)
    if not club or not club.discord_guild_id:
        return jsonify({"msg": "Kein Discord-Server mit diesem Club verknüpft."}), 400
    status, res = bot_list_channels(club.discord_guild_id)
    return jsonify(res), status


@bot_bp.route("/api/clubs/<string:club_id>/discord/roles", methods=["GET"])
@jwt_required()
def club_list_discord_roles(club_id):
    user_id = get_jwt_identity()
    if not is_club_keymaster(user_id, club_id):
        return jsonify({"msg": "Keine Berechtigung."}), 403
    club = db.session.get(Club, club_id)
    if not club or not club.discord_guild_id:
        return jsonify({"msg": "Kein Discord-Server mit diesem Club verknüpft."}), 400
    status, res = bot_list_roles(club.discord_guild_id)
    return jsonify(res), status


@bot_bp.route("/api/clubs/<string:club_id>/discord/provision-match", methods=["POST"])
@jwt_required()
def club_provision_discord_match(club_id):
    """Creates a match role, assigns it to users with discord_id, creates a voice/text channel & moves players."""
    user_id = get_jwt_identity()
    if not is_club_keymaster(user_id, club_id):
        return jsonify({"msg": "Keine Berechtigung."}), 403
    club = db.session.get(Club, club_id)
    if not club or not club.discord_guild_id:
        return jsonify({"msg": "Kein Discord-Server mit diesem Club verknüpft."}), 400

    data = request.get_json() or {}
    room_name = (data.get("name") or "GTS-Match").strip()[:80]
    channel_type = (data.get("channel_type") or "voice").strip().lower()
    user_ids = data.get("user_ids") or []

    discord_member_ids = []
    for uid in user_ids:
        u = db.session.get(User, str(uid))
        if u and u.discord_id:
            discord_member_ids.append(u.discord_id)

    r_status, role_res = bot_create_role(club.discord_guild_id, name=f"Match: {room_name}")
    if r_status >= 400:
        return jsonify(role_res), r_status

    role_id = role_res.get("id")
    for did in discord_member_ids:
        bot_assign_role(club.discord_guild_id, did, role_id)

    c_status, chan_res = bot_create_channel(
        club.discord_guild_id,
        name=room_name,
        channel_type=channel_type,
        private_role_ids=[role_id] if role_id else [],
    )
    if c_status >= 400:
        return jsonify(chan_res), c_status

    move_res = None
    if channel_type == "voice" and discord_member_ids:
        _, move_res = bot_move_players(club.discord_guild_id, chan_res["id"], discord_member_ids)

    return jsonify({
        "msg": "Discord Match-Raum erstellt!",
        "role": role_res,
        "channel": chan_res,
        "voice_move": move_res,
    }), 201
