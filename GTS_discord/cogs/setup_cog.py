"""Server onboarding, per-guild language selection, club linking, and diagnostics."""

from __future__ import annotations

import logging
import discord
from discord import app_commands
from discord.ext import commands

import ops
from i18n import SUPPORTED_LOCALES, t, translator
from ui import (
    build_language_picker_view,
    build_status_embed,
    build_welcome_setup_embed,
)

log = logging.getLogger("gts-discord.setup")


def _find_welcome_channel(guild: discord.Guild) -> discord.TextChannel | None:
    if guild.system_channel and guild.system_channel.permissions_for(guild.me).send_messages:
        return guild.system_channel
    for ch in guild.text_channels:
        if ch.permissions_for(guild.me).send_messages:
            return ch
    return None


class SetupCog(commands.Cog):
    def __init__(self, bot: commands.Bot) -> None:
        self.bot = bot

    @commands.Cog.listener()
    async def on_guild_join(self, guild: discord.Guild) -> None:
        backend = getattr(self.bot, "backend")
        await backend.notify_discord_hook(
            "guild_joined", {"guild_id": str(guild.id), "guild_name": guild.name}
        )
        channel = _find_welcome_channel(guild)
        if channel is not None:
            try:
                await channel.send(
                    embed=build_welcome_setup_embed(guild.id),
                    view=build_language_picker_view(),
                )
            except Exception as exc:
                log.warning("Could not post welcome language picker in guild %s: %s", guild.id, exc)

    @commands.command(name="sync")
    async def legacy_sync_cmd(self, ctx: commands.Context) -> None:
        await ctx.send(t(ctx.guild.id if ctx.guild else None, "legacy.sync_online"))

    @app_commands.command(
        name="set-language",
        description="Set the GameTableSync bot language for this Discord server",
    )
    @app_commands.checks.has_permissions(manage_guild=True)
    @app_commands.choices(
        language=[
            app_commands.Choice(name="Deutsch (de)", value="de"),
            app_commands.Choice(name="English (en)", value="en"),
            app_commands.Choice(name="Français (fr)", value="fr"),
            app_commands.Choice(name="Polski (pl)", value="pl"),
        ]
    )
    async def slash_set_language(
        self, interaction: discord.Interaction, language: app_commands.Choice[str]
    ) -> None:
        if not interaction.guild_id:
            await interaction.response.send_message(t(None, "common.guild_only"), ephemeral=True)
            return
        if language.value not in SUPPORTED_LOCALES:
            await interaction.response.send_message(
                t(interaction.guild_id, "setup.language_invalid"), ephemeral=True
            )
            return

        code = translator.set_guild_locale(interaction.guild_id, language.value)
        meta = translator.get_locale_meta(code)
        await interaction.response.send_message(
            t(interaction.guild_id, "setup.language_set", flag=meta["flag"], name=meta["name"]),
            ephemeral=True,
        )

    @app_commands.command(
        name="gts-ping", description="Check bidirectional connection to GTS backend"
    )
    async def slash_ping(self, interaction: discord.Interaction) -> None:
        await interaction.response.defer(ephemeral=True)
        backend = getattr(self.bot, "backend")
        status, payload = await backend.health()
        club_info = t(interaction.guild_id, "setup.not_linked_label")
        if interaction.guild_id:
            g_status, g_data = await backend.get_guild_club(interaction.guild_id)
            if g_status == 200:
                club_info = f"{g_data.get('name')} ({g_data.get('tier')})"

        lang = translator.get_guild_locale(interaction.guild_id)
        await interaction.followup.send(
            t(
                interaction.guild_id,
                "setup.ping_response",
                latency=round(self.bot.latency * 1000),
                status=status,
                backend_status=payload.get("status", "error"),
                club_info=club_info,
                lang=lang.upper(),
            ),
            ephemeral=True,
        )

    @app_commands.command(
        name="gts-status",
        description="Audit bot permissions, role hierarchy, language, and club link",
    )
    async def slash_status(self, interaction: discord.Interaction) -> None:
        if not interaction.guild:
            await interaction.response.send_message(t(None, "common.guild_only"), ephemeral=True)
            return
        await interaction.response.defer(ephemeral=True)
        backend = getattr(self.bot, "backend")
        club_info = t(interaction.guild_id, "setup.not_linked_label")
        g_status, g_data = await backend.get_guild_club(interaction.guild.id)
        if g_status == 200:
            club_info = f"{g_data.get('name')} ({g_data.get('tier')})"

        audit = ops.audit_guild_permissions(interaction.guild)
        embed = build_status_embed(interaction.guild.id, audit, club_info)
        await interaction.followup.send(embed=embed, ephemeral=True)

    @app_commands.command(
        name="link-club", description="Link this Discord server to your GameTableSync club"
    )
    @app_commands.describe(club_slug_or_id="Your Club/Store slug or UUID in GameTableSync")
    async def slash_link_club(
        self, interaction: discord.Interaction, club_slug_or_id: str
    ) -> None:
        if not interaction.guild_id:
            await interaction.response.send_message(t(None, "common.guild_only"), ephemeral=True)
            return
        await interaction.response.defer(ephemeral=True)
        backend = getattr(self.bot, "backend")
        status, payload = await backend.link_club_to_guild(
            interaction.guild_id, interaction.user.id, club_slug_or_id.strip()
        )
        await interaction.followup.send(
            payload.get(
                "msg",
                t(interaction.guild_id, "common.error_generic", status=status, msg="Error"),
            ),
            ephemeral=True,
        )


async def setup(bot: commands.Bot) -> None:
    await bot.add_cog(SetupCog(bot))
