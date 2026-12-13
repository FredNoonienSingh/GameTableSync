"""Discord Modal forms (localized per guild via i18n)."""

from __future__ import annotations

from typing import Awaitable, Callable
import discord

from backend_client import BackendClient
from i18n import t


class ScoreSubmissionModal(discord.ui.Modal):
    def __init__(self, backend: BackendClient, match_id: str, guild_id: int | None) -> None:
        super().__init__(title=t(guild_id, "tournaments.modal_title"))
        self.backend = backend
        self.match_id = match_id
        self.guild_id = guild_id

        self.my_score = discord.ui.TextInput(
            label=t(guild_id, "tournaments.modal_my_score"),
            placeholder=t(guild_id, "tournaments.modal_score_placeholder"),
            required=True,
            max_length=6,
        )
        self.opp_score = discord.ui.TextInput(
            label=t(guild_id, "tournaments.modal_opp_score"),
            placeholder=t(guild_id, "tournaments.modal_score_placeholder"),
            required=True,
            max_length=6,
        )
        self.add_item(self.my_score)
        self.add_item(self.opp_score)

    async def on_submit(self, interaction: discord.Interaction) -> None:
        try:
            s1 = int(self.my_score.value.strip())
            s2 = int(self.opp_score.value.strip())
        except ValueError:
            await interaction.response.send_message(
                t(self.guild_id, "tournaments.invalid_score"), ephemeral=True
            )
            return

        status, payload = await self.backend.submit_match_score(
            self.match_id, interaction.user.id, s1, s2
        )
        if status >= 400:
            await interaction.response.send_message(
                payload.get(
                    "msg",
                    t(self.guild_id, "common.error_generic", status=status, msg="Error"),
                ),
                ephemeral=True,
            )
            return
        await interaction.response.send_message(
            payload.get("msg", t(self.guild_id, "common.updated")), ephemeral=True
        )


class GameNotesModal(discord.ui.Modal):
    def __init__(
        self,
        guild_id: int | None,
        *,
        initial_title: str = "",
        initial_body: str = "",
        on_save: Callable[[discord.Interaction, str, str], Awaitable[None]],
    ) -> None:
        super().__init__(title=t(guild_id, "games.wizard_notes_modal_title"))
        self._on_save = on_save

        self.game_title = discord.ui.TextInput(
            label=t(guild_id, "games.wizard_notes_title_label"),
            placeholder=t(guild_id, "games.wizard_notes_title_placeholder"),
            default=initial_title,
            required=False,
            max_length=100,
        )
        self.game_body = discord.ui.TextInput(
            label=t(guild_id, "games.wizard_notes_body_label"),
            placeholder=t(guild_id, "games.wizard_notes_body_placeholder"),
            default=initial_body,
            style=discord.TextStyle.paragraph,
            required=False,
            max_length=500,
        )
        self.add_item(self.game_title)
        self.add_item(self.game_body)

    async def on_submit(self, interaction: discord.Interaction) -> None:
        await self._on_save(
            interaction,
            self.game_title.value.strip(),
            self.game_body.value.strip(),
        )
