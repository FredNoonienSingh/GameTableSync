"""
Persistent Discord UI components (`discord.ui.DynamicItem`, `timeout=None`).

All buttons survive bot restarts and never time out after 15 minutes.
Every label and response is localized per server via `i18n.t()`.
"""

from __future__ import annotations

import re
from typing import Any
import discord

from i18n import t, translator
from .embeds import build_game_embed
from .game_wizard import GameCreationWizardView
from .modals import ScoreSubmissionModal
from .theme import EMOJIS, get_account_link_url, get_frontend_url


def _link_account_view(guild_id: int | None) -> discord.ui.View:
    locale = translator.get_guild_locale(guild_id)
    view = discord.ui.View()
    view.add_item(
        discord.ui.Button(
            label=t(guild_id, "common.link_account_button"),
            emoji=EMOJIS["link"],
            style=discord.ButtonStyle.link,
            url=get_account_link_url(locale),
        )
    )
    return view


class GameJoinButton(
    discord.ui.DynamicItem[discord.ui.Button],
    template=r"gts:game:join:(?P<game_id>[a-zA-Z0-9_-]+)",
):
    def __init__(self, game_id: str, guild_id: int | None = None) -> None:
        super().__init__(
            discord.ui.Button(
                label=t(guild_id, "games.btn_join_leave"),
                emoji=EMOJIS["game"],
                style=discord.ButtonStyle.primary,
                custom_id=f"gts:game:join:{game_id}",
            )
        )
        self.game_id = game_id

    @classmethod
    async def from_custom_id(
        cls,
        interaction: discord.Interaction,
        item: discord.ui.Button,
        match: re.Match[str],
    ) -> "GameJoinButton":
        return cls(match.group("game_id"), interaction.guild_id)

    async def callback(self, interaction: discord.Interaction) -> None:
        bot = interaction.client
        backend = getattr(bot, "backend")
        status, payload = await backend.toggle_game_join(self.game_id, interaction.user.id)
        if status == 401:
            await interaction.response.send_message(
                t(interaction.guild_id, "common.not_linked_account"),
                view=_link_account_view(interaction.guild_id),
                ephemeral=True,
            )
            return
        if status >= 400:
            await interaction.response.send_message(
                payload.get("msg", t(interaction.guild_id, "games.join_error")),
                ephemeral=True,
            )
            return
        game = payload.get("game")
        if game:
            await interaction.response.edit_message(
                embed=build_game_embed(game, interaction.guild_id),
                view=build_game_control_view(self.game_id, interaction.guild_id),
            )
        else:
            await interaction.response.send_message(
                payload.get("msg", t(interaction.guild_id, "common.updated")),
                ephemeral=True,
            )


class EventRsvpButton(
    discord.ui.DynamicItem[discord.ui.Button],
    template=r"gts:event:rsvp:(?P<event_id>[a-zA-Z0-9_-]+)",
):
    def __init__(self, event_id: str, guild_id: int | None = None) -> None:
        super().__init__(
            discord.ui.Button(
                label=t(guild_id, "events.btn_rsvp"),
                emoji=EMOJIS["event"],
                style=discord.ButtonStyle.success,
                custom_id=f"gts:event:rsvp:{event_id}",
            )
        )
        self.event_id = event_id

    @classmethod
    async def from_custom_id(
        cls,
        interaction: discord.Interaction,
        item: discord.ui.Button,
        match: re.Match[str],
    ) -> "EventRsvpButton":
        return cls(match.group("event_id"), interaction.guild_id)

    async def callback(self, interaction: discord.Interaction) -> None:
        bot = interaction.client
        backend = getattr(bot, "backend")
        status, payload = await backend.toggle_event_attend(self.event_id, interaction.user.id)
        if status == 401:
            await interaction.response.send_message(
                t(interaction.guild_id, "common.not_linked_account"),
                view=_link_account_view(interaction.guild_id),
                ephemeral=True,
            )
            return
        await interaction.response.send_message(
            payload.get(
                "msg",
                t(interaction.guild_id, "common.updated"),
            ),
            ephemeral=True,
        )


class TournamentScoreButton(
    discord.ui.DynamicItem[discord.ui.Button],
    template=r"gts:match:score:(?P<match_id>[a-zA-Z0-9_-]+)",
):
    def __init__(self, match_id: str, guild_id: int | None = None) -> None:
        super().__init__(
            discord.ui.Button(
                label=t(guild_id, "tournaments.btn_report_score"),
                emoji=EMOJIS["score"],
                style=discord.ButtonStyle.primary,
                custom_id=f"gts:match:score:{match_id}",
            )
        )
        self.match_id = match_id

    @classmethod
    async def from_custom_id(
        cls,
        interaction: discord.Interaction,
        item: discord.ui.Button,
        match: re.Match[str],
    ) -> "TournamentScoreButton":
        return cls(match.group("match_id"), interaction.guild_id)

    async def callback(self, interaction: discord.Interaction) -> None:
        bot = interaction.client
        backend = getattr(bot, "backend")
        modal = ScoreSubmissionModal(backend, self.match_id, interaction.guild_id)
        await interaction.response.send_modal(modal)


