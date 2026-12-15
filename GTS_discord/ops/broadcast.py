"""Cross-guild blog announcement broadcast operation."""

from __future__ import annotations

import logging
from typing import Any
import discord

from i18n import t, translator

log = logging.getLogger("gts-discord.broadcast")


def _can_send(channel: discord.abc.GuildChannel, me: discord.Member | None) -> bool:
    if not isinstance(channel, discord.TextChannel):
        return False
    if me is None:
        # When privileged Members intent is disabled, guild.me can be uncached;
        # allow trying the send and let Discord's API enforce permissions cleanly.
        return True
    perms = channel.permissions_for(me)
    return bool(perms.view_channel and perms.send_messages and perms.embed_links)


async def _resolve_target_channel(
    bot: discord.Client,
    guild: discord.Guild,
    configured_channel_id: str | None,
) -> discord.TextChannel | None:
    me = guild.me or (guild.get_member(bot.user.id) if bot.user else None)

    # 1. Club's configured announcements channel
    if configured_channel_id and str(configured_channel_id).isdigit():
        cid = int(configured_channel_id)
        chan = guild.get_channel(cid)
        if chan is None:
            try:
                fetched = await bot.fetch_channel(cid)
                if isinstance(fetched, discord.TextChannel) and fetched.guild.id == guild.id:
                    chan = fetched
            except Exception as exc:
                log.debug("Could not fetch configured channel %s in guild %s: %s", cid, guild.id, exc)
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
    guilds = list(bot.guilds)
    log.info("Broadcasting blog '%s' across %d connected guild(s)...", post_key, len(guilds))

    delivered = 0
    failed: list[dict[str, str]] = []

    for guild in guilds:
        gid_str = str(guild.id)
        try:
            locale = translator.get_guild_locale(guild.id)
            loc_data = locales.get(locale) or locales.get("en") or locales.get("de") or {}
            title = str(loc_data.get("title") or post_key)
            summary = str(loc_data.get("summary") or "")
            slug = str(loc_data.get("slug") or "")
            article_url = f"{clean_base}/{locale}/blog/{slug}" if slug else f"{clean_base}/{locale}/blog"

            channel = await _resolve_target_channel(bot, guild, channel_map.get(gid_str))
            if channel is None:
                log.warning("Blog '%s': no writable channel found in guild %s (%s)", post_key, guild.name, gid_str)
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
            log.info(
                "Blog '%s' delivered to guild %s (%s) in #%s (%s)",
                post_key,
                guild.name,
                gid_str,
                channel.name,
                channel.id,
            )
        except Exception as exc:
            log.warning("Failed broadcasting blog '%s' to guild %s: %s", post_key, gid_str, exc)
            failed.append({"guild_id": gid_str, "reason": str(exc)})

    return {
        "post_key": post_key,
        "total_guilds": len(guilds),
        "delivered_count": delivered,
        "failed_guilds": failed,
    }
