"""Server structure provisioning, audit checklist, guild listing & per-thread write rights."""

from __future__ import annotations

from typing import Any
import discord

from .common import DiscordOpError, get_guild
from .permissions import audit_guild_permissions

CATEGORY_NAME = "GameTableSync"
HUB_CHANNEL_NAME = "gts-hub"
PICKUP_FORUM_NAME = "pickup-games"
TOURNAMENTS_FORUM_NAME = "tournaments"
CAMPAIGNS_FORUM_NAME = "campaigns"


def list_bot_guilds(
    bot: discord.Client, member_discord_id: int | None = None
) -> list[dict[str, Any]]:
    """Lists all guilds the bot is present in, marking which ones the user can manage."""
    results: list[dict[str, Any]] = []
    for guild in bot.guilds:
        can_manage = False
        if member_discord_id is not None:
            member = guild.get_member(member_discord_id)
            if member is not None:
                perms = member.guild_permissions
                can_manage = bool(perms.manage_guild or perms.administrator)
        results.append(
            {
                "id": str(guild.id),
                "name": guild.name,
                "icon_url": str(guild.icon.url) if guild.icon else None,
                "member_count": guild.member_count or 0,
                "has_community": "COMMUNITY" in guild.features,
                "can_manage": can_manage,
            }
        )
    results.sort(key=lambda g: (not g["can_manage"], g["name"].lower()))
    return results


def _find_category(guild: discord.Guild, config_id: str | None) -> discord.CategoryChannel | None:
    if config_id:
        try:
            ch = guild.get_channel(int(config_id))
            if isinstance(ch, discord.CategoryChannel):
                return ch
        except (ValueError, TypeError):
            pass
    for cat in guild.categories:
        if cat.name.strip().lower() == CATEGORY_NAME.lower():
            return cat
    return None


def _find_text_channel(
    guild: discord.Guild, config_id: str | None, fallback_name: str, category: discord.CategoryChannel | None
) -> discord.TextChannel | None:
    if config_id:
        try:
            ch = guild.get_channel(int(config_id))
            if isinstance(ch, discord.TextChannel):
                return ch
        except (ValueError, TypeError):
            pass
    target = fallback_name.strip().lower()
    if category:
        for ch in category.text_channels:
            if ch.name.strip().lower() == target:
                return ch
    for ch in guild.text_channels:
        if ch.name.strip().lower() == target:
            return ch
    return None


def _find_forum_channel(
    guild: discord.Guild, config_id: str | None, fallback_name: str, category: discord.CategoryChannel | None
) -> discord.ForumChannel | None:
    if config_id:
        try:
            ch = guild.get_channel(int(config_id))
            if isinstance(ch, discord.ForumChannel):
                return ch
        except (ValueError, TypeError):
            pass
    target = fallback_name.strip().lower()
    if category:
        for ch in category.forums:
            if ch.name.strip().lower() == target:
                return ch
    for ch in guild.forums:
        if ch.name.strip().lower() == target:
            return ch
    return None


def _pickup_forum_overwrites(guild: discord.Guild) -> dict[discord.Role | discord.Member, discord.PermissionOverwrite]:
    """
    Members can view open pickup games & click Join, but cannot type in game threads
    until GTS grants them thread access upon joining a match.
    """
    return {
        guild.default_role: discord.PermissionOverwrite(
            view_channel=True,
            read_message_history=True,
            send_messages=False,
            send_messages_in_threads=False,
            create_public_threads=False,
            create_private_threads=False,
        ),
        guild.me: discord.PermissionOverwrite(
            view_channel=True,
            read_message_history=True,
            send_messages=True,
            send_messages_in_threads=True,
            create_public_threads=True,
            manage_threads=True,
            manage_channels=True,
            manage_webhooks=True,
            manage_messages=True,
            embed_links=True,
        ),
    }


def _standard_forum_overwrites(guild: discord.Guild) -> dict[discord.Role | discord.Member, discord.PermissionOverwrite]:
    """Dedicated Tournaments & Campaigns forums: GTS creates posts, members can reply in threads."""
    return {
        guild.default_role: discord.PermissionOverwrite(
            view_channel=True,
            read_message_history=True,
            send_messages=False,
            create_public_threads=False,
            send_messages_in_threads=True,
        ),
        guild.me: discord.PermissionOverwrite(
            view_channel=True,
            read_message_history=True,
            send_messages=True,
            send_messages_in_threads=True,
            create_public_threads=True,
            manage_threads=True,
            manage_channels=True,
            manage_webhooks=True,
            manage_messages=True,
            embed_links=True,
        ),
    }


