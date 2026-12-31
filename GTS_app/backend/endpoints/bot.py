import hmac
import os
import uuid
from datetime import datetime, timedelta
from functools import wraps
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import func

from extensions import db
from models import (
    Announcement,
    ArmyList,
    Campaign,
    Club,
    CommentEntityType,
    CommentSource,
    Event,
    Game,
    GameFormat,
    GamePlayer,
    GameStatus,
    GameSystemConfig,
    MatchStatus,
    MirroredComment,
    Tournament,
    TournamentMatch,
    TournamentParticipant,
    User,
)
from .club import find_available_club_tables
from .games import (
    _ensure_default_game_systems,
    _resolve_required_table_type,
    validate_and_resolve_army_list,
)
from .utils import (
    log,
    is_app_admin,
    is_banned_from_club,
    is_club_keymaster,
    is_club_only_venue,
    is_approved_club_member_or_staff,
)
from services.discord import (
    bot_list_channels,
    bot_list_guilds,
    bot_list_roles,
    bot_provision_guild,
    bot_create_role,
    bot_assign_role,
    bot_create_channel,
    bot_move_players,
    bot_set_locale,
    bot_set_nickname,
    club_has_active_subscription,
    create_game_webhook,
    update_game_webhook,
    update_event_webhook,
    update_tournament_match_widget,
)
from services.leagues import sync_game_league_associations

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


def _require_active_club_for_guild(guild_id: str) -> tuple[Club | None, tuple | None]:
    """Resolves the club linked to guild_id and enforces an active subscription."""
    club = _resolve_club_by_guild(guild_id)
    if not club:
        return None, (
            jsonify({
                "msg": "No club linked to this Discord server. Link it in GameTableSync -> My Store / Club -> Discord."
            }),
            404,
        )
    if not club_has_active_subscription(club):
        return None, (
            jsonify({
                "msg": f"{club.name} requires an active GameTableSync subscription to use the Discord bot."
            }),
            403,
        )
    return club, None


def _bot_install_url(client_id_override: str | None = None) -> str | None:
    explicit = (os.environ.get("DISCORD_BOT_INVITE_URL") or "").strip()
    if explicit:
        return explicit
    client_id = (client_id_override or os.environ.get("DISCORD_CLIENT_ID") or "").strip()
    if not client_id:
        return None
    return (
        f"https://discord.com/oauth2/authorize?client_id={client_id}"
        "&permissions=327240739856&scope=bot%20applications.commands"
    )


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
        "subscription_active": club_has_active_subscription(club),
        "discord_bot_access_level": club.tier_limits.get("discord_bot_access_level", "basic"),
        "discord_config": club.discord_config or {},
    }), 200


@bot_bp.route("/api/bot/guilds/<string:guild_id>/sync-structure", methods=["POST"])
@_require_bot_service_token
def bot_sync_guild_structure(guild_id):
    """Persists channel/forum IDs auto-provisioned by /update into club.discord_config."""
    club, err = _require_active_club_for_guild(guild_id)
    if err:
        return err

    data = request.get_json(silent=True) or {}
    updates = data.get("config_updates") or {}
    if isinstance(updates, dict) and updates:
        cfg = dict(club.discord_config or {})
        allowed = (
            "gts_category_id",
            "gts_channel_id",
            "gamefinder_forum_id",
            "gamefinder_panel_channel_id",
            "announcements_channel_id",
            "events_channel_id",
            "tournaments_forum_id",
            "forum_channel_id",
            "campaigns_forum_id",
            "linked_role_id",
        )
        for k in allowed:
            if k in updates and updates[k]:
                cfg[k] = str(updates[k])
        club.discord_config = cfg
        db.session.commit()

    return jsonify({"synced": True, "discord_config": club.discord_config or {}}), 200


