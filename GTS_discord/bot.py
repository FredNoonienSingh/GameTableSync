"""Slim entrypoint for the modular GameTableSync Discord Bot."""

from __future__ import annotations

import asyncio
import logging
import os
from typing import Optional
from aiohttp import web
import discord
from discord.ext import commands
from dotenv import load_dotenv

from backend_client import BackendClient
from cogs import EXTENSIONS
from http_server import create_bot_http_app
from ui import register_persistent_items

load_dotenv()

logging.basicConfig(
    level=os.getenv("LOG_LEVEL", "INFO").upper(),
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
log = logging.getLogger("gts-discord")


class GameTableSyncBot(commands.Bot):
    def __init__(self) -> None:
        intents = discord.Intents.default()
        intents.members = True
        intents.voice_states = True
        intents.message_content = True
        super().__init__(command_prefix="!", intents=intents)

        self.backend = BackendClient()
        self._http_runner: Optional[web.AppRunner] = None

    async def setup_hook(self) -> None:
        register_persistent_items(self)
        for ext in EXTENSIONS:
            await self.load_extension(ext)
            log.info("Loaded cog extension: %s", ext)

        await self.start_internal_http_server()
        synced = await self.tree.sync()
        log.info("Synced %d application slash commands.", len(synced))

    async def on_ready(self) -> None:
        log.info("GTS Discord Bot online as %s across %d guild(s).", self.user, len(self.guilds))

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


bot = GameTableSyncBot()


async def run_standby_http_only() -> None:
    await bot.start_internal_http_server()
    log.warning("No DISCORD_BOT_TOKEN set; running internal HTTP control server in standby mode.")
    await asyncio.Event().wait()


if __name__ == "__main__":
    token = os.getenv("DISCORD_BOT_TOKEN", "").strip()
    if not token or token == "your_discord_bot_token":
        asyncio.run(run_standby_http_only())
    else:
        bot.run(token, log_handler=None)
