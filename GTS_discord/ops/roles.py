"""Role CRUD and member role assignment operations."""

from __future__ import annotations

from typing import Any
import discord

from .common import DiscordOpError, get_guild, parse_color


async def list_roles(bot: discord.Client, guild_id: int) -> list[dict[str, Any]]:
    guild = get_guild(bot, guild_id)
    return [
        {
            "id": str(r.id),
            "name": r.name,
            "color": str(r.color),
            "hoist": r.hoist,
            "mentionable": r.mentionable,
            "position": r.position,
            "managed": r.managed,
        }
        for r in guild.roles
    ]


async def create_role(
    bot: discord.Client,
    guild_id: int,
    *,
    name: str,
    color: str | int | None = None,
    hoist: bool = False,
    mentionable: bool = True,
    reason: str | None = None,
) -> dict[str, Any]:
    guild = get_guild(bot, guild_id)
    try:
        role = await guild.create_role(
            name=name[:100],
            color=parse_color(color),
            hoist=hoist,
            mentionable=mentionable,
            reason=reason or "Created via GameTableSync",
        )
    except discord.Forbidden as exc:
        raise DiscordOpError(403, "Bot lacks Manage Roles permission.") from exc
    return {"id": str(role.id), "name": role.name, "color": str(role.color)}


async def update_role(
    bot: discord.Client,
    guild_id: int,
    role_id: int,
    *,
    name: str | None = None,
    color: str | int | None = None,
    hoist: bool | None = None,
    mentionable: bool | None = None,
    reason: str | None = None,
) -> dict[str, Any]:
    guild = get_guild(bot, guild_id)
    role = guild.get_role(role_id)
    if role is None:
        raise DiscordOpError(404, f"Role {role_id} not found.")
    kwargs: dict[str, Any] = {"reason": reason or "Updated via GameTableSync"}
    if name is not None:
        kwargs["name"] = name[:100]
    if color is not None:
        kwargs["color"] = parse_color(color)
    if hoist is not None:
        kwargs["hoist"] = hoist
    if mentionable is not None:
        kwargs["mentionable"] = mentionable
    try:
        await role.edit(**kwargs)
    except discord.Forbidden as exc:
        raise DiscordOpError(
            403, "Bot cannot edit this role (check hierarchy/permissions)."
        ) from exc
    return {"id": str(role.id), "name": role.name, "color": str(role.color)}


async def delete_role(
    bot: discord.Client, guild_id: int, role_id: int, *, reason: str | None = None
) -> dict[str, Any]:
    guild = get_guild(bot, guild_id)
    role = guild.get_role(role_id)
    if role is None:
        raise DiscordOpError(404, f"Role {role_id} not found.")
    try:
        await role.delete(reason=reason or "Deleted via GameTableSync")
    except discord.Forbidden as exc:
        raise DiscordOpError(
            403, "Bot cannot delete this role (check hierarchy/permissions)."
        ) from exc
    return {"deleted": True, "id": str(role_id)}


async def set_member_role(
    bot: discord.Client,
    guild_id: int,
    member_id: int,
    role_id: int,
    *,
    assign: bool,
    reason: str | None = None,
) -> dict[str, Any]:
    guild = get_guild(bot, guild_id)
    member = guild.get_member(member_id)
    if member is None:
        try:
            member = await guild.fetch_member(member_id)
        except discord.NotFound as exc:
            raise DiscordOpError(404, f"Member {member_id} not in guild {guild_id}.") from exc

    role = guild.get_role(role_id)
    if role is None:
        raise DiscordOpError(404, f"Role {role_id} not found.")

    try:
        if assign:
            await member.add_roles(role, reason=reason or "Assigned via GameTableSync")
        else:
            await member.remove_roles(role, reason=reason or "Removed via GameTableSync")
    except discord.Forbidden as exc:
        raise DiscordOpError(
            403, "Bot lacks Manage Roles permission or role is higher than bot."
        ) from exc

    return {"member_id": str(member.id), "role_id": str(role.id), "assigned": assign}
