"""Cross-guild blog announcement broadcast operation."""

from __future__ import annotations

import logging
from typing import Any
import discord

from i18n import t, translator

log = logging.getLogger("gts-discord.broadcast")


def _can_send(channel: discord.abc.GuildChannel, me: discord.Member | None) -> bool:
    if not isinstance(channel, discord.TextChannel) or me is None:
        return False
    perms = channel.permissions_for(me)
    return bool(perms.view_channel and perms.send_messages and perms.embed_links)


def _resolve_target_channel(
    guild: discord.Guild,
    configured_channel_id: str | None,
) -> discord.TextChannel | None:
    me = guild.me

    # 1. Club's configured announcements channel
    if configured_channel_id and str(configured_channel_id).isdigit():
        chan = guild.get_channel(int(configured_channel_id))
        if chan is not None and _can_send(chan, me):
            return chan

    # 2. Named GTS announcements or hub channel
    for preferred_name in ("gts-announcements", "gts-hub"):
        for ch in guild.text_channels:
            if ch.name.lower() == preferred_name and _can_send(ch, me):
                return ch

    # 3. Guild system channel
    if guild.system_channel is not None and _can_send(guild.system_channel, me):
        return guild.system_channel

    # 4. Fallback: first writable text channel
    for ch in guild.text_channels:
        if _can_send(ch, me):
            return ch

    return None


async def broadcast_blog_post(
    bot: discord.Client,
    *,
    post_key: str,
    audience_tone: str,
    landing_url: str,
    locales: dict[str, dict[str, str]],
    club_channel_map: dict[str, str] | None = None,
) -> dict[str, Any]:
    """Pushes a localized blog announcement embed + link button to EVERY connected Discord server."""
    if not bot.is_ready():
        return {
            "post_key": post_key,
            "total_guilds": 0,
            "delivered_count": 0,
            "failed_guilds": [],
            "warning": "Bot is not connected to Discord gateway yet.",
        }

    channel_map = club_channel_map or {}
    clean_base = landing_url.rstrip("/")
    color = discord.Color(0x2563EB if audience_tone == "b2b" else 0x06B6D4)

    delivered = 0
    failed: list[dict[str, str]] = []

    for guild in list(bot.guilds):
        gid_str = str(guild.id)
        try:
            locale = translator.get_guild_locale(guild.id)
            loc_data = locales.get(locale) or locales.get("en") or locales.get("de") or {}
            title = str(loc_data.get("title") or post_key)
            summary = str(loc_data.get("summary") or "")
            slug = str(loc_data.get("slug") or "")
            article_url = f"{clean_base}/{locale}/blog/{slug}" if slug else f"{clean_base}/{locale}/blog"

            channel = _resolve_target_channel(guild, channel_map.get(gid_str))
            if channel is None:
                failed.append({"guild_id": gid_str, "reason": "no_writable_channel"})
                continue

            embed = discord.Embed(
                title=title[:256],
                description=summary[:4000],
                url=article_url,
                color=color,
            )
            embed.set_author(name=t(guild.id, "blog.eyebrow"))
            embed.set_footer(text=t(guild.id, "blog.footer"))

            view = discord.ui.View(timeout=None)
            view.add_item(
                discord.ui.Button(
                    label=t(guild.id, "blog.read_cta"),
                    url=article_url,
                    style=discord.ButtonStyle.link,
                )
            )

            await channel.send(embed=embed, view=view)
            delivered += 1
        except Exception as exc:
            log.warning("Failed broadcasting blog '%s' to guild %s: %s", post_key, gid_str, exc)
            failed.append({"guild_id": gid_str, "reason": str(exc)})

    return {
        "post_key": post_key,
        "total_guilds": len(bot.guilds),
        "delivered_count": delivered,
        "failed_guilds": failed,
    }
