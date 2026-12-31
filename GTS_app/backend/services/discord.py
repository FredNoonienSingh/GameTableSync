import os
import sys
import json
import requests

from models.enums import GameFormat, GameStatus, MatchStatus


def log(msg):
    print(msg, file=sys.stderr, flush=True)


def _bot_base_url() -> str:
    return (os.environ.get("DISCORD_BOT_URL") or "http://discord-bot:8080").rstrip("/")


def _bot_headers() -> dict[str, str]:
    headers = {"Content-Type": "application/json"}
    token = (os.environ.get("DISCORD_BOT_SERVICE_TOKEN") or "").strip()
    if token:
        headers["X-Bot-Service-Token"] = token
    return headers


def _bot_bridge_enabled() -> bool:
    return bool((os.environ.get("DISCORD_BOT_SERVICE_TOKEN") or "").strip())


def _bot_request(
    method: str,
    path: str,
    payload: dict | None = None,
    *,
    timeout: float = 6.0,
) -> tuple[int, dict]:
    url = f"{_bot_base_url()}{path}"
    try:
        res = requests.request(method, url, headers=_bot_headers(), json=payload, timeout=timeout)
        try:
            body = res.json()
        except Exception:
            body = {"raw": res.text}
        return res.status_code, body
    except Exception as e:
        log(f"DEBUG [Discord Bot Bridge]: {method} {path} failed: {e}")
        return 503, {"error": str(e)}


def bot_list_channels(guild_id: str) -> tuple[int, dict]:
    return _bot_request("GET", f"/guilds/{guild_id}/channels")


def bot_list_roles(guild_id: str) -> tuple[int, dict]:
    return _bot_request("GET", f"/guilds/{guild_id}/roles")


def bot_list_guilds(discord_user_id: str | None = None) -> tuple[int, dict]:
    qs = f"?discord_user_id={discord_user_id}" if discord_user_id else ""
    return _bot_request("GET", f"/guilds{qs}")


def bot_provision_guild(guild_id: str, existing_config: dict | None = None) -> tuple[int, dict]:
    return _bot_request(
        "POST",
        f"/guilds/{guild_id}/provision",
        {"existing_config": existing_config or {}},
    )


def bot_broadcast_blog_post(
    *,
    post_key: str,
    audience_tone: str,
    landing_url: str,
    locales: dict,
    club_channel_map: dict[str, str] | None = None,
) -> tuple[int, dict]:
    if not _bot_bridge_enabled():
        return 503, {"error": "DISCORD_BOT_SERVICE_TOKEN is not configured."}
    return _bot_request(
        "POST",
        "/broadcast/blog",
        {
            "post_key": post_key,
            "audience_tone": audience_tone,
            "landing_url": landing_url,
            "locales": locales,
            "club_channel_map": club_channel_map or {},
        },
        timeout=25.0,
    )


def bot_sync_thread_participants(
    guild_id: str,
    thread_id: str,
    *,
    add_member_ids: list[str] | None = None,
    remove_member_ids: list[str] | None = None,
) -> tuple[int, dict]:
    return _bot_request(
        "POST",
        f"/guilds/{guild_id}/threads/{thread_id}/participants",
        {
            "add_member_ids": [str(x) for x in (add_member_ids or []) if x],
            "remove_member_ids": [str(x) for x in (remove_member_ids or []) if x],
        },
    )


def club_has_active_subscription(club) -> bool:
    """Returns True only when the club has an active, non-expired commercial/club license."""
    if not club:
        return False
    lic = getattr(club, "license", None)
    if not lic:
        return False
    return str(getattr(lic, "status", "")).lower() == "active" and not bool(
        getattr(lic, "is_expired", False)
    )


def bot_send_message(
    guild_id: str,
    channel_id: str,
    *,
    content: str | None = None,
    embed: dict | None = None,
    embeds: list | None = None,
    panel: dict | None = None,
) -> tuple[int, dict]:
    payload = {"channel_id": str(channel_id), "content": content, "embed": embed, "embeds": embeds}
    if panel:
        payload["panel"] = panel
    return _bot_request("POST", f"/guilds/{guild_id}/messages", payload)


def bot_edit_message(
    guild_id: str,
    channel_id: str,
    message_id: str,
    *,
    content: str | None = None,
    embed: dict | None = None,
    embeds: list | None = None,
    panel: dict | None = None,
) -> tuple[int, dict]:
    payload = {"channel_id": str(channel_id), "content": content, "embed": embed, "embeds": embeds}
    if panel:
        payload["panel"] = panel
    return _bot_request("PATCH", f"/guilds/{guild_id}/messages/{message_id}", payload)


def bot_pin_message(guild_id: str, channel_id: str, message_id: str, *, pinned: bool = True) -> tuple[int, dict]:
    return _bot_request(
        "PUT",
        f"/guilds/{guild_id}/channels/{channel_id}/messages/{message_id}/pin",
        {"pinned": pinned},
    )


def bot_create_thread(
    guild_id: str,
    channel_id: str,
    *,
    name: str,
    content: str | None = None,
    embed: dict | None = None,
    tag_names: list[str] | None = None,
    panel: dict | None = None,
) -> tuple[int, dict]:
    payload = {"channel_id": str(channel_id), "name": name, "content": content, "embed": embed}
    if tag_names:
        payload["tag_names"] = tag_names
    if panel:
        payload["panel"] = panel
    return _bot_request("POST", f"/guilds/{guild_id}/threads", payload)