class CreateGameButton(
    discord.ui.DynamicItem[discord.ui.Button],
    template=r"gts:panel:create_game:(?P<guild_id>[0-9]+)",
):
    def __init__(self, guild_id: int) -> None:
        super().__init__(
            discord.ui.Button(
                label=t(guild_id, "games.btn_create_game"),
                emoji=EMOJIS["logo"],
                style=discord.ButtonStyle.primary,
                custom_id=f"gts:panel:create_game:{guild_id}",
            )
        )
        self.guild_id = guild_id

    @classmethod
    async def from_custom_id(
        cls,
        interaction: discord.Interaction,
        item: discord.ui.Button,
        match: re.Match[str],
    ) -> "CreateGameButton":
        return cls(int(match.group("guild_id")))

    async def callback(self, interaction: discord.Interaction) -> None:
        if not interaction.guild_id:
            await interaction.response.send_message(
                t(None, "common.guild_only"), ephemeral=True
            )
            return
        await interaction.response.defer(ephemeral=True)
        bot = interaction.client
        backend = getattr(bot, "backend")
        status, payload = await backend.get_guild_game_options(
            interaction.guild_id, interaction.user.id
        )
        if status >= 400:
            await interaction.followup.send(
                payload.get(
                    "msg",
                    t(interaction.guild_id, "games.error_loading"),
                ),
                ephemeral=True,
            )
            return
        if not payload.get("user_linked"):
            await interaction.followup.send(
                t(interaction.guild_id, "common.not_linked_account"),
                view=_link_account_view(interaction.guild_id),
                ephemeral=True,
            )
            return

        wizard = GameCreationWizardView(
            backend,
            interaction.guild_id,
            interaction.user.id,
            systems=payload.get("systems") or [],
            club_info=payload.get("club") or {},
            user_lists=payload.get("user_lists") or [],
        )
        await interaction.followup.send(
            embed=wizard.build_embed(), view=wizard, ephemeral=True
        )


class SetLanguageButton(
    discord.ui.DynamicItem[discord.ui.Button],
    template=r"gts:setup:lang:(?P<locale>[a-z]{2})",
):
    def __init__(self, locale_code: str) -> None:
        meta = translator.get_locale_meta(locale_code)
        super().__init__(
            discord.ui.Button(
                label=meta["name"],
                emoji=meta["flag"],
                style=discord.ButtonStyle.secondary,
                custom_id=f"gts:setup:lang:{locale_code}",
            )
        )
        self.locale_code = locale_code

    @classmethod
    async def from_custom_id(
        cls,
        interaction: discord.Interaction,
        item: discord.ui.Button,
        match: re.Match[str],
    ) -> "SetLanguageButton":
        return cls(match.group("locale"))

    async def callback(self, interaction: discord.Interaction) -> None:
        if not interaction.guild_id:
            await interaction.response.send_message(t(None, "common.guild_only"), ephemeral=True)
            return
        member = interaction.user
        if isinstance(member, discord.Member) and not member.guild_permissions.manage_guild:
            await interaction.response.send_message(
                t(interaction.guild_id, "setup.language_admin_only"), ephemeral=True
            )
            return

        code = translator.set_guild_locale(interaction.guild_id, self.locale_code)
        meta = translator.get_locale_meta(code)
        await interaction.response.send_message(
            t(interaction.guild_id, "setup.language_set", flag=meta["flag"], name=meta["name"]),
            ephemeral=True,
        )


def build_game_control_view(game_id: str, guild_id: int | None) -> discord.ui.View:
    locale = translator.get_guild_locale(guild_id)
    view = discord.ui.View(timeout=None)
    view.add_item(GameJoinButton(game_id, guild_id))
    view.add_item(
        discord.ui.Button(
            label=t(guild_id, "common.open_in_gts"),
            emoji=EMOJIS["link"],
            style=discord.ButtonStyle.link,
            url=f"{get_frontend_url()}/{locale}/games",
        )
    )
    return view


def build_event_control_view(event_id: str, guild_id: int | None) -> discord.ui.View:
    locale = translator.get_guild_locale(guild_id)
    view = discord.ui.View(timeout=None)
    view.add_item(EventRsvpButton(event_id, guild_id))
    view.add_item(
        discord.ui.Button(
            label=t(guild_id, "common.open_in_gts"),
            emoji=EMOJIS["link"],
            style=discord.ButtonStyle.link,
            url=f"{get_frontend_url()}/{locale}",
        )
    )
    return view


def build_tournament_match_view(match_id: str, guild_id: int | None) -> discord.ui.View:
    view = discord.ui.View(timeout=None)
    view.add_item(TournamentScoreButton(match_id, guild_id))
    return view


def build_gamefinder_panel_view(guild_id: int) -> discord.ui.View:
    locale = translator.get_guild_locale(guild_id)
    view = discord.ui.View(timeout=None)
    view.add_item(CreateGameButton(guild_id))
    view.add_item(
        discord.ui.Button(
            label=t(guild_id, "common.link_account_button"),
            emoji=EMOJIS["link"],
            style=discord.ButtonStyle.link,
            url=get_account_link_url(locale),
        )
    )
    return view


def build_language_picker_view() -> discord.ui.View:
    view = discord.ui.View(timeout=None)
    for meta in translator.list_locales():
        view.add_item(SetLanguageButton(meta["code"]))
    return view


def build_panel_view(panel: dict[str, Any] | None, guild_id: int) -> discord.ui.View | None:
    """Factory used by the internal HTTP API to attach persistent controls to backend posts."""
    if not isinstance(panel, dict):
        return None
    kind = str(panel.get("type") or "").strip().lower()
    entity_id = str(panel.get("id") or "").strip()
    if kind == "game" and entity_id:
        return build_game_control_view(entity_id, guild_id)
    if kind == "event" and entity_id:
        return build_event_control_view(entity_id, guild_id)
    if kind == "tournament_match" and entity_id:
        return build_tournament_match_view(entity_id, guild_id)
    if kind == "gamefinder_panel":
        return build_gamefinder_panel_view(guild_id)
    return None


def register_persistent_items(bot: discord.Client) -> None:
    bot.add_dynamic_items(
        GameJoinButton,
        EventRsvpButton,
        TournamentScoreButton,
        CreateGameButton,
        SetLanguageButton,
    )