@bot_bp.route("/api/bot/guilds/<string:guild_id>/linked-members", methods=["POST"])
@_require_bot_service_token
def bot_resolve_linked_members(guild_id):
    """
    Given a list of Discord user IDs on a linked club server, returns which ones
    have an active GameTableSync account linked so the bot can assign the GTS-Linked role.
    """
    club, err = _require_active_club_for_guild(guild_id)
    if err:
        return err

    data = request.get_json(silent=True) or {}
    raw_ids = data.get("discord_user_ids") or []
    clean_ids = list({str(x).strip() for x in raw_ids if str(x).strip().isdigit()})
    if not clean_ids:
        return jsonify({"linked_discord_ids": [], "count": 0}), 200

    matched = (
        db.session.query(User.discord_id)
        .filter(User.discord_id.in_(clean_ids))
        .all()
    )
    linked_ids = [row[0] for row in matched if row[0]]
    return jsonify({
        "club_id": club.id,
        "linked_discord_ids": linked_ids,
        "count": len(linked_ids),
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

    if not club_has_active_subscription(club):
        return jsonify({"msg": f"{club.name} requires an active subscription to connect the Discord bot."}), 403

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
    club, err = _require_active_club_for_guild(guild_id)
    if err:
        return err

    now = datetime.utcnow()
    games = (
        Game.query.filter(Game.club_id == club.id, Game.end_time >= now)
        .order_by(Game.start_time.asc())
        .limit(10)
        .all()
    )
    return jsonify({"club_id": club.id, "games": [_serialize_bot_game(g) for g in games]}), 200


@bot_bp.route("/api/bot/guilds/<string:guild_id>/game-options", methods=["GET"])
@_require_bot_service_token
def bot_guild_game_options(guild_id):
    """
    Returns the club's available pickup game systems (mirroring the website CreateChallengeModal),
    club virtual mode, and the Discord user's linked GTS army lists / decks.
    """
    club, err = _require_active_club_for_guild(guild_id)
    if err:
        return err

    _ensure_default_game_systems()
    all_active = (
        GameSystemConfig.query.filter_by(is_active=True)
        .filter(GameSystemConfig.category != "rpg")
        .order_by(GameSystemConfig.name.asc())
        .all()
    )
    by_lower = {s.name.lower(): s for s in all_active}

    club_systems_raw = [str(x).strip() for x in (club.game_systems or []) if str(x).strip()]
    club_cats = {str(c).strip().lower() for c in (club.categories or []) if str(c).strip()}

    selected_systems: list[dict] = []
    seen_lower: set[str] = set()

    if club_systems_raw:
        for sys_name in club_systems_raw:
            key = sys_name.lower()
            if key in seen_lower:
                continue
            cfg = by_lower.get(key)
            if cfg:
                if cfg.category == "rpg":
                    continue
                seen_lower.add(key)
                selected_systems.append({
                    "name": cfg.name,
                    "category": cfg.category,
                    "uses_points": bool(cfg.uses_points),
                    "default_points": cfg.default_points,
                    "uses_army_lists": bool(cfg.uses_army_lists),
                })
            else:
                inferred_cat = _resolve_required_table_type(sys_name, None)
                if inferred_cat == "rpg":
                    continue
                seen_lower.add(key)
                selected_systems.append({
                    "name": sys_name[:64],
                    "category": inferred_cat,
                    "uses_points": inferred_cat == "wargaming",
                    "default_points": 2000 if inferred_cat == "wargaming" else None,
                    "uses_army_lists": inferred_cat == "wargaming",
                })

    if not selected_systems:
        for cfg in all_active:
            if club_cats and cfg.category not in club_cats:
                continue
            selected_systems.append({
                "name": cfg.name,
                "category": cfg.category,
                "uses_points": bool(cfg.uses_points),
                "default_points": cfg.default_points,
                "uses_army_lists": bool(cfg.uses_army_lists),
            })

    if not selected_systems:
        for cfg in all_active:
            selected_systems.append({
                "name": cfg.name,
                "category": cfg.category,
                "uses_points": bool(cfg.uses_points),
                "default_points": cfg.default_points,
                "uses_army_lists": bool(cfg.uses_army_lists),
            })

    discord_uid = (request.args.get("discord_user_id") or "").strip()
    user = _resolve_user_by_discord_id(discord_uid) if discord_uid else None
    user_lists: list[dict] = []
    if user:
        rows = (
            ArmyList.query.filter_by(user_id=user.id)
            .order_by(ArmyList.created_at.desc())
            .limit(40)
            .all()
        )
        for al in rows:
            user_lists.append({
                "id": al.id,
                "name": al.name,
                "system": al.system,
                "points": al.points,
            })

    wargaming_systems = [s for s in selected_systems if s["category"] == "wargaming"][:25]
    tcg_systems = [s for s in selected_systems if s["category"] == "tcg"][:25]
    other_systems = [
        s for s in selected_systems if s["category"] not in ("wargaming", "tcg")
    ][:25]
    grouped_systems = wargaming_systems + tcg_systems + other_systems

    return jsonify({
        "club": {
            "id": club.id,
            "name": club.name,
            "is_virtual": bool(getattr(club, "is_virtual", False)),
            "opening_hours_on_request": bool(getattr(club, "opening_hours_on_request", False)),
            "allow_virtual_games": bool(club.accepts_virtual_games),
            "categories": list(club.categories or []),
            "game_systems": list(club.game_systems or []),
        },
        "systems": grouped_systems,
        "user_linked": bool(user),
        "user_lists": user_lists,
    }), 200


@bot_bp.route("/api/bot/guilds/<string:guild_id>/games", methods=["POST"])
@_require_bot_service_token
def bot_create_guild_game(guild_id):
    """Creates a Pick-Up Game from the Discord interactive wizard, mirroring POST /api/games."""
    club, err = _require_active_club_for_guild(guild_id)
    if err:
        return err

    _ensure_default_game_systems()
    data = request.get_json() or {}
    user = _resolve_user_by_discord_id(str(data.get("discord_user_id") or ""))
    if not user:
        return jsonify({
            "msg": "Link your Discord account under GameTableSync -> Account Settings first."
        }), 401

    if is_banned_from_club(user.id, club.id):
        return jsonify({"msg": "You are banned from this club."}), 403

    if is_club_only_venue(club) and not is_approved_club_member_or_staff(user.id, club.id):
        return jsonify({
            "msg": "Only approved club members can create pick-up games in this club."
        }), 403

    system = (data.get("system") or "").strip()[:64]
    if not system:
        return jsonify({"msg": "Please select a game system."}), 400

    sys_cfg = GameSystemConfig.query.filter(
        func.lower(GameSystemConfig.name) == system.lower()
    ).first()
    required_table_type = _resolve_required_table_type(
        system, data.get("required_table_type") or (sys_cfg.category if sys_cfg else None)
    )
    uses_points = bool(sys_cfg.uses_points) if sys_cfg else (required_table_type == "wargaming")
    uses_army_lists = bool(sys_cfg.uses_army_lists) if sys_cfg else (required_table_type == "wargaming")

    format_type = (data.get("format_type") or "1v1").strip()[:10]
    if format_type not in (GameFormat.ONE_VS_ONE.value, GameFormat.TWO_VS_TWO.value):
        format_type = GameFormat.ONE_VS_ONE.value

    raw_points = data.get("points")
    if uses_points:
        if raw_points not in (None, ""):
            try:
                points = int(raw_points)
            except (TypeError, ValueError):
                points = sys_cfg.default_points if sys_cfg else 2000
        else:
            points = sys_cfg.default_points if sys_cfg else 2000
    else:
        points = None

    description = (data.get("description") or "").strip()[:1000] or None
    army_list_id = (data.get("army_list_id") or "").strip() or None
    is_open_list = bool(data.get("is_open_list", False)) if (uses_army_lists and army_list_id) else False

    faction_id = None
    custom_army = (data.get("army") or "").strip()[:120] or None
    if army_list_id and uses_army_lists:
        _, faction_id, resolved_army, list_err = validate_and_resolve_army_list(
            str(army_list_id), user.id, system, points
        )
        if list_err:
            return jsonify({"msg": list_err}), 400
        custom_army = resolved_army or custom_army
    else:
        army_list_id = None
        if not custom_army:
            custom_army = system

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

    if getattr(club, "is_virtual", False):
        free_tables = []
        is_virtual = True
    else:
        is_virtual = bool(data.get("is_virtual", False))
        if not is_virtual:
            free_tables = find_available_club_tables(
                club.id, required_table_type, start_time, end_time
            )
            if not free_tables:
                return jsonify({
                    "msg": f"No free '{required_table_type.upper()}' tables available at that time. Choose another slot or switch to Online / Virtual."
                }), 400
        else:
            free_tables = []

    is_approved = (
        True
        if is_virtual
        or (
            (not is_club_only_venue(club) and not getattr(club, "opening_hours_on_request", False))
            or is_club_keymaster(user.id, club.id)
        )
        else False
    )

    # Associate Discord virtual games with the club by default ONLY when the club allows virtual games.
    # Otherwise club_id stays None so the game auto-associates with all running leagues containing all match players.
    assigned_club_id = club.id if (not is_virtual or club.accepts_virtual_games) else None

    new_game = Game(
        system=system,
        is_structured=False,
        is_open_list=is_open_list,
        format_type=format_type,
        points=points,
        description=description,
        start_time=start_time,
        end_time=end_time,
        status=GameStatus.OPEN.value,
        club_id=assigned_club_id,
        required_table_type=required_table_type,
        table_id=free_tables[0].id if (free_tables and not is_virtual) else None,
        is_virtual=is_virtual,
        is_approved=is_approved,
        created_by_id=user.id,
    )
    db.session.add(new_game)
    db.session.flush()

    creator_player = GamePlayer(
        game_id=new_game.id,
        user_id=user.id,
        faction_id=faction_id,
        custom_army=custom_army,
        army_list_id=army_list_id,
        team="Team 1" if format_type == GameFormat.TWO_VS_TWO.value else None,
    )
    db.session.add(creator_player)
    db.session.flush()

    create_game_webhook(new_game, target_club=club)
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

    if game.club and not club_has_active_subscription(game.club):
        return jsonify({"msg": f"{game.club.name} requires an active subscription to use the Discord bot."}), 403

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
        removed_ids = [user.discord_id] if user.discord_id else None
        update_game_webhook(game, removed_discord_ids=removed_ids)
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

    player = GamePlayer(game_id=game.id, user_id=user.id, team="Team 2" if game.format_type == GameFormat.TWO_VS_TWO.value else None)
    db.session.add(player)
    if game.is_virtual and len(current_players) + 1 >= max_players:
        game.status = GameStatus.MATCHED.value

    db.session.flush()
    if game.status == GameStatus.MATCHED.value:
        sync_game_league_associations(game)

    db.session.commit()
    update_game_webhook(game)
    return jsonify({"msg": "Joined the game!", "joined": True, "game": _serialize_bot_game(game)}), 200


@bot_bp.route("/api/bot/guilds/<string:guild_id>/events", methods=["GET"])
@_require_bot_service_token
def bot_list_guild_events(guild_id):
    club, err = _require_active_club_for_guild(guild_id)
    if err:
        return err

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

    if event.club and not club_has_active_subscription(event.club):
        return jsonify({"msg": f"{event.club.name} requires an active subscription to use the Discord bot."}), 403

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
    club, err = _require_active_club_for_guild(guild_id)
    if err:
        return err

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
    if match.tournament and match.tournament.club and not club_has_active_subscription(match.tournament.club):
        return jsonify({"msg": f"{match.tournament.club.name} requires an active subscription to use the Discord bot."}), 403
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
        if club and not club_has_active_subscription(club):
            return jsonify({"received": True, "mirrored": False, "reason": "subscription_inactive"}), 200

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
            "subscription_active": club_has_active_subscription(club),
            "tier": club.tier,
            "bot_invite_url": _bot_install_url(),
            "discord_guild_id": club.discord_guild_id,
            "discord_invite_url": club.discord_invite_url,
            "discord_config": club.discord_config or {},
        }), 200

    if not club_has_active_subscription(club):
        return jsonify({"msg": "Ein aktives Abo ist erforderlich, um die Discord-Integration zu konfigurieren."}), 403

    data = request.get_json(silent=True) or {}
    cfg = dict(club.discord_config or {})
    allowed_keys = (
        "gts_category_id",
        "gts_channel_id",
        "gamefinder_forum_id",
        "gamefinder_channel_id",
        "gamefinder_panel_channel_id",
        "announcements_channel_id",
        "events_channel_id",
        "tournaments_forum_id",
        "forum_channel_id",
        "campaigns_forum_id",
        "staff_channel_id",
        "linked_role_id",
        "member_role_id",
        "custom_bot_name",
        "locale",
        "allow_unlinked_chat",
    )
    for k in allowed_keys:
        if k in data:
            cfg[k] = data[k]
    if cfg.get("tournaments_forum_id") and not cfg.get("forum_channel_id"):
        cfg["forum_channel_id"] = cfg["tournaments_forum_id"]

    club.discord_config = cfg
    if "discord_invite_url" in data:
        club.discord_invite_url = (data.get("discord_invite_url") or "").strip()[:256] or None
    db.session.commit()

    if club.discord_guild_id and cfg.get("locale"):
        bot_set_locale(club.discord_guild_id, str(cfg["locale"]))

    nickname_warning = None
    if club.discord_guild_id and "custom_bot_name" in data:
        n_status, n_res = bot_set_nickname(club.discord_guild_id, cfg.get("custom_bot_name"))
        if n_status >= 400:
            nickname_warning = n_res.get("error") or n_res.get("msg")

    return jsonify({
        "msg": (
            f"Discord-Konfiguration gespeichert! (Bot-Nickname Hinweis: {nickname_warning})"
            if nickname_warning
            else "Discord-Konfiguration gespeichert!"
        ),
        "nickname_warning": nickname_warning,
        "discord_guild_id": club.discord_guild_id,
        "discord_config": club.discord_config,
    }), 200


