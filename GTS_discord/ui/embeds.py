"""Reusable GTS-styled Discord Embed builders (100% localized via i18n)."""

from __future__ import annotations

from typing import Any
import discord

from i18n import t, translator
from .theme import (
    COLOR_ACCENT,
    COLOR_GOLD,
    COLOR_PRIMARY,
    COLOR_SUCCESS,
    COLOR_WARNING,
    EMOJIS,
    format_discord_timestamp,
)


def build_game_embed(game: dict[str, Any], guild_id: int | None) -> discord.Embed:
    status = game.get("status", "Open")
    color = COLOR_PRIMARY if status == "Matched" else COLOR_SUCCESS
    title = t(
        guild_id,
        "games.embed_title",
        system=game.get("system", "Game"),
        format_type=game.get("format_type", "1v1"),
    )
    embed = discord.Embed(
        title=f"{EMOJIS['game']} {title}",
        description=game.get("description") or t(guild_id, "games.embed_default_desc"),
        color=color,
    )
    start_display = format_discord_timestamp(
        game.get("start_time"), fallback=t(guild_id, "common.tbd")
    )
    embed.add_field(name=t(guild_id, "games.field_start"), value=start_display, inline=True)
    embed.add_field(
        name=t(guild_id, "games.field_points"),
        value=str(game.get("points") or t(guild_id, "common.tbd")),
        inline=True,
    )
    embed.add_field(name=t(guild_id, "games.field_status"), value=str(status), inline=True)
    players = ", ".join(p.get("display_name", "?") for p in game.get("players", [])) or t(
        guild_id, "common.waiting_players"
    )
    embed.add_field(name=t(guild_id, "games.field_players"), value=players, inline=False)
    return embed


def build_event_embed(event: dict[str, Any], guild_id: int | None) -> discord.Embed:
    embed = discord.Embed(
        title=f"{EMOJIS['event']} {event.get('title') or t(guild_id, 'events.default_title')}",
        description=event.get("description") or t(guild_id, "events.default_desc"),
        color=COLOR_GOLD,
    )
    start_display = format_discord_timestamp(
        event.get("start_time"), fallback=t(guild_id, "common.tbd")
    )
    embed.add_field(name=t(guild_id, "events.field_start"), value=start_display, inline=True)
    embed.add_field(
        name=t(guild_id, "events.field_attendees"),
        value=str(event.get("attendees_count", 0)),
        inline=True,
    )
    return embed


def build_gamefinder_panel_embed(guild_id: int | None) -> discord.Embed:
    return discord.Embed(
        title=f"{EMOJIS['logo']} {t(guild_id, 'games.panel_title')}",
        description=t(guild_id, "games.panel_description"),
        color=COLOR_PRIMARY,
    )


def build_welcome_setup_embed(guild_id: int | None) -> discord.Embed:
    return discord.Embed(
        title=f"{EMOJIS['logo']} {t(guild_id, 'setup.welcome_title')}",
        description=t(guild_id, "setup.welcome_description"),
        color=COLOR_ACCENT,
    )


def build_status_embed(
    guild_id: int | None,
    audit: dict[str, Any],
    club_info: str,
) -> discord.Embed:
    all_ok = bool(audit.get("all_ok"))
    desc = t(guild_id, "setup.status_all_ok" if all_ok else "setup.status_missing_perms")
    embed = discord.Embed(
        title=f"{EMOJIS['logo']} {t(guild_id, 'setup.status_title')}",
        description=desc,
        color=COLOR_SUCCESS if all_ok else COLOR_WARNING,
    )
    perm_lines = [
        t(
            guild_id,
            "setup.perm_ok" if p["granted"] else "setup.perm_missing",
            perm=p["label"],
        )
        for p in audit.get("permissions", [])
    ]
    embed.add_field(
        name=t(guild_id, "setup.status_field_perms"),
        value="\n".join(perm_lines),
        inline=False,
    )
    below = int(audit.get("roles_below_bot", 0))
    hierarchy_key = "setup.status_hierarchy_ok" if below > 0 else "setup.status_hierarchy_warn"
    embed.add_field(
        name=t(guild_id, "setup.status_field_hierarchy"),
        value=t(
            guild_id,
            hierarchy_key,
            role=audit.get("top_role_name", "@bot"),
            pos=audit.get("top_role_position", 0),
            below=below,
        ),
        inline=False,
    )
    lang_meta = translator.get_locale_meta(translator.get_guild_locale(guild_id))
    embed.add_field(name=t(guild_id, "setup.status_field_club"), value=club_info, inline=True)
    embed.add_field(
        name=t(guild_id, "setup.status_field_lang"),
        value=f"{lang_meta['flag']} {lang_meta['name']}",
        inline=True,
    )
    return embed
