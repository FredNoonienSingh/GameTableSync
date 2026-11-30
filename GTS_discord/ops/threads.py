"""Forum post and discussion thread creation, tagging, and lifecycle controls."""

from __future__ import annotations

from typing import Any
import discord

from .common import DiscordOpError, build_embed, get_guild


def _match_forum_tags(
    forum: discord.ForumChannel, tag_names: list[str] | None
) -> list[discord.ForumTag]:
    if not tag_names:
        return []
    wanted = {name.strip().lower() for name in tag_names if name and name.strip()}
    matched: list[discord.ForumTag] = []
    for tag in forum.available_tags:
        if tag.name.strip().lower() in wanted:
            matched.append(tag)
        if len(matched) >= 5:
            break
    return matched


async def create_forum_or_text_thread(
    bot: discord.Client,
    guild_id: int,
    channel_id: int,
    *,
    name: str,
    content: str | None = None,
    embed: dict[str, Any] | None = None,
    tag_names: list[str] | None = None,
    view: discord.ui.View | None = None,
) -> dict[str, Any]:
    guild = get_guild(bot, guild_id)
    channel = guild.get_channel(channel_id) or await bot.fetch_channel(channel_id)
    built_embed = build_embed(embed)

    if isinstance(channel, discord.ForumChannel):
        applied_tags = _match_forum_tags(channel, tag_names)
        kwargs: dict[str, Any] = {
            "name": name[:100],
            "content": content,
            "embed": built_embed,
        }
        if applied_tags:
            kwargs["applied_tags"] = applied_tags
        if view is not None:
            kwargs["view"] = view
        try:
            thread_with_msg = await channel.create_thread(**kwargs)
        except discord.Forbidden as exc:
            raise DiscordOpError(403, "Bot lacks permission to create forum posts.") from exc
        return {
            "thread_id": str(thread_with_msg.thread.id),
            "message_id": str(thread_with_msg.message.id),
            "channel_id": str(channel.id),
            "applied_tags": [t.name for t in applied_tags],
        }

    if isinstance(channel, discord.TextChannel):
        send_kwargs: dict[str, Any] = {
            "content": content or name,
            "embed": built_embed,
        }
        if view is not None:
            send_kwargs["view"] = view
        try:
            msg = await channel.send(**send_kwargs)
            thread = await msg.create_thread(name=name[:100])
        except discord.Forbidden as exc:
            raise DiscordOpError(403, "Bot lacks permission to create threads in channel.") from exc
        return {
            "thread_id": str(thread.id),
            "message_id": str(msg.id),
            "channel_id": str(channel.id),
            "applied_tags": [],
        }

    raise DiscordOpError(400, f"Channel {channel_id} must be a ForumChannel or TextChannel.")


async def update_thread_state(
    bot: discord.Client,
    guild_id: int,
    thread_id: int,
    *,
    name: str | None = None,
    archived: bool | None = None,
    locked: bool | None = None,
    tag_names: list[str] | None = None,
) -> dict[str, Any]:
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

    kwargs: dict[str, Any] = {}
    if name is not None:
        kwargs["name"] = name[:100]
    if archived is not None:
        kwargs["archived"] = bool(archived)
    if locked is not None:
        kwargs["locked"] = bool(locked)
    if tag_names is not None and isinstance(thread.parent, discord.ForumChannel):
        kwargs["applied_tags"] = _match_forum_tags(thread.parent, tag_names)

    try:
        if kwargs:
            await thread.edit(**kwargs)
    except discord.Forbidden as exc:
        raise DiscordOpError(403, "Bot lacks Manage Threads permission.") from exc

    return {
        "thread_id": str(thread.id),
        "archived": thread.archived,
        "locked": thread.locked,
        "name": thread.name,
    }