def bot_update_thread(
    guild_id: str,
    thread_id: str,
    *,
    name: str | None = None,
    archived: bool | None = None,
    locked: bool | None = None,
    tag_names: list[str] | None = None,
) -> tuple[int, dict]:
    payload: dict = {}
    if name is not None:
        payload["name"] = name
    if archived is not None:
        payload["archived"] = archived
    if locked is not None:
        payload["locked"] = locked
    if tag_names is not None:
        payload["tag_names"] = tag_names
    return _bot_request("PATCH", f"/guilds/{guild_id}/threads/{thread_id}", payload)


def bot_send_thread_webhook_message(
    guild_id: str,
    thread_id: str,
    *,
    content: str,
    username: str | None = None,
    avatar_url: str | None = None,
    embed: dict | None = None,
) -> tuple[int, dict]:
    return _bot_request(
        "POST",
        f"/guilds/{guild_id}/threads/{thread_id}/webhook-message",
        {
            "content": content,
            "username": username,
            "avatar_url": avatar_url,
            "embed": embed,
        },
    )


def bot_edit_thread_webhook_message(
    guild_id: str, thread_id: str, message_id: str, *, content: str
) -> tuple[int, dict]:
    return _bot_request(
        "PATCH",
        f"/guilds/{guild_id}/threads/{thread_id}/webhook-message/{message_id}",
        {"content": content},
    )


def bot_delete_thread_webhook_message(
    guild_id: str, thread_id: str, message_id: str
) -> tuple[int, dict]:
    return _bot_request(
        "DELETE",
        f"/guilds/{guild_id}/threads/{thread_id}/webhook-message/{message_id}",
    )


def bot_get_locale(guild_id: str) -> tuple[int, dict]:
    return _bot_request("GET", f"/guilds/{guild_id}/locale")


def bot_set_locale(guild_id: str, locale: str) -> tuple[int, dict]:
    return _bot_request("PUT", f"/guilds/{guild_id}/locale", {"locale": locale})


def bot_set_nickname(guild_id: str, nickname: str | None) -> tuple[int, dict]:
    return _bot_request("PUT", f"/guilds/{guild_id}/nickname", {"nickname": nickname or ""})


def bot_create_role(guild_id: str, *, name: str, color: str | None = None, hoist: bool = False, mentionable: bool = True) -> tuple[int, dict]:
    return _bot_request("POST", f"/guilds/{guild_id}/roles", {"name": name, "color": color, "hoist": hoist, "mentionable": mentionable})


def bot_update_role(guild_id: str, role_id: str, **kwargs) -> tuple[int, dict]:
    return _bot_request("PUT", f"/guilds/{guild_id}/roles/{role_id}", kwargs)


def bot_delete_role(guild_id: str, role_id: str) -> tuple[int, dict]:
    return _bot_request("DELETE", f"/guilds/{guild_id}/roles/{role_id}")


def bot_assign_role(guild_id: str, member_id: str, role_id: str) -> tuple[int, dict]:
    return _bot_request("PUT", f"/guilds/{guild_id}/members/{member_id}/roles/{role_id}")


def bot_remove_role(guild_id: str, member_id: str, role_id: str) -> tuple[int, dict]:
    return _bot_request("DELETE", f"/guilds/{guild_id}/members/{member_id}/roles/{role_id}")


def bot_create_channel(guild_id: str, *, name: str, channel_type: str = "text", category_id: str | None = None, topic: str | None = None, private_role_ids: list[str] | None = None, private_member_ids: list[str] | None = None) -> tuple[int, dict]:
    return _bot_request(
        "POST",
        f"/guilds/{guild_id}/channels",
        {
            "name": name,
            "type": channel_type,
            "category_id": category_id,
            "topic": topic,
            "private_role_ids": private_role_ids or [],
            "private_member_ids": private_member_ids or [],
        },
    )


def bot_delete_channel(guild_id: str, channel_id: str) -> tuple[int, dict]:
    return _bot_request("DELETE", f"/guilds/{guild_id}/channels/{channel_id}")


def bot_move_players(guild_id: str, channel_id: str, member_ids: list[str]) -> tuple[int, dict]:
    return _bot_request("POST", f"/guilds/{guild_id}/voice/move", {"channel_id": str(channel_id), "member_ids": [str(m) for m in member_ids]})


def format_discord_user(user):
    if not user:
        return "Unbekannt"
    discord_id = getattr(user, "discord_id", None)
    if discord_id and str(discord_id).strip().isdigit():
        return f"**{user.display_name}** (<@{str(discord_id).strip()}>)"
    discord_acc = getattr(user, "discord_account", None)
    if discord_acc:
        clean_acc = discord_acc.strip()
        if clean_acc.isdigit():
            return f"**{user.display_name}** (<@{clean_acc}>)"
        handle = clean_acc if clean_acc.startswith("@") else f"@{clean_acc}"
        return f"**{user.display_name}** ({handle})"
    return f"**{user.display_name}**"