@bot_bp.route("/api/clubs/<string:club_id>/discord/available-guilds", methods=["GET"])
@jwt_required()
def club_list_available_discord_guilds(club_id):
    """Lists Discord servers where the GTS bot is installed so the club owner can link via the frontend."""
    user_id = get_jwt_identity()
    if not is_club_keymaster(user_id, club_id):
        return jsonify({"msg": "Keine Berechtigung."}), 403
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"msg": "Club nicht gefunden."}), 404
    if not club_has_active_subscription(club):
        return jsonify({"msg": "Ein aktives Abo ist für die Discord-Bot-Verknüpfung erforderlich."}), 403

    user = db.session.get(User, user_id)
    # SudoAdmin taking over a store can see & link any unlinked server the bot is on
    member_filter = None if is_app_admin() else (user.discord_id if user and user.discord_id else None)
    status, res = bot_list_guilds(member_filter)
    if status >= 400:
        return jsonify(res), status

    taken_guild_ids = {
        str(c.discord_guild_id)
        for c in Club.query.filter(Club.discord_guild_id.isnot(None), Club.id != club.id).all()
    }
    guilds = [
        g for g in (res.get("guilds") or [])
        if str(g.get("id")) not in taken_guild_ids
    ]
    return jsonify({
        "guilds": guilds,
        "user_has_discord_id": bool(user and user.discord_id),
        "bot_invite_url": _bot_install_url(res.get("bot_client_id")),
    }), 200


