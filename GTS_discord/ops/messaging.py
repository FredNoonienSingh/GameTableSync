"""Message send/edit/delete/pin operations with optional persistent control panels."""

from __future__ import annotations

from typing import Any
import discord

from .common import DiscordOpError, build_embed, get_guild


async def _resolve_messageable(bot: discord.Client, guild: discord.Guild, channel_id: int):
    channel = guild.get_channel_or_thread(channel_id)
    if channel is None:
        try:
            channel = await bot.fetch_channel(channel_id)
        except discord.NotFound as exc:
            raise DiscordOpError(404, f"Channel or thread {channel_id} not found.") from exc
    return channel


async def send_message(
    bot: discord.Client,
    guild_id: int,
    channel_id: int,
    *,
    content: str | None = None,
    embed: dict[str, Any] | None = None,
    embeds: list[dict[str, Any]] | None = None,
    view: discord.ui.View | None = None,
) -> dict[str, Any]:
    guild = get_guild(bot, guild_id)
    channel = await _resolve_messageable(bot, guild, channel_id)
    if not hasattr(channel, "send"):
        raise DiscordOpError(400, f"Channel {channel_id} does not support text messages.")

    built_embeds = [build_embed(e) for e in (embeds or []) if e]
    if embed:
        built_embeds.insert(0, build_embed(embed))
    built_embeds = [e for e in built_embeds if e is not None]

    kwargs: dict[str, Any] = {
        "content": content,
        "embeds": built_embeds[:10] if built_embeds else [],
    }
    if view is not None:
        kwargs["view"] = view

    try:
        msg = await channel.send(**kwargs)
    except discord.Forbidden as exc:
        raise DiscordOpError(403, f"Missing permission to post in channel {channel_id}.") from exc

    return {"id": str(msg.id), "channel_id": str(msg.channel.id), "guild_id": str(guild.id)}


async def edit_message(
    bot: discord.Client,
    guild_id: int,
    channel_id: int,
    message_id: int,
    *,
    content: str | None = None,
    embed: dict[str, Any] | None = None,
    embeds: list[dict[str, Any]] | None = None,
    view: discord.ui.View | None = None,
) -> dict[str, Any]:
    guild = get_guild(bot, guild_id)
    channel = await _resolve_messageable(bot, guild, channel_id)
    if not hasattr(channel, "fetch_message"):
        raise DiscordOpError(400, f"Channel {channel_id} cannot fetch messages.")
    try:
        msg = await channel.fetch_message(message_id)
    except discord.NotFound as exc:
        raise DiscordOpError(404, f"Message {message_id} not found.") from exc

    built_embeds = [build_embed(e) for e in (embeds or []) if e]
    if embed:
        built_embeds.insert(0, build_embed(embed))
    built_embeds = [e for e in built_embeds if e is not None]

    kwargs: dict[str, Any] = {}
    if content is not None:
        kwargs["content"] = content
    if built_embeds:
        kwargs["embeds"] = built_embeds[:10]
    if view is not None:
        kwargs["view"] = view

    await msg.edit(**kwargs)
    return {"id": str(msg.id), "channel_id": str(msg.channel.id), "updated": True}


async def delete_message(
    bot: discord.Client, guild_id: int, channel_id: int, message_id: int
) -> dict[str, Any]:
    guild = get_guild(bot, guild_id)
    channel = await _resolve_messageable(bot, guild, channel_id)
    try:
        msg = await channel.fetch_message(message_id)
        await msg.delete()
    except discord.NotFound as exc:
        raise DiscordOpError(404, f"Message {message_id} not found.") from exc
    return {"deleted": True, "id": str(message_id)}


async def set_message_pinned(
    bot: discord.Client,
    guild_id: int,
    channel_id: int,
    message_id: int,
    *,
    pinned: bool,
) -> dict[str, Any]:
    guild = get_guild(bot, guild_id)
    channel = await _resolve_messageable(bot, guild, channel_id)
    try:
        msg = await channel.fetch_message(message_id)
        if pinned:
            await msg.pin(reason="Pinned via GameTableSync")
        else:
            await msg.unpin(reason="Unpinned via GameTableSync")
    except discord.NotFound as exc:
        raise DiscordOpError(404, f"Message {message_id} not found.") from exc
    except discord.Forbidden as exc:
        raise DiscordOpError(403, "Bot lacks Manage Messages permission to pin/unpin.") from exc
    return {"id": str(message_id), "pinned": pinned}
