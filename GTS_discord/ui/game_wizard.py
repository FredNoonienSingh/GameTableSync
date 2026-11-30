"""
Ephemeral 2-step Pick-Up Game Creation Wizard with cascading Date & Time pickers.

- Step 1: Game System, Format, Points/Size + Optional Notes Modal
- Step 2: 14-day rolling Day Dropdown (with Prev/Next paging) + Time Slot Dropdown
          + live club table availability check via existing `/tables/availability` API.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime, timedelta
import discord

from backend_client import BackendClient
from i18n import t
from .modals import GameNotesModal
from .theme import COLOR_PRIMARY, EMOJIS, format_discord_timestamp

SYSTEM_OPTIONS: tuple[str, ...] = (
    "Warhammer 40k",
    "Age of Sigmar",
    "Magic: The Gathering",
    "Kill Team",
    "Warhammer: The Old World",
    "Star Wars: Shatterpoint",
)
FORMAT_OPTIONS: tuple[str, ...] = ("1v1", "2v2", "Commander (4P)", "Multiplayer")
POINTS_OPTIONS: tuple[str, ...] = ("500", "1000", "1500", "2000", "3000", "Casual / Open")
TIME_SLOTS: tuple[str, ...] = (
    "10:00",
    "11:00",
    "12:00",
    "13:00",
    "14:00",
    "15:00",
    "16:00",
    "17:00",
    "17:30",
    "18:00",
    "18:30",
    "19:00",
    "19:30",
    "20:00",
    "20:30",
    "21:00",
)


@dataclass
class GameDraft:
    system: str = SYSTEM_OPTIONS[0]
    format_type: str = FORMAT_OPTIONS[0]
    points: str = "2000"
    day_offset: int = 0
    selected_date: str = ""
    selected_time: str = "18:00"
    title: str = ""
    notes: str = ""
    available_tables_count: int | None = None

    def __post_init__(self) -> None:
        if not self.selected_date:
            self.selected_date = date.today().isoformat()

    def start_iso(self) -> str:
        return f"{self.selected_date}T{self.selected_time}:00"


class GameCreationWizardView(discord.ui.View):
    def __init__(
        self,
        backend: BackendClient,
        guild_id: int,
        user_id: int,
        *,
        step: int = 1,
        draft: GameDraft | None = None,
    ) -> None:
        super().__init__(timeout=600)
        self.backend = backend
        self.guild_id = guild_id
        self.user_id = user_id
        self.step = step
        self.draft = draft or GameDraft()
        self._build_items()

    def build_embed(self) -> discord.Embed:
        desc_key = "games.wizard_step1_desc" if self.step == 1 else "games.wizard_step2_desc"
        embed = discord.Embed(
            title=f"{EMOJIS['logo']} {t(self.guild_id, 'games.wizard_title', step=self.step)}",
            description=t(self.guild_id, desc_key),
            color=COLOR_PRIMARY,
        )
        start_display = format_discord_timestamp(self.draft.start_iso())
        notes_preview = self.draft.title or self.draft.notes or t(self.guild_id, "common.none")
        summary = t(
            self.guild_id,
            "games.wizard_summary",
            system=self.draft.system,
            format_type=self.draft.format_type,
            points=self.draft.points,
            start_display=start_display,
            notes=notes_preview[:120],
        )
        embed.add_field(name="\u200b", value=summary, inline=False)

        if self.step == 2:
            if self.draft.available_tables_count is None:
                avail_text = t(self.guild_id, "games.wizard_tables_unknown")
            elif self.draft.available_tables_count > 0:
                avail_text = t(
                    self.guild_id, "games.wizard_tables_free", count=self.draft.available_tables_count
                )
            else:
                avail_text = t(self.guild_id, "games.wizard_tables_none")
            embed.add_field(name="\u200b", value=avail_text, inline=False)
        return embed

    def _build_items(self) -> None:
        self.clear_items()
        if self.step == 1:
            self._build_step1()
        else:
            self._build_step2()

    def _build_step1(self) -> None:
        sys_select = discord.ui.Select(
            placeholder=t(self.guild_id, "games.wizard_select_system"),
            options=[
                discord.SelectOption(label=opt, value=opt, default=(opt == self.draft.system))
                for opt in SYSTEM_OPTIONS
            ],
            row=0,
        )
        sys_select.callback = self._on_system_select
        self.add_item(sys_select)

        fmt_select = discord.ui.Select(
            placeholder=t(self.guild_id, "games.wizard_select_format"),
            options=[
                discord.SelectOption(label=opt, value=opt, default=(opt == self.draft.format_type))
                for opt in FORMAT_OPTIONS
            ],
            row=1,
        )
        fmt_select.callback = self._on_format_select
        self.add_item(fmt_select)

        pts_select = discord.ui.Select(
            placeholder=t(self.guild_id, "games.wizard_select_points"),
            options=[
                discord.SelectOption(label=opt, value=opt, default=(opt == self.draft.points))
                for opt in POINTS_OPTIONS
            ],
            row=2,
        )
        pts_select.callback = self._on_points_select
        self.add_item(pts_select)

        next_btn = discord.ui.Button(
            label=t(self.guild_id, "games.wizard_btn_next"),
            style=discord.ButtonStyle.primary,
            row=3,
        )
        next_btn.callback = self._on_next_step
        self.add_item(next_btn)

        notes_btn = discord.ui.Button(
            label=t(self.guild_id, "games.wizard_btn_notes"),
            emoji=EMOJIS["notes"],
            style=discord.ButtonStyle.secondary,
            row=3,
        )
        notes_btn.callback = self._on_open_notes
        self.add_item(notes_btn)

        cancel_btn = discord.ui.Button(
            label=t(self.guild_id, "common.cancel"),
            style=discord.ButtonStyle.danger,
            row=3,
        )
        cancel_btn.callback = self._on_cancel
        self.add_item(cancel_btn)

    def _build_step2(self) -> None:
        base_day = date.today() + timedelta(days=self.draft.day_offset)
        day_options: list[discord.SelectOption] = []
        for idx in range(14):
            d = base_day + timedelta(days=idx)
            iso = d.isoformat()
            label = d.strftime("%a, %d.%m.%Y")
            day_options.append(
                discord.SelectOption(label=label, value=iso, default=(iso == self.draft.selected_date))
            )

        day_select = discord.ui.Select(
            placeholder=t(self.guild_id, "games.wizard_select_day"),
            options=day_options,
            row=0,
        )
        day_select.callback = self._on_day_select
        self.add_item(day_select)

        time_select = discord.ui.Select(
            placeholder=t(self.guild_id, "games.wizard_select_time"),
            options=[
                discord.SelectOption(label=slot, value=slot, default=(slot == self.draft.selected_time))
                for slot in TIME_SLOTS
            ],
            row=1,
        )
        time_select.callback = self._on_time_select
        self.add_item(time_select)

        prev_btn = discord.ui.Button(
            label=t(self.guild_id, "games.wizard_btn_prev_week"),
            style=discord.ButtonStyle.secondary,
            disabled=(self.draft.day_offset <= 0),
            row=2,
        )
        prev_btn.callback = self._on_prev_days
        self.add_item(prev_btn)

        next_days_btn = discord.ui.Button(
            label=t(self.guild_id, "games.wizard_btn_next_week"),
            style=discord.ButtonStyle.secondary,
            row=2,
        )
        next_days_btn.callback = self._on_next_days
        self.add_item(next_days_btn)

        back_btn = discord.ui.Button(
            label=t(self.guild_id, "games.wizard_btn_back"),
            style=discord.ButtonStyle.secondary,
            row=3,
        )
        back_btn.callback = self._on_back_step
        self.add_item(back_btn)

        submit_btn = discord.ui.Button(
            label=t(self.guild_id, "games.wizard_btn_submit"),
            emoji=EMOJIS["check"],
            style=discord.ButtonStyle.success,
            row=3,
        )
        submit_btn.callback = self._on_submit
        self.add_item(submit_btn)

        cancel_btn = discord.ui.Button(
            label=t(self.guild_id, "common.cancel"),
            style=discord.ButtonStyle.danger,
            row=3,
        )
        cancel_btn.callback = self._on_cancel
        self.add_item(cancel_btn)

    async def _refresh_table_availability(self) -> None:
        status, payload = await self.backend.get_table_availability(
            self.guild_id, start_time=self.draft.start_iso()
        )
        if status == 200:
            self.draft.available_tables_count = len(payload.get("available_tables") or [])
        else:
            self.draft.available_tables_count = None

    async def _rerender(self, interaction: discord.Interaction) -> None:
        self._build_items()
        await interaction.response.edit_message(embed=self.build_embed(), view=self)

    async def _on_system_select(self, interaction: discord.Interaction) -> None:
        self.draft.system = interaction.data["values"][0]  # type: ignore[index]
        await self._rerender(interaction)

    async def _on_format_select(self, interaction: discord.Interaction) -> None:
        self.draft.format_type = interaction.data["values"][0]  # type: ignore[index]
        await self._rerender(interaction)

    async def _on_points_select(self, interaction: discord.Interaction) -> None:
        self.draft.points = interaction.data["values"][0]  # type: ignore[index]
        await self._rerender(interaction)

    async def _on_next_step(self, interaction: discord.Interaction) -> None:
        self.step = 2
        await interaction.response.defer()
        await self._refresh_table_availability()
        self._build_items()
        await interaction.edit_original_response(embed=self.build_embed(), view=self)

    async def _on_back_step(self, interaction: discord.Interaction) -> None:
        self.step = 1
        await self._rerender(interaction)

    async def _on_day_select(self, interaction: discord.Interaction) -> None:
        self.draft.selected_date = interaction.data["values"][0]  # type: ignore[index]
        await interaction.response.defer()
        await self._refresh_table_availability()
        self._build_items()
        await interaction.edit_original_response(embed=self.build_embed(), view=self)

    async def _on_time_select(self, interaction: discord.Interaction) -> None:
        self.draft.selected_time = interaction.data["values"][0]  # type: ignore[index]
        await interaction.response.defer()
        await self._refresh_table_availability()
        self._build_items()
        await interaction.edit_original_response(embed=self.build_embed(), view=self)

    async def _on_prev_days(self, interaction: discord.Interaction) -> None:
        self.draft.day_offset = max(0, self.draft.day_offset - 14)
        await self._rerender(interaction)

    async def _on_next_days(self, interaction: discord.Interaction) -> None:
        self.draft.day_offset += 14
        await self._rerender(interaction)

    async def _on_open_notes(self, interaction: discord.Interaction) -> None:
        async def _save_notes(modal_interaction: discord.Interaction, title: str, body: str) -> None:
            self.draft.title = title
            self.draft.notes = body
            self._build_items()
            await modal_interaction.response.edit_message(embed=self.build_embed(), view=self)

        modal = GameNotesModal(
            self.guild_id,
            initial_title=self.draft.title,
            initial_body=self.draft.notes,
            on_save=_save_notes,
        )
        await interaction.response.send_modal(modal)

    async def _on_cancel(self, interaction: discord.Interaction) -> None:
        self.stop()
        await interaction.response.edit_message(
            content=t(self.guild_id, "common.cancelled"), embed=None, view=None
        )

    async def _on_submit(self, interaction: discord.Interaction) -> None:
        await interaction.response.defer(ephemeral=True)
        points_int = int(self.draft.points) if self.draft.points.isdigit() else None
        description = "\n".join(p for p in (self.draft.title, self.draft.notes) if p).strip()

        status, payload = await self.backend.create_guild_game(
            self.guild_id,
            discord_user_id=interaction.user.id,
            system=self.draft.system,
            format_type=self.draft.format_type,
            points=points_int,
            start_time=self.draft.start_iso(),
            description=description,
        )
        if status == 404:
            await interaction.edit_original_response(
                content=t(
                    self.guild_id,
                    "games.wizard_api_not_ready",
                    system=self.draft.system,
                    format_type=self.draft.format_type,
                    points=self.draft.points,
                    start_display=format_discord_timestamp(self.draft.start_iso()),
                ),
                embed=None,
                view=None,
            )
            return
        if status >= 400:
            await interaction.edit_original_response(
                content=payload.get(
                    "msg",
                    t(self.guild_id, "common.error_generic", status=status, msg="Error"),
                ),
                embed=None,
                view=None,
            )
            return

        self.stop()
        await interaction.edit_original_response(
            content=payload.get("msg")
            or t(self.guild_id, "games.wizard_created", system=self.draft.system),
            embed=None,
            view=None,
        )