@bot_bp.route("/api/clubs/<string:club_id>/discord/link", methods=["POST", "DELETE"])
@jwt_required()
def club_link_or_unlink_discord_guild(club_id):
    """Links (or unlinks) a Discord server directly from the web frontend, requiring an active subscription."""
    user_id = get_jwt_identity()
    if not is_club_keymaster(user_id, club_id):
        return jsonify({"msg": "Keine Berechtigung."}), 403
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"msg": "Club nicht gefunden."}), 404

    if request.method == "DELETE":
        club.discord_guild_id = None
        db.session.commit()
        return jsonify({"msg": "Discord-Server getrennt.", "discord_guild_id": None}), 200

    if not club_has_active_subscription(club):
        return jsonify({"msg": "Ein aktives Abo ist erforderlich, um einen Discord-Server zu verknüpfen."}), 403

    data = request.get_json(silent=True) or {}
    guild_id = str(data.get("discord_guild_id") or "").strip()
    if not guild_id or not guild_id.isdigit():
        return jsonify({"msg": "Bitte wähle einen gültigen Discord-Server (numerische Server-ID) aus."}), 400

    existing_other = Club.query.filter(
        Club.discord_guild_id == guild_id, Club.id != club.id
    ).first()
    if existing_other:
        return jsonify({"msg": f"Dieser Discord-Server ist bereits mit '{existing_other.name}' verknüpft."}), 409

    club.discord_guild_id = guild_id
    db.session.commit()

    provision_result = None
    if data.get("auto_setup", True):
        p_status, p_res = bot_provision_guild(guild_id, club.discord_config or {})
        if p_status < 400 and isinstance(p_res, dict):
            provision_result = p_res
            updates = p_res.get("config_updates") or {}
            if updates:
                cfg = dict(club.discord_config or {})
                cfg.update(updates)
                club.discord_config = cfg
                db.session.commit()

    return jsonify({
        "msg": "Discord-Server verknüpft!",
        "discord_guild_id": club.discord_guild_id,
        "discord_config": club.discord_config or {},
        "provision": provision_result,
    }), 200