def build_game_embed(game):
    participations = game.participations.all()
    max_players = 2 if game.format_type == GameFormat.ONE_VS_ONE.value else 4
    is_matched = game.status == GameStatus.MATCHED.value or len(participations) >= max_players

    if not game.is_virtual and not game.is_approved:
        color = 16098851
    elif is_matched:
        color = 3492704
    else:
        color = 3066993

    player_lines = []
    for p in participations:
        army = p.faction.name if p.faction else (p.custom_army or "Unbekannte Armee")
        user_str = format_discord_user(p.user)
        team_prefix = f"[{p.team}] " if game.format_type == GameFormat.TWO_VS_TWO.value and p.team else ""
        player_lines.append(f"• {team_prefix}{user_str} — *{army}*")

    empty_slots = max(0, max_players - len(participations))
    for _ in range(empty_slots):
        player_lines.append("• *Freier Slot (Wartet auf Mitspieler...)*")

    player_text = "\n".join(player_lines) if player_lines else "*Wartet auf Gegner...*"

    if game.is_virtual:
        location = "🌐 Virtuell (TTS / Online)"
        approval_status = "✅ Keine Freigabe nötig (Online)"
    else:
        location = "🏠 Physisch (Clubhaus Tisch)"
        if game.is_approved:
            approval_status = "✅ Genehmigt (Schlüsselmeister bestätigt)"
        else:
            approval_status = "⏳ Wartet auf Schlüsselmeister-Freigabe"

    status_display = (
        "🔒 Vollzählig (Matched)"
        if is_matched
        else f"🟢 Offen ({len(participations)}/{max_players} Spieler)"
    )
    formatted_time = (
        game.start_time.strftime("%d.%m.%Y um %H:%M Uhr")
        if game.start_time
        else "Unbekannt"
    )
    points_str = f" ({game.points} Pkt)" if game.points else ""

    frontend_url = (os.environ.get("FRONTEND_URL") or "").strip().rstrip("/")
    game_link = f"{frontend_url}/games"

    return {
        "title": f"⚔️ Spielersuche: {game.system}{points_str}",
        "url": game_link,
        "description": game.description or "Keine speziellen Details angegeben.",
        "color": color,
        "fields": [
            {"name": "📅 Datum & Uhrzeit", "value": formatted_time, "inline": True},
            {"name": "🎲 Format", "value": game.format_type, "inline": True},
            {"name": "📍 Austragungsort", "value": location, "inline": False},
            {"name": "🔑 Tisch-Freigabe", "value": approval_status, "inline": True},
            {"name": "📊 Match-Status", "value": status_display, "inline": True},
            {"name": "🛡️ Aufstellung", "value": player_text, "inline": False},
        ],
        "footer": {"text": "Klicke auf den Titel, um über das Dashboard beizutreten"},
    }


def _resolve_club_channel(entity, key: str, override_club=None) -> tuple[str | None, str | None]:
    club = override_club if override_club is not None else getattr(entity, "club", None)
    if not club or not getattr(club, "discord_guild_id", None):
        return None, None
    if not club_has_active_subscription(club):
        return None, None
    cfg = club.discord_config or {}
    return str(club.discord_guild_id), (cfg.get(key) or None)


def _game_participant_discord_ids(game) -> list[str]:
    ids: list[str] = []
    for p in game.participations.all():
        did = getattr(p.user, "discord_id", None) if p.user else None
        if did:
            ids.append(str(did))
    return ids


def create_game_webhook(game, *, target_club=None):
    embed = build_game_embed(game)
    guild_id, forum_id = _resolve_club_channel(game, "gamefinder_forum_id", override_club=target_club)
    if not forum_id:
        guild_id, forum_id = _resolve_club_channel(game, "gamefinder_channel_id", override_club=target_club)

    if guild_id and forum_id and _bot_bridge_enabled():
        is_matched = game.status == GameStatus.MATCHED.value
        points_suffix = f" ({game.points} pts)" if game.points else ""
        thread_title = f"{game.system}{points_suffix} — {game.format_type}"[:100]
        tags = [game.system, "Matched" if is_matched else "Open"]
        status, res = bot_create_thread(
            guild_id,
            forum_id,
            name=thread_title,
            embed=embed,
            tag_names=tags,
            panel={"type": "game", "id": str(game.id)},
        )
        if status in (200, 201) and res.get("thread_id"):
            game.discord_channel_id = str(res.get("channel_id") or forum_id)
            game.discord_thread_id = str(res["thread_id"])
            game.discord_message_id = str(res.get("message_id") or "")
            participant_ids = _game_participant_discord_ids(game)
            if participant_ids:
                bot_sync_thread_participants(
                    guild_id, game.discord_thread_id, add_member_ids=participant_ids
                )
            return

        # Fallback: post plain message with persistent control panel if channel doesn't allow threads
        status, res = bot_send_message(
            guild_id, forum_id, embed=embed, panel={"type": "game", "id": str(game.id)}
        )
        if status in (200, 201) and res.get("id"):
            game.discord_channel_id = str(forum_id)
            game.discord_message_id = str(res["id"])
            return

    webhook_url = os.environ.get("GAMEFINDER")
    log(
        f"DEBUG [Discord]: create_game_webhook for Game ID {game.id} | URL set: {bool(webhook_url)}"
    )
    if not webhook_url:
        log("DEBUG [Discord]: GAMEFINDER is empty or missing in container env!")
        return

    url = f"{webhook_url}?wait=true"
    payload = {
        "username": "Matchmaking Auspex",
        "embeds": [embed],
    }

    try:
        log("DEBUG [Discord]: Sending POST to Discord webhook...")
        response = requests.post(url, json=payload, timeout=5.0)
        log(f"DEBUG [Discord]: POST status={response.status_code}, body={response.text}")
        if response.status_code in [200, 201]:
            message_data = response.json()
            game.discord_message_id = message_data.get("id")
            log(f"DEBUG [Discord]: Stored discord_message_id={game.discord_message_id}")
    except Exception as e:
        log(f"DEBUG [Discord Webhook Error]: {e}")


