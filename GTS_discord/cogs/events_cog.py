"""Club events listing and persistent RSVP controls."""

from __future__ import annotations

import discord
from discord import app_commands
from discord.ext import commands

from i18n import t
from ui import build_event_control_view, build_event_embed


class EventsCog(commands.Cog):
    def __init__(self, bot: commands.Bot) -> None:
        self.bot = bot

    @app_commands.command(name="events", description="Show upcoming club events with quick RSVP")
    async def slash_events(self, interaction: discord.Interaction) -> None:
        if not interaction.guild_id:
            await interaction.response.send_message(t(None, "common.guild_only"), ephemeral=True)
            return
        await interaction.response.defer(ephemeral=True)
        backend = getattr(self.bot, "backend")
        status, payload = await backend.list_guild_events(interaction.guild_id)
        if status >= 400:
            await interaction.followup.send(
                payload.get("msg", t(interaction.guild_id, "events.error_loading")),
                ephemeral=True,
            )
            return
        events = payload.get("events") or []
        if not events:
            await interaction.followup.send(
                t(interaction.guild_id, "events.no_upcoming"), ephemeral=True
            )
            return
        ev = events[0]
        await interaction.followup.send(
            embed=build_event_embed(ev, interaction.guild_id),
            view=build_event_control_view(str(ev["id"]), interaction.guild_id),
            ephemeral=True,
        )


async def setup(bot: commands.Bot) -> None:
    await bot.add_cog(EventsCog(bot))