async def ensure_server_structure(
    bot: discord.Client,
    guild_id: int,
    existing_config: dict[str, Any] | None = None,
    *,
    panel_embed: discord.Embed | None = None,
    panel_view: discord.ui.View | None = None,
) -> dict[str, Any]:
    """
    Audits and idempotently creates the complete GameTableSync channel layout:
      - Category: GameTableSync
      - Main Hub Text Channel: #gts-hub (+ Game Finder Panel)
      - Forum: pickup-games (thread write restricted until player joins a match)
      - Forum: tournaments (dedicated tournament forum)
      - Forum: campaigns (dedicated campaign forum)
    """
    guild = get_guild(bot, guild_id)
    cfg = dict(existing_config or {})
    perm_audit = audit_guild_permissions(guild)
    has_community = "COMMUNITY" in guild.features

    checks: list[dict[str, Any]] = []
    config_updates: dict[str, str] = {}

    # 1. Category
    category = _find_category(guild, cfg.get("gts_category_id"))
    if category is None:
        try:
            category = await guild.create_category(
                name=CATEGORY_NAME, reason="GameTableSync server auto-setup"
            )
            checks.append({"key": "category", "status": "created", "name": category.name, "id": str(category.id)})
        except discord.Forbidden:
            checks.append({"key": "category", "status": "error", "name": CATEGORY_NAME, "detail": "Missing Manage Channels"})
    else:
        checks.append({"key": "category", "status": "ok", "name": category.name, "id": str(category.id)})

    if category:
        config_updates["gts_category_id"] = str(category.id)

    # 2. Main GTS Hub Text Channel (#gts-hub)
    hub_channel = _find_text_channel(
        guild,
        cfg.get("gts_channel_id") or cfg.get("announcements_channel_id"),
        HUB_CHANNEL_NAME,
        category,
    )
    hub_created = False
    if hub_channel is None:
        try:
            hub_channel = await guild.create_text_channel(
                name=HUB_CHANNEL_NAME,
                category=category,
                topic="GameTableSync Command Hub — Announcements, Matchmaking & Server Updates",
                reason="GameTableSync server auto-setup",
            )
            hub_created = True
            checks.append({"key": "hub_channel", "status": "created", "name": f"#{hub_channel.name}", "id": str(hub_channel.id)})
        except discord.Forbidden:
            checks.append({"key": "hub_channel", "status": "error", "name": f"#{HUB_CHANNEL_NAME}", "detail": "Missing Manage Channels"})
    else:
        checks.append({"key": "hub_channel", "status": "ok", "name": f"#{hub_channel.name}", "id": str(hub_channel.id)})

    if hub_channel:
        config_updates["gts_channel_id"] = str(hub_channel.id)
        if not cfg.get("announcements_channel_id"):
            config_updates["announcements_channel_id"] = str(hub_channel.id)
        if not cfg.get("events_channel_id"):
            config_updates["events_channel_id"] = str(hub_channel.id)
        config_updates["gamefinder_panel_channel_id"] = str(hub_channel.id)

        # Post persistent Game Finder control panel in #gts-hub on first creation
        if hub_created and panel_embed is not None and panel_view is not None:
            try:
                await hub_channel.send(embed=panel_embed, view=panel_view)
            except Exception:
                pass

    # 3. Dedicated Forums (require Discord Community feature)
    if not has_community:
        checks.append({"key": "community", "status": "missing", "name": "Community Server", "detail": "Enable Community in Server Settings for Forum channels"})
        for key, fname in [
            ("pickup_forum", PICKUP_FORUM_NAME),
            ("tournaments_forum", TOURNAMENTS_FORUM_NAME),
            ("campaigns_forum", CAMPAIGNS_FORUM_NAME),
        ]:
            checks.append({"key": key, "status": "missing", "name": f"#{fname}", "detail": "Requires Community Server"})
    else:
        checks.append({"key": "community", "status": "ok", "name": "Community Server"})

        forum_specs = [
            (
                "pickup_forum",
                cfg.get("gamefinder_forum_id"),
                PICKUP_FORUM_NAME,
                "Open Pick-Up Games synced with GameTableSync. Join a match to unlock writing in its thread!",
                _pickup_forum_overwrites(guild),
                ("gamefinder_forum_id",),
            ),
            (
                "tournaments_forum",
                cfg.get("tournaments_forum_id") or cfg.get("forum_channel_id"),
                TOURNAMENTS_FORUM_NAME,
                "Official club tournaments, round pairings & live match reporting synced with GameTableSync.",
                _standard_forum_overwrites(guild),
                ("tournaments_forum_id", "forum_channel_id"),
            ),
            (
                "campaigns_forum",
                cfg.get("campaigns_forum_id"),
                CAMPAIGNS_FORUM_NAME,
                "Narrative campaigns, mission logs & illustrated chronicles synced with GameTableSync.",
                _standard_forum_overwrites(guild),
                ("campaigns_forum_id",),
            ),
        ]

        for check_key, existing_id, fname, topic, overwrites, cfg_keys in forum_specs:
            forum = _find_forum_channel(guild, existing_id, fname, category)
            if forum is None:
                try:
                    forum = await guild.create_forum(
                        name=fname,
                        category=category,
                        topic=topic,
                        overwrites=overwrites,
                        reason="GameTableSync server auto-setup",
                    )
                    checks.append({"key": check_key, "status": "created", "name": f"#{forum.name}", "id": str(forum.id)})
                except (discord.Forbidden, discord.HTTPException) as exc:
                    checks.append({"key": check_key, "status": "error", "name": f"#{fname}", "detail": str(exc)})
                    continue
            else:
                # Ensure pickup-games forum enforces restricted thread writing for @everyone
                if check_key == "pickup_forum":
                    try:
                        everyone_ow = forum.overwrites_for(guild.default_role)
                        if everyone_ow.send_messages_in_threads is not False:
                            everyone_ow.view_channel = True
                            everyone_ow.read_message_history = True
                            everyone_ow.send_messages = False
                            everyone_ow.send_messages_in_threads = False
                            everyone_ow.create_public_threads = False
                            await forum.set_permissions(
                                guild.default_role,
                                overwrite=everyone_ow,
                                reason="GameTableSync: restrict match thread writing to joined players",
                            )
                    except Exception:
                        pass
                checks.append({"key": check_key, "status": "ok", "name": f"#{forum.name}", "id": str(forum.id)})

            for ck in cfg_keys:
                config_updates[ck] = str(forum.id)

    all_ready = perm_audit["all_ok"] and has_community and all(
        c["status"] in ("ok", "created") for c in checks
    )

    custom_nick = (
        (existing_config.get("custom_bot_name") or "").strip()
        if isinstance(existing_config, dict)
        else ""
    )
    if custom_nick:
        try:
            await set_bot_nickname(bot, guild_id, custom_nick)
        except Exception:
            pass

    return {
        "guild_id": str(guild.id),
        "guild_name": guild.name,
        "all_ready": all_ready,
        "has_community": has_community,
        "permissions": perm_audit,
        "checks": checks,
        "config_updates": config_updates,
    }


