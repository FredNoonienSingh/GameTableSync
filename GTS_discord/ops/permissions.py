"""Guild permission & role-hierarchy auditing for /gts-status."""

from __future__ import annotations

from typing import Any
import discord

from i18n import t

REQUIRED_PERMISSION_KEYS: tuple[str, ...] = (
    "manage_roles",
    "manage_channels",
    "manage_threads",
    "manage_webhooks",
    "move_members",
    "send_messages",
    "send_messages_in_threads",
    "embed_links",
    "read_message_history",
    "manage_messages",
)

# Retained as canonical (attr, i18n_key) pairs for backwards compatibility with imports
REQUIRED_PERMISSIONS: tuple[tuple[str, str], ...] = tuple(
    (attr, f"permissions.{attr}") for attr in REQUIRED_PERMISSION_KEYS
)


def audit_guild_permissions(guild: discord.Guild) -> dict[str, Any]:
    me = guild.me
    perms = me.guild_permissions
    results: list[dict[str, Any]] = []
    missing: list[str] = []

    for attr, i18n_key in REQUIRED_PERMISSIONS:
        label = t(guild.id, i18n_key)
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
