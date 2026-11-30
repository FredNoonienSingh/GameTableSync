"""Channel listing, creation, deletion, and voice member moves."""

from __future__ import annotations

from typing import Any
import discord

from .common import DiscordOpError, get_guild


async def list_channels(bot: discord.Client, guild_id: int) -> list[dict[str, Any]]:
    guild = get_guild(bot, guild_id)
    return [
        {
            "id": str(ch.id),
            "name": ch.name,
            "type": str(ch.type),
            "category_id": str(ch.category_id) if getattr(ch, "category_id", None) else None,
            "position": ch.position,
        }
        for ch in guild.channels
    ]


async def create_channel(
    bot: discord.Client,
    guild_id: int,
    *,
    name: str,
    channel_type: str = "text",
    category_id: int | None = None,
    topic: str | None = None,
    private_role_ids: list[int] | None = None,
    private_member_ids: list[int] | None = None,
    user_limit: int | None = None,
    reason: str | None = None,
) -> dict[str, Any]:
    guild = get_guild(bot, guild_id)
    category = None
    if category_id:
        cat = guild.get_channel(category_id)
        if not isinstance(cat, discord.CategoryChannel):
            raise DiscordOpError(404, f"Category {category_id} not found.")
        category = cat

    overwrites: dict[discord.Role | discord.Member, discord.PermissionOverwrite] | None = None
    if private_role_ids or private_member_ids:
        overwrites = {
            guild.default_role: discord.PermissionOverwrite(view_channel=False, connect=False),
            guild.me: discord.PermissionOverwrite(
                view_channel=True, connect=True, manage_channels=True
            ),
        }
        for rid in private_role_ids or []:
            role = guild.get_role(int(rid))
            if role:
                overwrites[role] = discord.PermissionOverwrite(view_channel=True, connect=True)
        for uid in private_member_ids or []:
            member = guild.get_member(int(uid))
            if member:
                overwrites[member] = discord.PermissionOverwrite(view_channel=True, connect=True)

    kind = channel_type.strip().lower()
    why = reason or "Created via GameTableSync"
    try:
        if kind == "voice":
            created = await guild.create_voice_channel(
                name=name[:100],
                category=category,
                overwrites=overwrites,
                user_limit=user_limit or 0,
                reason=why,
            )
        elif kind == "forum":
            created = await guild.create_forum(
                name=name[:100],
                category=category,
                topic=topic,
                overwrites=overwrites,
                reason=why,
            )
        elif kind == "category":
            created = await guild.create_category(
                name=name[:100],
                overwrites=overwrites,
                reason=why,
            )
        else:
            created = await guild.create_text_channel(
                name=name[:100],
                category=category,
                topic=topic,
                overwrites=overwrites,
                reason=why,
            )
    except discord.Forbidden as exc:
        raise DiscordOpError(403, "Bot lacks Manage Channels permission.") from exc

    return {
        "id": str(created.id),
        "name": created.name,
        "type": str(created.type),
        "guild_id": str(guild.id),
    }


async def delete_channel(
    bot: discord.Client, guild_id: int, channel_id: int, *, reason: str | None = None
) -> dict[str, Any]:
    guild = get_guild(bot, guild_id)
    ch = guild.get_channel(channel_id)
    if ch is None:
        raise DiscordOpError(404, f"Channel {channel_id} not found.")
    try:
        await ch.delete(reason=reason or "Deleted via GameTableSync")
    except discord.Forbidden as exc:
        raise DiscordOpError(403, "Bot lacks Manage Channels permission.") from exc
    return {"deleted": True, "id": str(channel_id)}


async def move_members_to_voice(
    bot: discord.Client,
    guild_id: int,
    channel_id: int,
    member_ids: list[int],
    *,
    reason: str | None = None,
) -> dict[str, Any]:
    guild = get_guild(bot, guild_id)
    target = guild.get_channel(channel_id)
    if not isinstance(target, (discord.VoiceChannel, discord.StageChannel)):
        raise DiscordOpError(404, f"Voice channel {channel_id} not found.")

    moved: list[str] = []
    skipped: list[dict[str, str]] = []

    for raw_uid in member_ids:
        uid = int(raw_uid)
        member = guild.get_member(uid)
        if member is None:
            try:
                member = await guild.fetch_member(uid)
            except discord.NotFound:
                skipped.append({"id": str(uid), "reason": "not_in_guild"})
                continue

        if not member.voice or not member.voice.channel:
            skipped.append({"id": str(uid), "reason": "not_in_voice"})
            continue

        try:
            await member.move_to(target, reason=reason or "Moved via GameTableSync")
            moved.append(str(uid))
        except discord.Forbidden:
            skipped.append({"id": str(uid), "reason": "missing_move_permission"})

    return {"channel_id": str(target.id), "moved": moved, "skipped": skipped}