async def set_bot_nickname(
    bot: discord.Client, guild_id: int, nickname: str | None
) -> dict[str, Any]:
    """Sets (or resets) the bot's server nickname in a guild."""
    guild = get_guild(bot, guild_id)
    me = guild.me
    if me is None:
        raise DiscordOpError(503, "Bot member is not cached in this guild yet.")
    clean = (nickname or "").strip()[:32] or None
    try:
        await me.edit(nick=clean, reason="GameTableSync: custom bot nickname updated")
    except discord.Forbidden as exc:
        raise DiscordOpError(
            403,
            "Bot lacks 'Change Nickname' permission on this server.",
        ) from exc
    except discord.HTTPException as exc:
        raise DiscordOpError(400, f"Discord rejected nickname: {exc.text}") from exc
    return {"guild_id": str(guild.id), "nickname": clean}


async def sync_thread_participants(
    bot: discord.Client,
    guild_id: int,
    thread_id: int,
    *,
    add_member_ids: list[str] | None = None,
    remove_member_ids: list[str] | None = None,
) -> dict[str, Any]:
    """
    Grants specific joined match players write access to a pickup-game forum thread
    (adds them to the thread + sets send_messages_in_threads=True on the parent forum),
    and revokes write access when players leave a match (if not in other active threads).
    """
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
    added: list[str] = []
    removed: list[str] = []

    for raw_uid in add_member_ids or []:
        try:
            uid = int(raw_uid)
        except (ValueError, TypeError):
            continue
        member = guild.get_member(uid)
        if member is None:
            try:
                member = await guild.fetch_member(uid)
            except Exception:
                continue
        try:
            if isinstance(parent, (discord.ForumChannel, discord.TextChannel)):
                ow = parent.overwrites_for(member)
                if ow.send_messages_in_threads is not True:
                    ow.view_channel = True
                    ow.read_message_history = True
                    ow.send_messages_in_threads = True
                    await parent.set_permissions(
                        member,
                        overwrite=ow,
                        reason=f"GameTableSync: match participant joined thread {thread.id}",
                    )
            await thread.add_user(member)
            added.append(str(uid))
        except discord.Forbidden:
            continue
        except Exception:
            continue

    for raw_uid in remove_member_ids or []:
        try:
            uid = int(raw_uid)
        except (ValueError, TypeError):
            continue
        member = guild.get_member(uid)
        if member is None:
            try:
                member = await guild.fetch_member(uid)
            except Exception:
                continue
        try:
            await thread.remove_user(member)
            removed.append(str(uid))
            # Only revoke parent forum thread-write overwrite if user is in no other active thread here
            if isinstance(parent, discord.ForumChannel):
                still_in_other = False
                for other_t in parent.threads:
                    if other_t.id == thread.id or other_t.archived:
                        continue
                    try:
                        t_members = await other_t.fetch_members()
                        if any(tm.id == member.id for tm in t_members):
                            still_in_other = True
                            break
                    except Exception:
                        continue
                if not still_in_other:
                    await parent.set_permissions(
                        member,
                        overwrite=None,
                        reason=f"GameTableSync: player left match thread {thread.id}",
                    )
        except Exception:
            continue

    return {"thread_id": str(thread.id), "added": added, "removed": removed}
