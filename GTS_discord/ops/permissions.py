"""Guild permission & role-hierarchy auditing for /gts-status."""

from __future__ import annotations

from typing import Any
import discord

REQUIRED_PERMISSIONS: tuple[tuple[str, str], ...] = (
    ("manage_roles", "Manage Roles"),
    ("manage_channels", "Manage Channels"),
    ("manage_threads", "Manage Threads"),
    ("manage_webhooks", "Manage Webhooks"),
    ("move_members", "Move Members"),
    ("send_messages", "Send Messages"),
    ("send_messages_in_threads", "Send Messages in Threads"),
    ("embed_links", "Embed Links"),
    ("read_message_history", "Read Message History"),
    ("manage_messages", "Manage Messages"),
)


def audit_guild_permissions(guild: discord.Guild) -> dict[str, Any]:
    me = guild.me
    perms = me.guild_permissions
    results: list[dict[str, Any]] = []
    missing: list[str] = []

    for attr, label in REQUIRED_PERMISSIONS:
        granted = bool(getattr(perms, attr, False))
        results.append({"key": attr, "label": label, "granted": granted})
        if not granted:
            missing.append(label)

    top_role = me.top_role
    below_count = sum(1 for r in guild.roles if r.position < top_role.position and not r.is_default())

    return {
        "all_ok": len(missing) == 0,
        "permissions": results,
        "missing": missing,
        "top_role_name": top_role.name,
        "top_role_position": top_role.position,
        "roles_below_bot": below_count,
    }
