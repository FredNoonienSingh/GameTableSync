"""Pick-up game finder, table availability, gamefinder panel setup, and match rooms."""

from __future__ import annotations

from typing import Optional
import discord
from discord import app_commands
from discord.ext import commands

import ops
from i18n import t
from ui import (
    build_game_control_view,
    build_game_embed,
    build_gamefinder_panel_embed,
    build_gamefinder_panel_view,
)


class GamesCog(commands.Cog):
    def __init__(self, bot: commands.Bot) -> None:
        self.bot = bot

    @app_commands.command(
        name="setup-gamefinder-panel",
        description="Post the permanent Pick-Up Game Finder control panel in this channel",
    )
    @app_commands.checks.has_permissions(manage_channels=True)
    async def slash_setup_gamefinder_panel(self, interaction: discord.Interaction) -> None:
        if not interaction.guild_id or not interaction.channel:
            await interaction.response.send_message(t(None, "common.guild_only"), ephemeral=True)
            return
        if not hasattr(interaction.channel, "send"):
            await interaction.response.send_message(t(interaction.guild_id, "common.guild_only"), ephemeral=True)
            return

        await interaction.channel.send(
            embed=build_gamefinder_panel_embed(interaction.guild_id),
            view=build_gamefinder_panel_view(interaction.guild_id),
        )
        await interaction.response.send_message(
            t(interaction.guild_id, "games.panel_posted", channel_id=interaction.channel.id),
            ephemeral=True,
        )

    @app_commands.command(
        name="games", description="Show open Game Finder challenges for this server's club"
    )
    async def slash_games(self, interaction: discord.Interaction) -> None:
        if not interaction.guild_id:
            await interaction.response.send_message(t(None, "common.guild_only"), ephemeral=True)
            return
        await interaction.response.defer(ephemeral=True)
        backend = getattr(self.bot, "backend")
        status, payload = await backend.list_guild_games(interaction.guild_id)
        if status >= 400:
            await interaction.followup.send(
                payload.get("msg", t(interaction.guild_id, "games.error_loading")),
                ephemeral=True,
            )
            return
        games = payload.get("games") or []
        if not games:
            await interaction.followup.send(
                t(interaction.guild_id, "games.no_upcoming"), ephemeral=True
            )
            return
        first = games[0]
        await interaction.followup.send(
            embed=build_game_embed(first, interaction.guild_id),
            view=build_game_control_view(str(first["id"]), interaction.guild_id),
            ephemeral=True,
        )

    @app_commands.command(
        name="tables", description="Check club table availability right now or at a time"
    )
    @app_commands.describe(
        category="Optional: wargaming, tcg, rpg", duration_minutes="Minutes (default 180)"
    )
    async def slash_tables(
        self,
        interaction: discord.Interaction,
        category: Optional[str] = None,
        duration_minutes: int = 180,
    ) -> None:
        if not interaction.guild_id:
            await interaction.response.send_message(t(None, "common.guild_only"), ephemeral=True)
            return
        await interaction.response.defer(ephemeral=True)
        backend = getattr(self.bot, "backend")
        status, payload = await backend.get_table_availability(
            interaction.guild_id, duration_minutes=duration_minutes, category=category
        )
        if status >= 400:
            await interaction.followup.send(
                payload.get("msg", t(interaction.guild_id, "tables.error_loading")),
                ephemeral=True,
            )
            return
        tables = payload.get("available_tables") or []
        if not tables:
            await interaction.followup.send(
                t(interaction.guild_id, "tables.none_available"), ephemeral=True
            )
            return
        default_dim = t(interaction.guild_id, "tables.default_dimensions")
        lines = [f"• **{tbl['name']}** ({tbl.get('dimensions') or default_dim})" for tbl in tables[:15]]
        header = t(interaction.guild_id, "tables.available_header", count=len(tables))
        await interaction.followup.send(f"{header}\n" + "\n".join(lines), ephemeral=True)

    @app_commands.command(
        name="match-room",
        description="Create a match role + private voice room and move players into it",
    )
    @app_commands.checks.has_permissions(
        manage_channels=True, manage_roles=True, move_members=True
    )
    @app_commands.describe(
        name="Room/role name (e.g. Table-04)", player1="First player", player2="Second player"
    )
    async def slash_match_room(
        self,
        interaction: discord.Interaction,
        name: str,
        player1: discord.Member,
        player2: Optional[discord.Member] = None,
    ) -> None:
        if not interaction.guild_id:
            await interaction.response.send_message(t(None, "common.guild_only"), ephemeral=True)
            return
        await interaction.response.defer(ephemeral=True)
        try:
            role = await ops.create_role(self.bot, interaction.guild_id, name=f"Match: {name}")
            players = [player1] + ([player2] if player2 else [])
            for member in players:
                await ops.set_member_role(
                    self.bot, interaction.guild_id, member.id, int(role["id"]), assign=True
                )
            voice = await ops.create_channel(
                self.bot,
                interaction.guild_id,
                name=name,
                channel_type="voice",
                private_role_ids=[int(role["id"])],
            )
            moved_res = await ops.move_members_to_voice(
                self.bot, interaction.guild_id, int(voice["id"]), [m.id for m in players]
            )
            await interaction.followup.send(
                t(
                    interaction.guild_id,
                    "match_room.created",
                    role_name=role["name"],
                    channel_id=voice["id"],
                    moved=len(moved_res["moved"]),
                    skipped=len(moved_res["skipped"]),
                ),
                ephemeral=True,
            )
        except ops.DiscordOpError as exc:
            await interaction.followup.send(
                t(
                    interaction.guild_id,
                    "match_room.failed",
                    status=exc.status,
                    msg=exc.message,
                ),
                ephemeral=True,
            )


async def setup(bot: commands.Bot) -> None:
    await bot.add_cog(GamesCog(bot))