def update_game_webhook(game, *, removed_discord_ids: list[str] | None = None):
    embed = build_game_embed(game)
    guild_id, chan_id = _resolve_club_channel(game, "gamefinder_forum_id")
    if not chan_id:
        guild_id, chan_id = _resolve_club_channel(game, "gamefinder_channel_id")
    target_channel = game.discord_thread_id or game.discord_channel_id or chan_id

    if guild_id and target_channel and game.discord_message_id and _bot_bridge_enabled():
        status, _ = bot_edit_message(
            guild_id,
            target_channel,
            game.discord_message_id,
            embed=embed,
            panel={"type": "game", "id": str(game.id)},
        )
        if game.discord_thread_id:
            is_matched = game.status == GameStatus.MATCHED.value
            bot_update_thread(
                guild_id,
                game.discord_thread_id,
                tag_names=[game.system, "Matched" if is_matched else "Open"],
            )
            participant_ids = _game_participant_discord_ids(game)
            if participant_ids or removed_discord_ids:
                bot_sync_thread_participants(
                    guild_id,
                    game.discord_thread_id,
                    add_member_ids=participant_ids,
                    remove_member_ids=removed_discord_ids,
                )
        if status < 400:
            return

    webhook_url = os.environ.get("GAMEFINDER")
    log(
        f"DEBUG [Discord]: update_game_webhook for Game ID {game.id} | msg_id={game.discord_message_id}"
    )
    if not webhook_url or not game.discord_message_id:
        return

    url = f"{webhook_url}/messages/{game.discord_message_id}"
    payload = {"embeds": [embed]}

    try:
        response = requests.patch(url, json=payload, timeout=5.0)
        log(f"DEBUG [Discord]: PATCH status={response.status_code}")
    except Exception as e:
        log(f"DEBUG [Discord Edit Error]: {e}")


def delete_game_webhook(game):
    guild_id, chan_id = _resolve_club_channel(game, "gamefinder_forum_id")
    if not chan_id:
        guild_id, chan_id = _resolve_club_channel(game, "gamefinder_channel_id")
    if guild_id and _bot_bridge_enabled():
        if game.discord_thread_id:
            status, _ = bot_update_thread(
                guild_id, game.discord_thread_id, archived=True, locked=True
            )
            if status < 400:
                return
        target_channel = game.discord_channel_id or chan_id
        if target_channel and game.discord_message_id:
            status, _ = _bot_request(
                "DELETE",
                f"/guilds/{guild_id}/channels/{target_channel}/messages/{game.discord_message_id}",
            )
            if status < 400:
                return

    webhook_url = os.environ.get("GAMEFINDER")
    log(
        f"DEBUG [Discord]: delete_game_webhook for Game ID {game.id} | msg_id={game.discord_message_id}"
    )
    if not webhook_url or not game.discord_message_id:
        return

    url = f"{webhook_url}/messages/{game.discord_message_id}"
    try:
        response = requests.delete(url, timeout=5.0)
        log(f"DEBUG [Discord]: DELETE status={response.status_code}")
    except Exception as e:
        log(f"DEBUG [Discord Delete Error]: {e}")


def build_event_embed(event):
    attendees = event.attendees.all()
    attendee_lines = [f"• {format_discord_user(a)}" for a in attendees]
    attendee_text = (
        "\n".join(attendee_lines) if attendee_lines else "*Noch keine Anmeldungen*"
    )

    formatted_time = (
        event.start_time.strftime("%d.%m.%Y um %H:%M Uhr")
        if event.start_time
        else "Unbekannt"
    )
    frontend_url = (os.environ.get("FRONTEND_URL") or "").strip().rstrip("/")

    return {
        "title": f"📅 Event: {event.title}",
        "url": f"{frontend_url}/",
        "description": event.description or "Keine speziellen Details angegeben.",
        "color": 14705451,
        "fields": [
            {"name": "🕒 Wann?", "value": formatted_time, "inline": True},
            {
                "name": f"👥 Teilnehmer ({len(attendees)})",
                "value": attendee_text,
                "inline": False,
            },
        ],
        "footer": {"text": "Melde dich über das Dashboard an!"},
    }


def create_event_webhook(event):
    embed = build_event_embed(event)
    guild_id, chan_id = _resolve_club_channel(event, "announcements_channel_id")
    if guild_id and chan_id and _bot_bridge_enabled():
        status, res = bot_send_message(guild_id, chan_id, embed=embed)
        if status in (200, 201) and res.get("id"):
            event.discord_message_id = str(res["id"])
            return

    webhook_url = (
        os.environ.get("ANNOUNCEMENTS")
        or os.environ.get("ANNOCEMENTS")
        or os.environ.get("DISCORD_WEBHOOK_URL")
    )
    log(
        f"DEBUG [Discord]: create_event_webhook for Event ID {event.id} | URL set: {bool(webhook_url)}"
    )
    if not webhook_url:
        return

    url = f"{webhook_url}?wait=true"
    payload = {
        "username": "Event Auspex",
        "embeds": [embed],
    }

    try:
        response = requests.post(url, json=payload, timeout=5.0)
        log(f"DEBUG [Discord]: Event POST status={response.status_code}")
        if response.status_code in [200, 201]:
            event.discord_message_id = response.json().get("id")
    except Exception as e:
        log(f"DEBUG [Discord Event Webhook Error]: {e}")


def update_event_webhook(event):
    embed = build_event_embed(event)
    guild_id, chan_id = _resolve_club_channel(event, "announcements_channel_id")
    if guild_id and chan_id and getattr(event, "discord_message_id", None) and _bot_bridge_enabled():
        status, _ = bot_edit_message(guild_id, chan_id, event.discord_message_id, embed=embed)
        if status < 400:
            return

    webhook_url = (
        os.environ.get("ANNOUNCEMENTS")
        or os.environ.get("ANNOCEMENTS")
        or os.environ.get("DISCORD_WEBHOOK_URL")
    )
    if not webhook_url or not getattr(event, "discord_message_id", None):
        return

    url = f"{webhook_url}/messages/{event.discord_message_id}"
    payload = {"embeds": [embed]}

    try:
        response = requests.patch(url, json=payload, timeout=5.0)
        log(f"DEBUG [Discord]: Event PATCH status={response.status_code}")
    except Exception as e:
        log(f"DEBUG [Discord Event Edit Error]: {e}")

