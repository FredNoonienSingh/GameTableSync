"""Server onboarding, per-guild language selection, club linking, and diagnostics."""

from __future__ import annotations

import logging
import discord
from discord import app_commands
from discord.ext import commands

import ops
from i18n import SUPPORTED_LOCALES, t, translator
from ui import (
    build_gamefinder_panel_embed,
    build_gamefinder_panel_view,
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
        name="link-club", description="Info on how to link this Discord server to your GameTableSync club"
    )
    async def slash_link_club(self, interaction: discord.Interaction) -> None:
        if not interaction.guild_id:
            await interaction.response.send_message(t(None, "common.guild_only"), ephemeral=True)
            return
        await interaction.response.send_message(
            t(interaction.guild_id, "setup.link_via_frontend", guild_id=str(interaction.guild_id)),
            ephemeral=True,
        )

    @app_commands.command(
        name="update",
        description="Check & auto-setup all GameTableSync channels, forums, permissions & subscription",
    )
    @app_commands.checks.has_permissions(manage_guild=True)
    async def slash_update(self, interaction: discord.Interaction) -> None:
        if not interaction.guild:
            await interaction.response.send_message(t(None, "common.guild_only"), ephemeral=True)
            return
        await interaction.response.defer(ephemeral=True)

        guild_id = interaction.guild.id
        backend = getattr(self.bot, "backend")
        g_status, g_data = await backend.get_guild_club(guild_id)

        if g_status != 200:
            await interaction.followup.send(
                t(guild_id, "setup.update_not_linked", guild_id=str(guild_id)),
                ephemeral=True,
            )
            return

        if not g_data.get("subscription_active"):
            await interaction.followup.send(
                t(guild_id, "setup.subscription_required", club_name=g_data.get("name", "Club")),
                ephemeral=True,
            )
            return

        result = await ops.ensure_server_structure(
            self.bot,
            guild_id,
            g_data.get("discord_config") or {},
            panel_embed=build_gamefinder_panel_embed(guild_id),
            panel_view=build_gamefinder_panel_view(guild_id),
            backend=backend,
        )

        if result.get("config_updates"):
            await backend.sync_guild_structure(guild_id, result["config_updates"])

        all_ready = bool(result.get("all_ready"))
        embed = discord.Embed(
            title=t(guild_id, "setup.update_title"),
            description=t(
                guild_id,
                "setup.update_all_ok" if all_ready else "setup.update_action_needed",
                club_name=g_data.get("name", "Club"),
            ),
            color=0x22C55E if all_ready else 0xF59F00,
        )

        status_icons = {"ok": "✅", "created": "🛠️", "missing": "❌", "error": "❌"}
        check_lines = []
        for chk in result.get("checks", []):
            icon = status_icons.get(chk["status"], "ℹ️")
            label = t(guild_id, f"setup.check_{chk['key']}")
            name = chk.get("name", "")
            detail = f" — *{chk['detail']}*" if chk.get("detail") else ""
            state_txt = t(guild_id, f"setup.state_{chk['status']}")
            check_lines.append(f"{icon} **{label}**: `{name}` ({state_txt}){detail}")

        embed.add_field(
            name=t(guild_id, "setup.update_field_structure"),
            value="\n".join(check_lines) or "-",
            inline=False,
        )

        perm_audit = result.get("permissions") or {}
        perm_lines = [
            t(guild_id, "setup.perm_ok" if p["granted"] else "setup.perm_missing", perm=p["label"])
            for p in perm_audit.get("permissions", [])
        ]
        embed.add_field(
            name=t(guild_id, "setup.status_field_perms"),
            value="\n".join(perm_lines) or "-",
            inline=False,
        )

        embed.add_field(
            name=t(guild_id, "setup.update_field_subscription"),
            value=t(guild_id, "setup.subscription_active_badge", tier=str(g_data.get("tier") or "")),
            inline=True,
        )
        embed.add_field(
            name=t(guild_id, "setup.status_field_lang"),
            value=translator.get_guild_locale(guild_id).upper(),
            inline=True,
        )

        await interaction.followup.send(embed=embed, ephemeral=True)

    @commands.Cog.listener()
    async def on_member_join(self, member: discord.Member) -> None:
        """Auto-assigns the GTS-Linked role when a member with a linked GTS account joins."""
        if member.bot or not member.guild:
            return
        backend = getattr(self.bot, "backend", None)
        if backend is None:
            return
        g_status, g_data = await backend.get_guild_club(member.guild.id)
        if g_status != 200 or not g_data.get("subscription_active"):
            return
        role_id = (g_data.get("discord_config") or {}).get("linked_role_id")
        if not role_id:
            return
        try:
            role = member.guild.get_role(int(role_id))
        except (ValueError, TypeError):
            return
        if role is None:
            return
        l_status, l_data = await backend.resolve_linked_members(
            member.guild.id, [str(member.id)]
        )
        if l_status == 200 and str(member.id) in (l_data.get("linked_discord_ids") or []):
            try:
                await member.add_roles(
                    role, reason="GameTableSync: auto-verified GTS member on join"
                )
            except Exception:
                pass


async def setup(bot: commands.Bot) -> None:
    await bot.add_cog(SetupCog(bot))
