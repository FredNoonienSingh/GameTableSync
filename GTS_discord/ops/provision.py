"""Server structure provisioning, audit checklist, guild listing, linked-member role sync & per-thread write rights."""

from __future__ import annotations

from typing import Any
import discord

from i18n import t
from .common import DiscordOpError, get_guild
from .permissions import audit_guild_permissions

CATEGORY_NAME = "GameTableSync"
ANNOUNCEMENTS_CHANNEL_NAME = "gts-announcements"
HUB_CHANNEL_NAME = "gts-hub"
PICKUP_FORUM_NAME = "pickup-games"
TOURNAMENTS_FORUM_NAME = "tournaments"
CAMPAIGNS_FORUM_NAME = "campaigns"
LINKED_ROLE_NAME = "GTS-Linked"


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
    guild: discord.Guild,
    config_id: str | None,
    fallback_name: str,
    category: discord.CategoryChannel | None,
    *,
    exclude_id: int | None = None,
) -> discord.TextChannel | None:
    if config_id:
        try:
            ch = guild.get_channel(int(config_id))
            if isinstance(ch, discord.TextChannel) and ch.id != exclude_id:
                return ch
        except (ValueError, TypeError):
            pass
    target = fallback_name.strip().lower()
    if category:
        for ch in category.text_channels:
            if ch.name.strip().lower() == target and ch.id != exclude_id:
                return ch
    for ch in guild.text_channels:
        if ch.name.strip().lower() == target and ch.id != exclude_id:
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


def _find_role(guild: discord.Guild, config_id: str | None, fallback_name: str) -> discord.Role | None:
    if config_id:
        try:
            r = guild.get_role(int(config_id))
            if r is not None:
                return r
        except (ValueError, TypeError):
            pass
    target = fallback_name.strip().lower()
    for r in guild.roles:
        if r.name.strip().lower() == target:
            return r
    return None


def _announcements_overwrites(
    guild: discord.Guild,
) -> dict[discord.Role | discord.Member, discord.PermissionOverwrite]:
    """Top-level Announcements channel: read-only for @everyone, bot posts announcements."""
    return {
        guild.default_role: discord.PermissionOverwrite(
            view_channel=True,
            read_message_history=True,
            send_messages=False,
            create_public_threads=False,
            create_private_threads=False,
            send_messages_in_threads=True,
        ),
        guild.me: discord.PermissionOverwrite(
            view_channel=True,
            read_message_history=True,
            send_messages=True,
            send_messages_in_threads=True,
            create_public_threads=True,
            manage_threads=True,
            manage_messages=True,
            embed_links=True,
        ),
    }