# --- TOURNAMENT FORUM WEBHOOK INTEGRATION ---

def get_tournament_webhook_url():
    return (
        os.environ.get("TOURNAMENTS")
    )


def get_discord_ping(user):
    """Gibt einen echten <@ID> Ping zurück, falls eine numerische Discord-ID hinterlegt ist, sonst den Namen."""
    if not user:
        return "Freilos (Bye)"
    discord_id = getattr(user, "discord_id", None)
    if discord_id and str(discord_id).strip().isdigit():
        return f"<@{str(discord_id).strip()}> (**{user.display_name}**)"
    discord_acc = getattr(user, "discord_account", None)
    if discord_acc:
        clean_acc = discord_acc.strip()
        if clean_acc.isdigit():
            return f"<@{clean_acc}> (**{user.display_name}**)"
        handle = clean_acc if clean_acc.startswith("@") else f"@{clean_acc}"
        return f"**{user.display_name}** ({handle})"
    return f"**{user.display_name}**"


def build_tournament_overview_embed(tournament):
    frontend_url = (os.environ.get("FRONTEND_URL") or "").strip().rstrip("/")
    start_str = (
        tournament.start_date.strftime("%d.%m.%Y um %H:%M Uhr")
        if tournament.start_date
        else "Unbekannt"
    )
    return {
        "title": f"🏆 Turnier: {tournament.name}",
        "url": f"{frontend_url}/tournaments/{tournament.id}",
        "description": (
            f"Willkommen im offiziellen Turnier-Thread für **{tournament.name}**!\n"
            f"Alle Paarungen, Ergebnisse und Hand-in-Erinnerungen werden hier veröffentlicht."
        ),
        "color": 14690347,  # #e0282b
        "fields": [
            {"name": "🎲 Spielsystem", "value": tournament.system, "inline": True},
            {"name": "⚔️ Format", "value": tournament.format_type, "inline": True},
            {"name": "👥 Max. Spieler", "value": str(tournament.max_players), "inline": True},
            {"name": "📅 Turnierstart", "value": start_str, "inline": True},
            {
                "name": "⏳ Rundendauer (Hand-in)",
                "value": f"{tournament.round_duration_days} Tage pro Runde",
                "inline": True,
            },
        ],
        "footer": {"text": "Viel Erfolg auf dem Schlachtfeld!"},
    }


def ensure_tournament_forum_thread(tournament):
    """
    Erstellt einen neuen Forum-Post im Discord-Forum-Channel, falls noch keine discord_thread_id existiert.
    Nutzt bevorzugt die per-Club Discord-Bot-Bridge, mit Fallback auf den globalen TOURNAMENTS-Webhook.
    """
    if tournament.discord_thread_id:
        return tournament.discord_thread_id

    thread_name = f"🏆 {tournament.name} ({tournament.system})"
    content = f"Turnier-Thread für **{tournament.name}** eröffnet."
    embed = build_tournament_overview_embed(tournament)

    guild_id, forum_chan_id = _resolve_club_channel(tournament, "tournaments_forum_id")
    if not forum_chan_id:
        guild_id, forum_chan_id = _resolve_club_channel(tournament, "forum_channel_id")
    if guild_id and forum_chan_id and _bot_bridge_enabled():
        status, res = bot_create_thread(
            guild_id,
            forum_chan_id,
            name=thread_name,
            content=content,
            embed=embed,
        )
        thread_id = res.get("thread_id") or res.get("id")
        if status in (200, 201) and thread_id:
            tournament.discord_thread_id = str(thread_id)
            return tournament.discord_thread_id

    webhook_url = get_tournament_webhook_url()
    if not webhook_url:
        log("DEBUG [Discord]: Kein TOURNAMENTS Webhook in .env konfiguriert.")
        return None

    url = f"{webhook_url}?wait=true"
    payload = {
        "username": "Turnier Auspex",
        "thread_name": thread_name,
        "content": content,
        "embeds": [embed],
    }

    try:
        log(f"DEBUG [Discord]: Sende Forum Thread POST an Webhook...")
        log(f"DEBUG [Discord Payload]: {json.dumps(payload, default=str)}")
        response = requests.post(url, json=payload, timeout=5.0)
        log(f"DEBUG [Discord]: Forum Thread POST status={response.status_code}")
        log(f"DEBUG [Discord Response Body]: {response.text}")

        if response.status_code in [200, 201]:
            data = response.json()
            thread_id = data.get("channel_id") or data.get("id")
            tournament.discord_thread_id = str(thread_id)
            log(f"DEBUG [Discord]: Thread erfolgreich erstellt! thread_id={tournament.discord_thread_id}")
            return tournament.discord_thread_id
    except Exception as e:
        log(f"DEBUG [Discord Tournament Thread Error]: {e}")
    return None