@bot_bp.route("/api/clubs/<string:club_id>/discord/setup", methods=["POST"])
@jwt_required()
def club_provision_discord_structure(club_id):
    """Triggers the bot to verify & auto-create the GTS category, main hub channel & dedicated forums."""
    user_id = get_jwt_identity()
    if not is_club_keymaster(user_id, club_id):
        return jsonify({"msg": "Keine Berechtigung."}), 403
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"msg": "Club nicht gefunden."}), 404
    if not club_has_active_subscription(club):
        return jsonify({"msg": "Ein aktives Abo ist erforderlich."}), 403
    if not club.discord_guild_id:
        return jsonify({"msg": "Kein Discord-Server mit diesem Club verknüpft."}), 400

    status, res = bot_provision_guild(club.discord_guild_id, club.discord_config or {})
    if status >= 400:
        return jsonify(res), status

    updates = res.get("config_updates") or {}
    if updates:
        cfg = dict(club.discord_config or {})
        cfg.update(updates)
        club.discord_config = cfg
        db.session.commit()

    return jsonify({
        "msg": "Server-Setup geprüft & synchronisiert!",
        "provision": res,
        "discord_config": club.discord_config or {},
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
    if not club_has_active_subscription(club):
        return jsonify({"msg": "Ein aktives Abo ist erforderlich."}), 403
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
    if not club_has_active_subscription(club):
        return jsonify({"msg": "Ein aktives Abo ist erforderlich."}), 403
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
    if not club_has_active_subscription(club):
        return jsonify({"msg": "Ein aktives Abo ist erforderlich."}), 403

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