def _pickup_forum_overwrites(
    guild: discord.Guild,
) -> dict[discord.Role | discord.Member, discord.PermissionOverwrite]:
    """
    Pickup Games Forum:
    - Regular users CANNOT create new posts (`send_messages=False`, `create_public_threads=False`).
    - Regular users CANNOT type in match threads (`send_messages_in_threads=False`) until they join the match.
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


def _standard_forum_overwrites(
    guild: discord.Guild,
) -> dict[discord.Role | discord.Member, discord.PermissionOverwrite]:
    """
    Tournaments & Campaigns Forums:
    - Regular users CANNOT create new posts (`send_messages=False`, `create_public_threads=False`).
    - Members can discuss inside GTS-created threads (`send_messages_in_threads=True`).
    """
    return {
        guild.default_role: discord.PermissionOverwrite(
            view_channel=True,
            read_message_history=True,
            send_messages=False,
            create_public_threads=False,
            create_private_threads=False,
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


def _build_forum_tags(guild_id: int, forum_key: str) -> list[tuple[str, str]]:
    """Returns localized (name, emoji) pairs for each GTS forum."""
    if forum_key == "pickup_forum":
        return [
            (t(guild_id, "provision.tag_open"), "🟢"),
            (t(guild_id, "provision.tag_matched"), "🔒"),
            (t(guild_id, "provision.tag_wargaming"), "⚔️"),
            (t(guild_id, "provision.tag_tcg"), "🃏"),
            (t(guild_id, "provision.tag_online"), "🌐"),
            (t(guild_id, "provision.tag_in_person"), "🏠"),
            ("1v1", "🎯"),
            ("2v2", "🤝"),
        ]
    if forum_key == "tournaments_forum":
        return [
            (t(guild_id, "provision.tag_registration"), "📝"),
            (t(guild_id, "provision.tag_live"), "🔥"),
            (t(guild_id, "provision.tag_completed"), "🏆"),
            (t(guild_id, "provision.tag_wargaming"), "⚔️"),
            (t(guild_id, "provision.tag_tcg"), "🃏"),
            ("Swiss", "🔄"),
            ("Knockout", "⚡"),
            (t(guild_id, "provision.tag_online"), "🌐"),
        ]
    return [
        (t(guild_id, "provision.tag_registration"), "📝"),
        (t(guild_id, "provision.tag_active"), "⚔️"),
        (t(guild_id, "provision.tag_completed"), "🏁"),
        (t(guild_id, "provision.tag_wargaming"), "🗡️"),
        ("RPG", "🐉"),
        (t(guild_id, "provision.tag_narrative"), "🗺️"),
        (t(guild_id, "provision.tag_online"), "🌐"),
    ]


async def _sync_forum_rules_and_tags(
    forum: discord.ForumChannel,
    guild: discord.Guild,
    *,
    is_pickup: bool,
    guidelines: str,
    desired_tags: list[tuple[str, str]],
) -> None:
    """Enforces no-user-post permissions, localized Post Guidelines & fitting tags on an existing forum."""
    # 1. Enforce @everyone overwrites (never allow regular users to create posts)
    try:
        everyone_ow = forum.overwrites_for(guild.default_role)
        desired_thread_write = False if is_pickup else True
        needs_perm_update = (
            everyone_ow.send_messages is not False
            or everyone_ow.create_public_threads is not False
            or everyone_ow.create_private_threads is not False
            or everyone_ow.send_messages_in_threads is not desired_thread_write
        )
        if needs_perm_update:
            everyone_ow.view_channel = True
            everyone_ow.read_message_history = True
            everyone_ow.send_messages = False
            everyone_ow.create_public_threads = False
            everyone_ow.create_private_threads = False
            everyone_ow.send_messages_in_threads = desired_thread_write
            await forum.set_permissions(
                guild.default_role,
                overwrite=everyone_ow,
                reason="GameTableSync: lock manual forum post creation to GTS bot",
            )
    except Exception:
        pass

    # 2. Ensure bot overwrite allows posting & managing threads
    try:
        me_ow = forum.overwrites_for(guild.me)
        if me_ow.send_messages is not True or me_ow.manage_threads is not True:
            await forum.set_permissions(
                guild.me,
                overwrite=_pickup_forum_overwrites(guild)[guild.me],
                reason="GameTableSync: ensure bot can create and manage forum posts",
            )
    except Exception:
        pass

    # 3. Sync Post Guidelines (topic)
    try:
        if (forum.topic or "").strip() != guidelines.strip():
            await forum.edit(
                topic=guidelines[:4096],
                reason="GameTableSync: sync forum post guidelines",
            )
    except Exception:
        pass

    # 4. Merge any missing forum tags (Discord max 20 tags per forum)
    try:
        existing_lower = {tag.name.strip().lower() for tag in forum.available_tags}
        current_count = len(forum.available_tags)
        for tag_name, tag_emoji in desired_tags:
            if current_count >= 20:
                break
            if tag_name.strip().lower() in existing_lower:
                continue
            try:
                await forum.create_tag(
                    name=tag_name[:20],
                    emoji=tag_emoji,
                    reason="GameTableSync: add standard forum tags",
                )
                existing_lower.add(tag_name.strip().lower())
                current_count += 1
            except Exception:
                continue
    except Exception:
        pass


async def sync_linked_role_members(
    bot: discord.Client,
    guild_id: int,
    linked_role: discord.Role,
    backend: Any,
) -> dict[str, int]:
    """
    Scans all non-bot members in the guild, asks GTS backend which Discord IDs have a
    linked GTS account, grants `linked_role` to linked users, and removes it from unlinked users.
    """
    guild = get_guild(bot, guild_id)
    members: list[discord.Member] = []
    try:
        async for m in guild.fetch_members(limit=None):
            if not m.bot:
                members.append(m)
    except Exception:
        members = [m for m in guild.members if not m.bot]

    if not members or backend is None:
        return {"scanned": len(members), "linked_found": 0, "assigned": 0, "removed": 0}

    member_ids = [str(m.id) for m in members]
    status, payload = await backend.resolve_linked_members(guild_id, member_ids)
    if status >= 400:
        return {"scanned": len(members), "linked_found": 0, "assigned": 0, "removed": 0}

    linked_set = {str(x) for x in (payload.get("linked_discord_ids") or [])}
    assigned = 0
    removed = 0

    for member in members:
        has_role = any(r.id == linked_role.id for r in member.roles)
        is_linked = str(member.id) in linked_set
        if is_linked and not has_role:
            try:
                await member.add_roles(
                    linked_role,
                    reason="GameTableSync: member account verified on GTS",
                )
                assigned += 1
            except Exception:
                continue
        elif not is_linked and has_role:
            try:
                await member.remove_roles(
                    linked_role,
                    reason="GameTableSync: member no longer linked on GTS",
                )
                removed += 1
            except Exception:
                continue

    return {
        "scanned": len(members),
        "linked_found": len(linked_set),
        "assigned": assigned,
        "removed": removed,
    }


async def ensure_server_structure(
    bot: discord.Client,
    guild_id: int,
    existing_config: dict[str, Any] | None = None,
    *,
    panel_embed: discord.Embed | None = None,
    panel_view: discord.ui.View | None = None,
    backend: Any = None,
) -> dict[str, Any]:
    """
    Audits and idempotently creates/enforces the complete GameTableSync layout:
      - Top-Level Announcements Channel: #gts-announcements (News channel, read-only for @everyone)
      - Category: GameTableSync
      - Main Hub Text Channel: #gts-hub (+ Game Finder Panel)
      - GTS-Linked Role + full member scan & role sync
      - Forum: pickup-games (no user posts, thread write restricted until player joins, guidelines + tags)
      - Forum: tournaments (no user posts, guidelines + tags)
      - Forum: campaigns (no user posts, guidelines + tags)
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
        cfg.get("gts_channel_id"),
        HUB_CHANNEL_NAME,
        category,
    )
    hub_created = False
    if hub_channel is None:
        try:
            hub_channel = await guild.create_text_channel(
                name=HUB_CHANNEL_NAME,
                category=category,
                topic=t(guild_id, "provision.hub_topic"),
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
        if not cfg.get("events_channel_id"):
            config_updates["events_channel_id"] = str(hub_channel.id)
        config_updates["gamefinder_panel_channel_id"] = str(hub_channel.id)

        if hub_created and panel_embed is not None and panel_view is not None:
            try:
                await hub_channel.send(embed=panel_embed, view=panel_view)
            except Exception:
                pass

    # 3. Top-Level Announcements Channel (#gts-announcements — placed outside category at top of server)
    existing_ann_id = cfg.get("announcements_channel_id")
    ann_channel = _find_text_channel(
        guild,
        existing_ann_id,
        ANNOUNCEMENTS_CHANNEL_NAME,
        None,
        exclude_id=hub_channel.id if hub_channel else None,
    )
    if ann_channel is None:
        try:
            ann_channel = await guild.create_text_channel(
                name=ANNOUNCEMENTS_CHANNEL_NAME,
                category=None,
                position=0,
                news=has_community,
                topic=t(guild_id, "provision.announcements_topic"),
                overwrites=_announcements_overwrites(guild),
                reason="GameTableSync top-level announcements channel",
            )
            checks.append({"key": "announcements_channel", "status": "created", "name": f"#{ann_channel.name}", "id": str(ann_channel.id)})
        except (discord.Forbidden, discord.HTTPException) as exc:
            checks.append({"key": "announcements_channel", "status": "error", "name": f"#{ANNOUNCEMENTS_CHANNEL_NAME}", "detail": str(exc)})
    else:
        # Enforce read-only @everyone overwrites and top-level placement
        try:
            ev_ow = ann_channel.overwrites_for(guild.default_role)
            if ev_ow.send_messages is not False:
                ev_ow.view_channel = True
                ev_ow.read_message_history = True
                ev_ow.send_messages = False
                ev_ow.create_public_threads = False
                ev_ow.send_messages_in_threads = True
                await ann_channel.set_permissions(
                    guild.default_role,
                    overwrite=ev_ow,
                    reason="GameTableSync: keep announcements read-only for members",
                )
        except Exception:
            pass
        checks.append({"key": "announcements_channel", "status": "ok", "name": f"#{ann_channel.name}", "id": str(ann_channel.id)})

    if ann_channel:
        config_updates["announcements_channel_id"] = str(ann_channel.id)

    # 4. GTS-Linked Role & Member Scan
    linked_role = _find_role(guild, cfg.get("linked_role_id"), LINKED_ROLE_NAME)
    role_created = False
    if linked_role is None:
        try:
            linked_role = await guild.create_role(
                name=LINKED_ROLE_NAME,
                color=discord.Color(0x38BDF8),
                mentionable=False,
                reason="GameTableSync: verified GTS member role",
            )
            role_created = True
        except discord.Forbidden:
            checks.append({"key": "linked_role", "status": "error", "name": f"@{LINKED_ROLE_NAME}", "detail": "Missing Manage Roles"})

    role_sync_stats: dict[str, int] | None = None
    if linked_role is not None:
        config_updates["linked_role_id"] = str(linked_role.id)
        if backend is not None:
            role_sync_stats = await sync_linked_role_members(bot, guild_id, linked_role, backend)
            detail_txt = t(
                guild_id,
                "provision.linked_role_stats",
                linked=role_sync_stats["linked_found"],
                scanned=role_sync_stats["scanned"],
                assigned=role_sync_stats["assigned"],
            )
        else:
            detail_txt = ""
        checks.append({
            "key": "linked_role",
            "status": "created" if role_created else "ok",
            "name": f"@{linked_role.name}",
            "id": str(linked_role.id),
            **({"detail": detail_txt} if detail_txt else {}),
        })

    # 5. Dedicated Forums (require Discord Community feature)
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
                t(guild_id, "provision.pickup_guidelines"),
                _pickup_forum_overwrites(guild),
                True,
                ("gamefinder_forum_id",),
            ),
            (
                "tournaments_forum",
                cfg.get("tournaments_forum_id") or cfg.get("forum_channel_id"),
                TOURNAMENTS_FORUM_NAME,
                t(guild_id, "provision.tournaments_guidelines"),
                _standard_forum_overwrites(guild),
                False,
                ("tournaments_forum_id", "forum_channel_id"),
            ),
            (
                "campaigns_forum",
                cfg.get("campaigns_forum_id"),
                CAMPAIGNS_FORUM_NAME,
                t(guild_id, "provision.campaigns_guidelines"),
                _standard_forum_overwrites(guild),
                False,
                ("campaigns_forum_id",),
            ),
        ]

        for check_key, existing_id, fname, guidelines, overwrites, is_pickup, cfg_keys in forum_specs:
            desired_tags = _build_forum_tags(guild_id, check_key)
            forum = _find_forum_channel(guild, existing_id, fname, category)
            if forum is None:
                try:
                    forum_tags = [
                        discord.ForumTag(name=name[:20], emoji=emoji)
                        for name, emoji in desired_tags[:20]
                    ]
                    forum = await guild.create_forum(
                        name=fname,
                        category=category,
                        topic=guidelines[:4096],
                        overwrites=overwrites,
                        available_tags=forum_tags,
                        reason="GameTableSync server auto-setup",
                    )
                    checks.append({"key": check_key, "status": "created", "name": f"#{forum.name}", "id": str(forum.id)})
                except (discord.Forbidden, discord.HTTPException) as exc:
                    checks.append({"key": check_key, "status": "error", "name": f"#{fname}", "detail": str(exc)})
                    continue
            else:
                await _sync_forum_rules_and_tags(
                    forum,
                    guild,
                    is_pickup=is_pickup,
                    guidelines=guidelines,
                    desired_tags=desired_tags,
                )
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
        "role_sync": role_sync_stats,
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
                    ow.send_messages = False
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