def ensure_campaign_forum_thread(campaign):
    """Creates a dedicated forum post in the club's Campaigns Forum when a club campaign is created."""
    if getattr(campaign, "discord_thread_id", None):
        return campaign.discord_thread_id

    guild_id, forum_chan_id = _resolve_club_channel(campaign, "campaigns_forum_id")
    if not (guild_id and forum_chan_id and _bot_bridge_enabled()):
        return None

    frontend_url = (os.environ.get("FRONTEND_URL") or "https://app.gametablesync.com").rstrip("/")
    thread_name = f"📜 {campaign.name} ({campaign.system})"[:100]
    embed = {
        "title": f"📜 {campaign.name}",
        "url": f"{frontend_url}/de/campaigns/{campaign.id}",
        "description": (campaign.description or f"{campaign.system} • {campaign.campaign_type}")[:1800],
        "color": 0x7C3AED,
        "fields": [
            {"name": "System", "value": str(campaign.system), "inline": True},
            {"name": "Archetyp / Typ", "value": str(campaign.campaign_type or "Narrative"), "inline": True},
            {"name": "Spieler", "value": f"{campaign.participants.count()} / {campaign.max_players}", "inline": True},
        ],
    }
    status, res = bot_create_thread(
        guild_id,
        forum_chan_id,
        name=thread_name,
        embed=embed,
        tag_names=[campaign.system],
    )
    thread_id = res.get("thread_id") or res.get("id")
    if status in (200, 201) and thread_id:
        campaign.discord_thread_id = str(thread_id)
        return campaign.discord_thread_id
    return None

def build_match_widget_embed(match, tournament, table_number=1):
    frontend_url = (os.environ.get("FRONTEND_URL") or "").strip().rstrip("/")

    p1_str = format_discord_user(match.player1) if match.player1 else "Freilos (Bye)"
    p2_str = format_discord_user(match.player2) if match.player2 else "Freilos (Bye)"

    # Armeelisten-Links ermitteln
    p1_part = tournament.participants.filter_by(user_id=match.player1_id).first() if match.player1_id else None
    p2_part = tournament.participants.filter_by(user_id=match.player2_id).first() if match.player2_id else None

    p1_list_str = (
        f"[📄 {p1_part.army_list.name or 'Armeeliste'}]({frontend_url}/army-viewer/{p1_part.army_list_id})"
        if (p1_part and p1_part.army_list_id)
        else "*Keine Liste hinterlegt*"
    )
    p2_list_str = (
        f"[📄 {p2_part.army_list.name or 'Armeeliste'}]({frontend_url}/army-viewer/{p2_part.army_list_id})"
        if (p2_part and p2_part.army_list_id)
        else "*Keine Liste hinterlegt*"
    )

    s1 = str(match.score_player1) if match.score_player1 is not None else "—"
    s2 = str(match.score_player2) if match.score_player2 is not None else "—"

    p1_submit_icon = "✅" if match.p1_submitted else "⏳"
    p2_submit_icon = "✅" if match.p2_submitted else "⏳"

    if match.status == MatchStatus.COMPLETED.value:
        color = 3066993  # Grün
        status_text = "✅ Beendet & Ausgewertet"
    elif match.status == "Disqualified":
        color = 15158332  # Rot
        status_text = "❌ Disqualifikation (Hand-in Frist abgelaufen)"
    else:
        color = 16098851  # Orange
        status_text = "⚔️ Laufendes Match (Wartet auf Score Hand-in)"

    deadline_str = (
        match.hand_in_by.strftime("%d.%m.%Y um %H:%M Uhr")
        if match.hand_in_by
        else "Keine Frist"
    )

    return {
        "title": f"Runde {match.round_number} • Tisch #{table_number}",
        "url": f"{frontend_url}/tournaments/{tournament.id}",
        "color": color,
        "fields": [
            {
                "name": f"🛡️ Spieler 1 {p1_submit_icon}",
                "value": f"{p1_str}\n{p1_list_str}\n**Score:** {s1} VP",
                "inline": True,
            },
            {
                "name": "⚡",
                "value": "**VS**",
                "inline": True,
            },
            {
                "name": f"🛡️ Spieler 2 {p2_submit_icon}",
                "value": f"{p2_str}\n{p2_list_str}\n**Score:** {s2} VP",
                "inline": True,
            },
            {
                "name": "⏰ Hand-in Deadline",
                "value": deadline_str,
                "inline": True,
            },
            {
                "name": "📊 Status",
                "value": status_text,
                "inline": True,
            },
        ],
        "footer": {"text": "Scores bitte rechtzeitig unter 'Mein Account -> Meine Turniere' eintragen!"},
    }


