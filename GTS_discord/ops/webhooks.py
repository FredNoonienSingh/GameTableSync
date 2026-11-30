"""
Webhook-based message mirroring into Discord Forum/Text threads.

Allows GTS web/mobile comments to appear in Discord under the GTS user's
real display name and avatar using a single cached webhook per parent channel.
"""

from __future__ import annotations

from typing import Any
import discord

from .common import DiscordOpError, build_embed, get_guild

_WEBHOOK_NAME = "GameTableSync Mirror"
_webhook_cache: dict[int, discord.Webhook] = {}


async def _get_or_create_channel_webhook(
    parent_channel: discord.TextChannel | discord.ForumChannel,
) -> discord.Webhook:
    cached = _webhook_cache.get(parent_channel.id)
    if cached is not None:
        return cached

    try:
        existing = await parent_channel.webhooks()
        for hook in existing:
            if hook.name == _WEBHOOK_NAME and hook.token:
                _webhook_cache[parent_channel.id] = hook
                return hook
        created = await parent_channel.create_webhook(
            name=_WEBHOOK_NAME, reason="GTS bidirectional chat mirror"
        )
        _webhook_cache[parent_channel.id] = created
        return created
    except discord.Forbidden as exc:
        raise DiscordOpError(
            403, f"Bot lacks Manage Webhooks permission on channel {parent_channel.id}."
        ) from exc


async def _resolve_thread_and_parent(
    bot: discord.Client, guild_id: int, thread_id: int
) -> tuple[discord.Thread, discord.TextChannel | discord.ForumChannel]:
    guild = get_guild(bot, guild_id)
    thread = guild.get_thread(thread_id)
    if thread is None:
        try:
            fetched = await bot.fetch_channel(thread_id)
            if isinstance(fetched, discord.Thread):
                thread = fetched
        except discord.NotFound as exc:
            raise DiscordOpError(404, f"Thread {thread_id} not found.") from exc

    if not isinstance(thread, discord.Thread):
        raise DiscordOpError(400, f"Channel {thread_id} is not a thread.")

    parent = thread.parent
    if not isinstance(parent, (discord.TextChannel, discord.ForumChannel)):
        raise DiscordOpError(400, f"Thread {thread_id} has unsupported parent channel.")

    if thread.archived:
        try:
            await thread.edit(archived=False)
        except discord.Forbidden:
            pass

    return thread, parent


async def send_thread_webhook_message(
    bot: discord.Client,
    guild_id: int,
    thread_id: int,
    *,
    content: str | None = None,
    username: str | None = None,
    avatar_url: str | None = None,
    embed: dict[str, Any] | None = None,
) -> dict[str, Any]:
    thread, parent = await _resolve_thread_and_parent(bot, guild_id, thread_id)
    webhook = await _get_or_create_channel_webhook(parent)

    built_embed = build_embed(embed)
    kwargs: dict[str, Any] = {
        "content": content or "",
        "thread": thread,
        "wait": True,
        "allowed_mentions": discord.AllowedMentions.none(),
    }
    if username:
        kwargs["username"] = username[:80]
    if avatar_url:
        kwargs["avatar_url"] = avatar_url
    if built_embed is not None:
        kwargs["embed"] = built_embed

    try:
        msg = await webhook.send(**kwargs)
    except discord.NotFound:
        _webhook_cache.pop(parent.id, None)
        webhook = await _get_or_create_channel_webhook(parent)
        msg = await webhook.send(**kwargs)

    return {
        "id": str(msg.id),
        "thread_id": str(thread.id),
        "channel_id": str(parent.id),
    }


async def edit_thread_webhook_message(
    bot: discord.Client,
    guild_id: int,
    thread_id: int,
    message_id: int,
    *,
    content: str | None = None,
) -> dict[str, Any]:
    thread, parent = await _resolve_thread_and_parent(bot, guild_id, thread_id)
    webhook = await _get_or_create_channel_webhook(parent)
    try:
        await webhook.edit_message(message_id, content=content or "", thread=thread)
    except discord.NotFound as exc:
        raise DiscordOpError(404, f"Webhook message {message_id} not found.") from exc
    return {"id": str(message_id), "thread_id": str(thread.id), "updated": True}


async def delete_thread_webhook_message(
    bot: discord.Client,
    guild_id: int,
    thread_id: int,
    message_id: int,
) -> dict[str, Any]:
    thread, parent = await _resolve_thread_and_parent(bot, guild_id, thread_id)
    webhook = await _get_or_create_channel_webhook(parent)
    try:
        await webhook.delete_message(message_id, thread=thread)
    except discord.NotFound as exc:
        raise DiscordOpError(404, f"Webhook message {message_id} not found.") from exc
    return {"id": str(message_id), "thread_id": str(thread.id), "deleted": True}
