"""Internal aiohttp Control API bridging GTS Flask backend -> Discord Bot."""

from __future__ import annotations

import logging
import os
from typing import Awaitable, Callable
from aiohttp import web
import discord

import ops
from i18n import SUPPORTED_LOCALES, translator
from ui import build_gamefinder_panel_embed, build_gamefinder_panel_view, build_panel_view

log = logging.getLogger("gts-discord.http")


@web.middleware
async def auth_and_error_middleware(
    request: web.Request,
    handler: Callable[[web.Request], Awaitable[web.StreamResponse]],
) -> web.StreamResponse:
    if request.path != "/health":
        expected = os.getenv("DISCORD_BOT_SERVICE_TOKEN", "").strip()
        provided = request.headers.get("X-Bot-Service-Token", "").strip()
        if not expected:
            return web.json_response(
                {"error": "DISCORD_BOT_SERVICE_TOKEN is not configured on bot."}, status=503
            )
        if provided != expected:
            return web.json_response({"error": "Invalid X-Bot-Service-Token."}, status=401)

    try:
        return await handler(request)
    except ops.DiscordOpError as exc:
        return web.json_response({"error": exc.message}, status=exc.status)
    except (ValueError, KeyError) as exc:
        return web.json_response({"error": f"Invalid request payload: {exc}"}, status=400)
    except Exception as exc:
        log.exception("Unhandled error handling %s %s", request.method, request.path)
        return web.json_response({"error": str(exc)}, status=500)