def post_tournament_round_to_discord(tournament, round_number, matches):
    """
    Postet die Runden-Ankündigung mit Pings aller gepaarten Spieler sowie ein eigenes Widget-Embed
    für jedes Match in den Forum-Thread des Turniers.
    """
    thread_id = ensure_tournament_forum_thread(tournament)
    if not thread_id:
        return

    guild_id, forum_chan_id = _resolve_club_channel(tournament, "forum_channel_id")
    use_bot = bool(guild_id and forum_chan_id and _bot_bridge_enabled())
    webhook_url = get_tournament_webhook_url()
    if not use_bot and not webhook_url:
        return

    # 1. Ankündigungs-Post mit allen Spieler-Pings
    pings = []
    for m in matches:
        if m.player1:
            pings.append(get_discord_ping(m.player1))
        if m.player2:
            pings.append(get_discord_ping(m.player2))

    deadline_str = (
        matches[0].hand_in_by.strftime("%d.%m.%Y um %H:%M Uhr")
        if (matches and matches[0].hand_in_by)
        else "Unbekannt"
    )

    announcement_text = (
        f"## 📢 RUNDE {round_number} GESTARTET!\n"
        f"Die Paarungen für **Runde {round_number}** stehen fest! "
        f"Ihr habt **{tournament.round_duration_days} Tage** Zeit (Hand-in bis **{deadline_str}**), "
        f"um euer Spiel auszutragen und die Ergebnisse im Dashboard unter *Mein Account -> Meine Turniere* einzutragen.\n\n"
        f"🔔 **Aktive Generäle dieser Runde:** {', '.join(pings)}"
    )

    if use_bot:
        status, _ = bot_send_message(guild_id, thread_id, content=announcement_text)
        if status < 400:
            for idx, m in enumerate(matches, start=1):
                st, res = bot_send_message(
                    guild_id,
                    thread_id,
                    embed=build_match_widget_embed(m, tournament, table_number=idx),
                    panel={"type": "tournament_match", "id": str(m.id)},
                )
                if st in (200, 201) and res.get("id"):
                    m.discord_message_id = str(res["id"])
            return
        if not webhook_url:
            return

    post_url = f"{webhook_url}?wait=true&thread_id={thread_id}"
    try:
        requests.post(
            post_url,
            json={"username": "Turnier Auspex", "content": announcement_text},
            timeout=5.0,
        )
    except Exception as e:
        log(f"DEBUG [Discord Round Announcement Error]: {e}")

    # 2. Für jedes Match ein eigenes Paarungs-Widget posten und Message-ID speichern
    for idx, m in enumerate(matches, start=1):
        match_payload = {
            "username": "Turnier Auspex",
            "embeds": [build_match_widget_embed(m, tournament, table_number=idx)],
        }
        try:
            res = requests.post(post_url, json=match_payload, timeout=5.0)
            if res.status_code in [200, 201]:
                m.discord_message_id = str(res.json().get("id"))
        except Exception as e:
            log(f"DEBUG [Discord Match Widget Error]: {e}")


def update_tournament_match_widget(match, tournament):
    """Aktualisiert das Paarungs-Widget im Discord-Forum-Thread, sobald ein Spieler seinen Score einträgt."""
    if not tournament.discord_thread_id or not match.discord_message_id:
        return

    # Tischnummer innerhalb der Runde bestimmen
    round_matches = (
        tournament.matches.filter_by(round_number=match.round_number)
        .order_by(match.id.__class__.asc( tournament.matches.property.mapper.class_.id ))
        .all()
    )
    table_num = 1
    for idx, rm in enumerate(round_matches, start=1):
        if rm.id == match.id:
            table_num = idx
            break

    embed = build_match_widget_embed(match, tournament, table_number=table_num)

    guild_id, _ = _resolve_club_channel(tournament, "forum_channel_id")
    if guild_id and _bot_bridge_enabled():
        status, _ = bot_edit_message(
            guild_id,
            tournament.discord_thread_id,
            match.discord_message_id,
            embed=embed,
            panel={"type": "tournament_match", "id": str(match.id)},
        )
        if status < 400:
            return

    webhook_url = get_tournament_webhook_url()
    if not webhook_url:
        return

    patch_url = f"{webhook_url}/messages/{match.discord_message_id}?thread_id={tournament.discord_thread_id}"
    payload = {
        "embeds": [embed]
    }

    try:
        requests.patch(patch_url, json=payload, timeout=5.0)
    except Exception as e:
        log(f"DEBUG [Discord Match Widget Patch Error]: {e}")


def post_tournament_reminder_to_discord(match, tournament):
    """
    Sendet 24h vor Ablauf der Hand-in-Frist eine Erinnerung in den Turnier-Forum-Thread
    und pingt gezielt die Spieler, deren Score-Eingabe noch fehlt.
    """
    thread_id = ensure_tournament_forum_thread(tournament)
    if not thread_id:
        return False

    missing_pings = []
    if not match.p1_submitted and match.player1:
        missing_pings.append(get_discord_ping(match.player1))
    if not match.p2_submitted and match.player2:
        missing_pings.append(get_discord_ping(match.player2))

    if not missing_pings:
        return False

    deadline_str = (
        match.hand_in_by.strftime("%d.%m.%Y um %H:%M Uhr")
        if match.hand_in_by
        else "Unbekannt"
    )
    frontend_url = (os.environ.get("FRONTEND_URL") or "").strip().rstrip("/")

    content = (
        f"⚠️ **24h HAND-IN ERINNERUNG (Runde {match.round_number})** ⚠️\n"
        f"Hallo {', '.join(missing_pings)} — euer Match (**{match.player1.display_name if match.player1 else 'TBD'}** vs. "
        f"**{match.player2.display_name if match.player2 else 'TBD'}**) hat noch keine vollständige Ergebnismeldung!\n"
        f"⏰ **Fristende:** {deadline_str}\n"
        f"Bitte tragt euren Score rechtzeitig unter [Mein Account -> Meine Turniere]({frontend_url}/account) ein, "
        f"um eine automatische Disqualifikation zu vermeiden!"
    )

    guild_id, _ = _resolve_club_channel(tournament, "forum_channel_id")
    if guild_id and _bot_bridge_enabled():
        status, _ = bot_send_message(guild_id, thread_id, content=content)
        if status in (200, 201):
            return True

    webhook_url = get_tournament_webhook_url()
    if not webhook_url:
        return False

    post_url = f"{webhook_url}?wait=true&thread_id={thread_id}"
    try:
        res = requests.post(
            post_url,
            json={"username": "Turnier Auspex", "content": content},
            timeout=5.0,
        )
        return res.status_code in [200, 201]
    except Exception as e:
        log(f"DEBUG [Discord Reminder Error]: {e}")
        return False



# ==========================================
# ANNOUNCEMENT DISCORD SYNC (CHANNEL + DISCUSSION THREAD)
# ==========================================

