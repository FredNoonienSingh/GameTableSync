"""Slim entrypoint for the modular GameTableSync Discord Bot."""

from __future__ import annotations

import asyncio
import logging
import os
from typing import Optional
from aiohttp import web
import discord
from discord.ext import commands, tasks
from dotenv import load_dotenv

from backend_client import BackendClient
from cogs import EXTENSIONS
from http_server import create_bot_http_app
from i18n import t
from ui import register_persistent_items

load_dotenv()

logging.basicConfig(
    level=os.getenv("LOG_LEVEL", "INFO").upper(),
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
log = logging.getLogger("gts-discord")


class GameTableSyncBot(commands.Bot):
    def __init__(self, *, privileged_intents: bool = True) -> None:
        intents = discord.Intents.default()
        intents.voice_states = True
        if privileged_intents:
            intents.members = True
            intents.message_content = True
        super().__init__(command_prefix="!", intents=intents)

        self.privileged_intents_enabled = privileged_intents
        self.backend = BackendClient()
        self._http_runner: Optional[web.AppRunner] = None
        self.tree.on_error = self.on_app_command_error

    async def on_app_command_error(
        self, interaction: discord.Interaction, error: discord.app_commands.AppCommandError
    ) -> None:
        log.exception("Slash command error in /%s: %s", interaction.command.name if interaction.command else "unknown", error)
        msg = t(interaction.guild_id, "common.error_generic", status=500, msg=str(error))
        try:
            if interaction.response.is_done():
                await interaction.followup.send(msg, ephemeral=True)
            else:
                await interaction.response.send_message(msg, ephemeral=True)
        except Exception as send_exc:
            log.warning("Failed sending slash error response: %s", send_exc)

    async def setup_hook(self) -> None:
        register_persistent_items(self)
        for ext in EXTENSIONS:
            await self.load_extension(ext)
            log.info("Loaded cog extension: %s", ext)

        await self.start_internal_http_server()
        try:
            synced = await self.tree.sync()
            log.info("Synced %d application slash commands.", len(synced))
        except Exception as exc:
            log.warning("Slash command sync skipped/failed (bot will still run): %s", exc)

    async def on_ready(self) -> None:
        log.info("GTS Discord Bot online as %s across %d guild(s).", self.user, len(self.guilds))
        if not self.blog_schedule_poll_loop.is_running():
            self.blog_schedule_poll_loop.start()

    @tasks.loop(minutes=5)
    async def blog_schedule_poll_loop(self) -> None:
        try:
            status, payload = await self.backend.process_due_blog_announcements()
            if status < 400 and isinstance(payload, dict) and payload.get("processed_count", 0) > 0:
                log.info(
                    "Blog schedule poller processed %d due blog post(s).",
                    payload["processed_count"],
                )
        except Exception as exc:
            log.warning("Blog schedule poller tick failed: %s", exc)

    @blog_schedule_poll_loop.before_loop
    async def _wait_for_ready_before_blog_poll(self) -> None:
        await self.wait_until_ready()
        await asyncio.sleep(10)

    async def start_internal_http_server(self) -> None:
        if self._http_runner is not None:
            return
        host = os.getenv("BOT_HTTP_HOST", "0.0.0.0")
        port = int(os.getenv("BOT_HTTP_PORT", "8080"))
        app = create_bot_http_app(self)
        self._http_runner = web.AppRunner(app)
        await self._http_runner.setup()
        site = web.TCPSite(self._http_runner, host=host, port=port)
        await site.start()
        log.info("Internal Bot Control API listening on http://%s:%s", host, port)

    async def close(self) -> None:
        if self._http_runner is not None:
            await self._http_runner.cleanup()
            self._http_runner = None
        await super().close()


bot = GameTableSyncBot(privileged_intents=True)


async def run_standby_http_only(reason: str) -> None:
    await bot.start_internal_http_server()
    log.warning("%s Running internal HTTP control server in standby mode (will not reconnect to Discord until restarted).", reason)
    await asyncio.Event().wait()


if __name__ == "__main__":
    import time

    token = os.getenv("DISCORD_BOT_TOKEN", "").strip()
    if not token or token == "your_discord_bot_token":
        asyncio.run(run_standby_http_only("No DISCORD_BOT_TOKEN set."))
    else:
        try:
            bot.run(token, log_handler=None)
        except discord.PrivilegedIntentsRequired:
            log.warning(
                "Privileged Gateway Intents (Server Members / Message Content) are disabled in Discord Developer Portal. "
                "Falling back to standard intents so all slash commands, buttons & backend sync still work online! "
                "Enable both toggles under Developer Portal -> Bot -> Privileged Gateway Intents and restart to activate thread mirroring."
            )
            try:
                bot = GameTableSyncBot(privileged_intents=False)
                bot.run(token, log_handler=None)
            except Exception as fallback_exc:
                log.exception("Fallback bot startup failed: %s", fallback_exc)
                asyncio.run(run_standby_http_only("Fallback startup failed."))
        except discord.LoginFailure:
            log.error(
                "FATAL: Invalid or revoked DISCORD_BOT_TOKEN. "
                "Generate a fresh token in Discord Developer Portal -> Bot, update GTS_discord/.env, then restart discord-bot."
            )
            asyncio.run(run_standby_http_only("Invalid DISCORD_BOT_TOKEN."))
        except Exception as exc:
            # Backoff before exiting so Docker restart policy can NEVER hammer Discord Gateway 1000x
            log.exception("FATAL: Discord bot crashed unexpectedly (%s). Sleeping 60s before exit.", exc)
            time.sleep(60)
            raise