def create_bot_http_app(bot: discord.Client) -> web.Application:
    app = web.Application(middlewares=[auth_and_error_middleware])

    async def handle_health(_request: web.Request) -> web.Response:
        return web.json_response(
            {
                "status": "ok",
                "bot_ready": bot.is_ready(),
                "user": str(bot.user) if bot.user else None,
                "guilds_count": len(bot.guilds) if bot.is_ready() else 0,
            }
        )

    async def handle_get_locale(request: web.Request) -> web.Response:
        guild_id = int(request.match_info["guild_id"])
        code = translator.get_guild_locale(guild_id)
        return web.json_response({"guild_id": str(guild_id), "locale": code})

    async def handle_set_locale(request: web.Request) -> web.Response:
        guild_id = int(request.match_info["guild_id"])
        data = await request.json()
        raw = str(data.get("locale") or "").strip().lower()
        if raw not in SUPPORTED_LOCALES:
            return web.json_response(
                {"error": f"Unsupported locale '{raw}'. Allowed: {list(SUPPORTED_LOCALES)}"},
                status=400,
            )
        code = translator.set_guild_locale(guild_id, raw)
        return web.json_response({"guild_id": str(guild_id), "locale": code})

    async def handle_send_message(request: web.Request) -> web.Response:
        guild_id = int(request.match_info["guild_id"])
        data = await request.json()
        view = build_panel_view(data.get("panel"), guild_id)
        res = await ops.send_message(
            bot,
            guild_id,
            int(data["channel_id"]),
            content=data.get("content"),
            embed=data.get("embed"),
            embeds=data.get("embeds"),
            view=view,
        )
        return web.json_response(res, status=201)

    async def handle_edit_message(request: web.Request) -> web.Response:
        guild_id = int(request.match_info["guild_id"])
        message_id = int(request.match_info["message_id"])
        data = await request.json()
        view = build_panel_view(data.get("panel"), guild_id)
        res = await ops.edit_message(
            bot,
            guild_id,
            int(data["channel_id"]),
            message_id,
            content=data.get("content"),
            embed=data.get("embed"),
            embeds=data.get("embeds"),
            view=view,
        )
        return web.json_response(res)

    async def handle_delete_message(request: web.Request) -> web.Response:
        guild_id = int(request.match_info["guild_id"])
        channel_id = int(request.match_info["channel_id"])
        message_id = int(request.match_info["message_id"])
        res = await ops.delete_message(bot, guild_id, channel_id, message_id)
        return web.json_response(res)

    async def handle_pin_message(request: web.Request) -> web.Response:
        guild_id = int(request.match_info["guild_id"])
        channel_id = int(request.match_info["channel_id"])
        message_id = int(request.match_info["message_id"])
        data = await request.json()
        res = await ops.set_message_pinned(
            bot, guild_id, channel_id, message_id, pinned=bool(data.get("pinned", True))
        )
        return web.json_response(res)

    async def handle_create_thread(request: web.Request) -> web.Response:
        guild_id = int(request.match_info["guild_id"])
        data = await request.json()
        view = build_panel_view(data.get("panel"), guild_id)
        res = await ops.create_forum_or_text_thread(
            bot,
            guild_id,
            int(data["channel_id"]),
            name=str(data["name"]),
            content=data.get("content"),
            embed=data.get("embed"),
            tag_names=data.get("tag_names"),
            view=view,
        )
        return web.json_response(res, status=201)

    async def handle_update_thread(request: web.Request) -> web.Response:
        guild_id = int(request.match_info["guild_id"])
        thread_id = int(request.match_info["thread_id"])
        data = await request.json()
        res = await ops.update_thread_state(
            bot,
            guild_id,
            thread_id,
            name=data.get("name"),
            archived=data.get("archived"),
            locked=data.get("locked"),
            tag_names=data.get("tag_names"),
        )
        return web.json_response(res)

    async def handle_send_thread_webhook(request: web.Request) -> web.Response:
        guild_id = int(request.match_info["guild_id"])
        thread_id = int(request.match_info["thread_id"])
        data = await request.json()
        res = await ops.send_thread_webhook_message(
            bot,
            guild_id,
            thread_id,
            content=data.get("content"),
            username=data.get("username"),
            avatar_url=data.get("avatar_url"),
            embed=data.get("embed"),
        )
        return web.json_response(res, status=201)

    async def handle_edit_thread_webhook(request: web.Request) -> web.Response:
        guild_id = int(request.match_info["guild_id"])
        thread_id = int(request.match_info["thread_id"])
        message_id = int(request.match_info["message_id"])
        data = await request.json()
        res = await ops.edit_thread_webhook_message(
            bot, guild_id, thread_id, message_id, content=data.get("content")
        )
        return web.json_response(res)

    async def handle_delete_thread_webhook(request: web.Request) -> web.Response:
        guild_id = int(request.match_info["guild_id"])
        thread_id = int(request.match_info["thread_id"])
        message_id = int(request.match_info["message_id"])
        res = await ops.delete_thread_webhook_message(bot, guild_id, thread_id, message_id)
        return web.json_response(res)

    async def handle_list_roles(request: web.Request) -> web.Response:
        guild_id = int(request.match_info["guild_id"])
        roles = await ops.list_roles(bot, guild_id)
        return web.json_response({"roles": roles})

    async def handle_create_role(request: web.Request) -> web.Response:
        guild_id = int(request.match_info["guild_id"])
        data = await request.json()
        res = await ops.create_role(
            bot,
            guild_id,
            name=str(data["name"]),
            color=data.get("color"),
            hoist=bool(data.get("hoist", False)),
            mentionable=bool(data.get("mentionable", True)),
            reason=data.get("reason"),
        )
        return web.json_response(res, status=201)

    async def handle_update_role(request: web.Request) -> web.Response:
        guild_id = int(request.match_info["guild_id"])
        role_id = int(request.match_info["role_id"])
        data = await request.json()
        res = await ops.update_role(
            bot,
            guild_id,
            role_id,
            name=data.get("name"),
            color=data.get("color"),
            hoist=data.get("hoist"),
            mentionable=data.get("mentionable"),
            reason=data.get("reason"),
        )
        return web.json_response(res)

    async def handle_delete_role(request: web.Request) -> web.Response:
        guild_id = int(request.match_info["guild_id"])
        role_id = int(request.match_info["role_id"])
        res = await ops.delete_role(bot, guild_id, role_id)
        return web.json_response(res)

    async def handle_assign_role(request: web.Request) -> web.Response:
        guild_id = int(request.match_info["guild_id"])
        member_id = int(request.match_info["member_id"])
        role_id = int(request.match_info["role_id"])
        res = await ops.set_member_role(
            bot, guild_id, member_id, role_id, assign=(request.method == "PUT")
        )
        return web.json_response(res)

    async def handle_list_channels(request: web.Request) -> web.Response:
        guild_id = int(request.match_info["guild_id"])
        channels = await ops.list_channels(bot, guild_id)
        return web.json_response({"channels": channels})

    async def handle_create_channel(request: web.Request) -> web.Response:
        guild_id = int(request.match_info["guild_id"])
        data = await request.json()
        res = await ops.create_channel(
            bot,
            guild_id,
            name=str(data["name"]),
            channel_type=str(data.get("type", "text")),
            category_id=int(data["category_id"]) if data.get("category_id") else None,
            topic=data.get("topic"),
            private_role_ids=[int(x) for x in (data.get("private_role_ids") or [])],
            private_member_ids=[int(x) for x in (data.get("private_member_ids") or [])],
            user_limit=int(data["user_limit"]) if data.get("user_limit") else None,
            reason=data.get("reason"),
        )
        return web.json_response(res, status=201)

    async def handle_delete_channel(request: web.Request) -> web.Response:
        guild_id = int(request.match_info["guild_id"])
        channel_id = int(request.match_info["channel_id"])
        res = await ops.delete_channel(bot, guild_id, channel_id)
        return web.json_response(res)

    async def handle_move_voice(request: web.Request) -> web.Response:
        guild_id = int(request.match_info["guild_id"])
        data = await request.json()
        member_ids = [int(x) for x in (data.get("member_ids") or [])]
        res = await ops.move_members_to_voice(
            bot,
            guild_id,
            int(data["channel_id"]),
            member_ids,
            reason=data.get("reason"),
        )
        return web.json_response(res)

    async def handle_list_guilds(request: web.Request) -> web.Response:
        raw_uid = (request.query.get("discord_user_id") or "").strip()
        member_uid = int(raw_uid) if raw_uid.isdigit() else None
        guilds = ops.list_bot_guilds(bot, member_discord_id=member_uid)
        bot_client_id = str(bot.user.id) if bot.user else (os.getenv("DISCORD_CLIENT_ID") or "").strip()
        return web.json_response({"guilds": guilds, "bot_client_id": bot_client_id or None})

    async def handle_provision_guild(request: web.Request) -> web.Response:
        guild_id = int(request.match_info["guild_id"])
        try:
            data = await request.json()
        except Exception:
            data = {}
        existing_cfg = data.get("existing_config") or {}
        res = await ops.ensure_server_structure(
            bot,
            guild_id,
            existing_cfg,
            panel_embed=build_gamefinder_panel_embed(guild_id),
            panel_view=build_gamefinder_panel_view(guild_id),
            backend=getattr(bot, "backend", None),
        )
        return web.json_response(res)

    async def handle_sync_thread_participants(request: web.Request) -> web.Response:
        guild_id = int(request.match_info["guild_id"])
        thread_id = int(request.match_info["thread_id"])
        data = await request.json()
        res = await ops.sync_thread_participants(
            bot,
            guild_id,
            thread_id,
            add_member_ids=data.get("add_member_ids") or [],
            remove_member_ids=data.get("remove_member_ids") or [],
        )
        return web.json_response(res)

    async def handle_set_nickname(request: web.Request) -> web.Response:
        guild_id = int(request.match_info["guild_id"])
        data = await request.json()
        res = await ops.set_bot_nickname(bot, guild_id, data.get("nickname"))
        return web.json_response(res)

    async def handle_broadcast_blog(request: web.Request) -> web.Response:
        data = await request.json()
        res = await ops.broadcast_blog_post(
            bot,
            post_key=str(data.get("post_key") or ""),
            audience_tone=str(data.get("audience_tone") or "b2b"),
            landing_url=str(data.get("landing_url") or "https://gametablesync.com"),
            locales=data.get("locales") or {},
            club_channel_map=data.get("club_channel_map") or {},
        )
        return web.json_response(res)

    app.router.add_get("/health", handle_health)
    app.router.add_post("/broadcast/blog", handle_broadcast_blog)
    app.router.add_get("/guilds", handle_list_guilds)
    app.router.add_post("/guilds/{guild_id}/provision", handle_provision_guild)
    app.router.add_put("/guilds/{guild_id}/nickname", handle_set_nickname)
    app.router.add_post(
        "/guilds/{guild_id}/threads/{thread_id}/participants", handle_sync_thread_participants
    )
    app.router.add_get("/guilds/{guild_id}/locale", handle_get_locale)
    app.router.add_put("/guilds/{guild_id}/locale", handle_set_locale)

    app.router.add_post("/guilds/{guild_id}/messages", handle_send_message)
    app.router.add_patch("/guilds/{guild_id}/messages/{message_id}", handle_edit_message)
    app.router.add_delete(
        "/guilds/{guild_id}/channels/{channel_id}/messages/{message_id}", handle_delete_message
    )
    app.router.add_put(
        "/guilds/{guild_id}/channels/{channel_id}/messages/{message_id}/pin", handle_pin_message
    )

    app.router.add_post("/guilds/{guild_id}/threads", handle_create_thread)
    app.router.add_patch("/guilds/{guild_id}/threads/{thread_id}", handle_update_thread)
    app.router.add_post(
        "/guilds/{guild_id}/threads/{thread_id}/webhook-message", handle_send_thread_webhook
    )
    app.router.add_patch(
        "/guilds/{guild_id}/threads/{thread_id}/webhook-message/{message_id}",
        handle_edit_thread_webhook,
    )
    app.router.add_delete(
        "/guilds/{guild_id}/threads/{thread_id}/webhook-message/{message_id}",
        handle_delete_thread_webhook,
    )

    app.router.add_get("/guilds/{guild_id}/roles", handle_list_roles)
    app.router.add_post("/guilds/{guild_id}/roles", handle_create_role)
    app.router.add_put("/guilds/{guild_id}/roles/{role_id}", handle_update_role)
    app.router.add_delete("/guilds/{guild_id}/roles/{role_id}", handle_delete_role)
    app.router.add_put("/guilds/{guild_id}/members/{member_id}/roles/{role_id}", handle_assign_role)
    app.router.add_delete(
        "/guilds/{guild_id}/members/{member_id}/roles/{role_id}", handle_assign_role
    )

    app.router.add_get("/guilds/{guild_id}/channels", handle_list_channels)
    app.router.add_post("/guilds/{guild_id}/channels", handle_create_channel)
    app.router.add_delete("/guilds/{guild_id}/channels/{channel_id}", handle_delete_channel)
    app.router.add_post("/guilds/{guild_id}/voice/move", handle_move_voice)

    return app