def build_announcement_embed(announcement) -> dict:
    frontend_url = os.environ.get("FRONTEND_URL", "https://app.gametablesync.com").rstrip("/")
    club = getattr(announcement, "club", None)
    color = 0x1864FF
    if club and isinstance(club.theme_config, dict):
        raw_primary = str(club.theme_config.get("primary_color") or "").lstrip("#")
        if len(raw_primary) == 6:
            try:
                color = int(raw_primary, 16)
            except ValueError:
                pass

    embed: dict = {
        "title": f"📢 {announcement.title}",
        "url": f"{frontend_url}/",
        "description": (announcement.body or "")[:3800],
        "color": color,
        "footer": {
            "text": (
                f"{club.name} • GameTableSync" if club else "GameTableSync"
            )
        },
    }
    if announcement.image_url:
        img = str(announcement.image_url)
        if img.startswith("/"):
            img = f"{frontend_url}{img}"
        embed["image"] = {"url": img}
    return embed


def create_announcement_discord_post(announcement) -> bool:
    """Posts a club announcement to Discord and creates a linked discussion thread."""
    guild_id, chan_id = _resolve_club_channel(announcement, "announcements_channel_id")
    if not guild_id or not chan_id or not _bot_bridge_enabled():
        return False

    embed = build_announcement_embed(announcement)
    status, res = bot_create_thread(
        guild_id,
        chan_id,
        name=f"💬 {announcement.title}"[:100],
        embed=embed,
    )
    if status in (200, 201) and res.get("thread_id"):
        announcement.discord_channel_id = str(res.get("channel_id") or chan_id)
        announcement.discord_thread_id = str(res["thread_id"])
        announcement.discord_message_id = str(res.get("message_id") or "")
        if announcement.is_pinned and announcement.discord_message_id:
            bot_pin_message(
                guild_id,
                announcement.discord_channel_id,
                announcement.discord_message_id,
                pinned=True,
            )
        return True
    return False


def update_announcement_discord_post(announcement) -> bool:
    guild_id, chan_id = _resolve_club_channel(announcement, "announcements_channel_id")
    target_channel = announcement.discord_channel_id or chan_id
    if not guild_id or not target_channel or not announcement.discord_message_id or not _bot_bridge_enabled():
        return False

    embed = build_announcement_embed(announcement)
    status, _ = bot_edit_message(
        guild_id,
        target_channel,
        announcement.discord_message_id,
        embed=embed,
    )
    bot_pin_message(
        guild_id,
        target_channel,
        announcement.discord_message_id,
        pinned=bool(announcement.is_pinned),
    )
    return status < 400


def delete_announcement_discord_post(announcement) -> bool:
    guild_id, chan_id = _resolve_club_channel(announcement, "announcements_channel_id")
    if not guild_id or not _bot_bridge_enabled():
        return False

    ok = False
    if announcement.discord_thread_id:
        st, _ = bot_update_thread(
            guild_id, announcement.discord_thread_id, archived=True, locked=True
        )
        ok = ok or (st < 400)
    target_channel = announcement.discord_channel_id or chan_id
    if target_channel and announcement.discord_message_id:
        st, _ = _bot_request(
            "DELETE",
            f"/guilds/{guild_id}/channels/{target_channel}/messages/{announcement.discord_message_id}",
        )
        ok = ok or (st < 400)
    return ok


# ==========================================
# BIDIRECTIONAL COMMENT MIRRORING (GTS -> DISCORD WEBHOOK)
# ==========================================

def _public_avatar_url(avatar_url: str | None) -> str | None:
    if not avatar_url:
        return None
    if avatar_url.startswith("http://") or avatar_url.startswith("https://"):
        return avatar_url
    frontend_url = os.environ.get("FRONTEND_URL", "https://app.gametablesync.com").rstrip("/")
    if avatar_url.startswith("/"):
        return f"{frontend_url}{avatar_url}"
    return None


def mirror_comment_to_discord_job(
    comment_id: str,
    guild_id: str,
    thread_id: str,
    content: str,
    username: str,
    avatar_url: str | None = None,
) -> bool:
    """
    RQ-safe background job: sends a GTS comment into a Discord thread via Webhook
    and stores the returned `discord_message_id` on `MirroredComment`.
    """
    if not _bot_bridge_enabled():
        return False

    status, res = bot_send_thread_webhook_message(
        guild_id,
        thread_id,
        content=content,
        username=username,
        avatar_url=_public_avatar_url(avatar_url),
    )
    if status not in (200, 201) or not res.get("id"):
        return False

    try:
        from app import app
        from extensions import db
        from models import MirroredComment

        with app.app_context():
            row = db.session.get(MirroredComment, comment_id)
            if row and not row.discord_message_id:
                row.discord_message_id = str(res["id"])
                row.discord_channel_id = str(thread_id)
                db.session.commit()
    except Exception as exc:
        log(f"WARN [Discord Comment Mirror]: Could not persist discord_message_id for {comment_id}: {exc}")
    return True


def mirror_comment_edit_job(guild_id: str, thread_id: str, discord_message_id: str, content: str) -> bool:
    if not _bot_bridge_enabled():
        return False
    status, _ = bot_edit_thread_webhook_message(guild_id, thread_id, discord_message_id, content=content)
    return status < 400


def mirror_comment_delete_job(guild_id: str, thread_id: str, discord_message_id: str) -> bool:
    if not _bot_bridge_enabled():
        return False
    status, _ = bot_delete_thread_webhook_message(guild_id, thread_id, discord_message_id)
    return status < 400
