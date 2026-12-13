"""
Ephemeral 2-step Pick-Up Game Creation Wizard mirroring the website CreateChallengeModal.

- Pulls available game systems directly from the linked Club's configuration (`GET /game-options`).
- Sections systems by Category (Wargaming vs TCG) just like the website modal.
- Dynamically hides Points for non-point systems (e.g. TCGs / Kill Team) and applies each system's default points.
- Lets linked users pick a saved GTS Army List / Deck or enter custom Army & Notes.
- Supports Duration, Venue Mode (auto-locked to Online for Virtual Clubs), and category-matched table availability.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, timedelta
from typing import Any
import discord

from backend_client import BackendClient
from i18n import t
from .modals import GameNotesModal
from .theme import COLOR_PRIMARY, EMOJIS, format_discord_timestamp

FALLBACK_SYSTEMS: list[dict[str, Any]] = [
    {"name": "Warhammer 40k", "category": "wargaming", "uses_points": True, "default_points": 2000, "uses_army_lists": True},
    {"name": "Age of Sigmar", "category": "wargaming", "uses_points": True, "default_points": 2000, "uses_army_lists": True},
    {"name": "Magic: The Gathering", "category": "tcg", "uses_points": False, "default_points": None, "uses_army_lists": False},
    {"name": "Kill Team", "category": "wargaming", "uses_points": False, "default_points": None, "uses_army_lists": True},
]
FORMAT_OPTIONS: tuple[str, ...] = ("1v1", "2v2")
POINTS_OPTIONS: tuple[str, ...] = ("500", "750", "1000", "1500", "2000", "2500", "3000")
DURATION_OPTIONS: tuple[int, ...] = (60, 120, 180, 240)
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
    system: str = "Warhammer 40k"
    category: str = "wargaming"
    uses_points: bool = True
    uses_army_lists: bool = True
    format_type: str = "1v1"
    points: str = "2000"
    army: str = ""
    army_list_id: str | None = None
    army_list_name: str = ""
    is_virtual: bool = False
    club_is_virtual: bool = False
    day_offset: int = 0
    selected_date: str = ""
    selected_time: str = "18:00"
    duration_minutes: int = 180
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
        systems: list[dict[str, Any]] | None = None,
        club_info: dict[str, Any] | None = None,
        user_lists: list[dict[str, Any]] | None = None,
        step: int = 1,
        draft: GameDraft | None = None,
    ) -> None:
        super().__init__(timeout=600)
        self.backend = backend
        self.guild_id = guild_id
        self.user_id = user_id
        self.systems: list[dict[str, Any]] = systems or FALLBACK_SYSTEMS
        self.club_info: dict[str, Any] = club_info or {}
        self.user_lists: list[dict[str, Any]] = user_lists or []
        self.step = step

        # Preserve canonical category order: wargaming first, then tcg
        seen_cats: list[str] = []
        for cat in ("wargaming", "tcg"):
            if any((s.get("category") or "wargaming") == cat for s in self.systems):
                seen_cats.append(cat)
        if not seen_cats:
            seen_cats = ["wargaming"]
        self.available_categories: list[str] = seen_cats

        if draft is not None:
            self.draft = draft
        else:
            initial_cat = self.available_categories[0]
            cat_systems = self._systems_for_category(initial_cat)
            first_sys = cat_systems[0] if cat_systems else self.systems[0]
            club_virtual = bool(self.club_info.get("is_virtual", False))
            default_pts = first_sys.get("default_points")
            self.draft = GameDraft(
                system=str(first_sys["name"]),
                category=initial_cat,
                uses_points=bool(first_sys.get("uses_points", initial_cat == "wargaming")),
                uses_army_lists=bool(first_sys.get("uses_army_lists", initial_cat == "wargaming")),
                points=str(default_pts) if default_pts else "2000",
                is_virtual=club_virtual,
                club_is_virtual=club_virtual,
                duration_minutes=180 if initial_cat != "tcg" else 120,
            )

        self._build_items()

    def _systems_for_category(self, category: str) -> list[dict[str, Any]]:
        matched = [
            s for s in self.systems if (s.get("category") or "wargaming") == category
        ]
        return matched[:25]

    def _find_system(self, name: str) -> dict[str, Any]:
        for s in self.systems:
            if s["name"] == name:
                return s
        return self.systems[0]

    def _apply_system(self, cfg: dict[str, Any]) -> None:
        self.draft.system = str(cfg["name"])
        self.draft.category = str(cfg.get("category") or "wargaming")
        self.draft.uses_points = bool(cfg.get("uses_points", self.draft.category == "wargaming"))
        self.draft.uses_army_lists = bool(
            cfg.get("uses_army_lists", self.draft.category == "wargaming")
        )
        default_pts = cfg.get("default_points")
        if self.draft.uses_points and default_pts:
            self.draft.points = str(default_pts)
        self.draft.duration_minutes = 180 if self.draft.category != "tcg" else 120
        self.draft.army_list_id = None
        self.draft.army_list_name = ""

    def _matching_lists(self) -> list[dict[str, Any]]:
        if not self.draft.uses_army_lists:
            return []
        target = self.draft.system.strip().lower()
        return [
            al for al in self.user_lists
            if (al.get("system") or "").strip().lower() == target
        ][:24]

    def _category_label(self, cat: str) -> str:
        if cat == "tcg":
            return t(self.guild_id, "games.category_tcg")
        return t(self.guild_id, "games.category_wargaming")

    def build_embed(self) -> discord.Embed:
        desc_key = "games.wizard_step1_desc" if self.step == 1 else "games.wizard_step2_desc"
        embed = discord.Embed(
            title=f"{EMOJIS['logo']} {t(self.guild_id, 'games.wizard_title', step=self.step)}",
            description=t(self.guild_id, desc_key),
            color=COLOR_PRIMARY,
        )
        start_display = format_discord_timestamp(self.draft.start_iso())
        venue_text = (
            t(self.guild_id, "games.wizard_venue_online")
            if self.draft.is_virtual
            else t(
                self.guild_id,
                "games.wizard_venue_in_person",
                club=self.club_info.get("name") or "Club",
            )
        )
        points_display = (
            f"{self.draft.points} pts"
            if self.draft.uses_points
            else t(self.guild_id, "common.none")
        )
        army_display = (
            self.draft.army_list_name
            or self.draft.army
            or t(self.guild_id, "common.none")
        )
        notes_preview = self.draft.notes or t(self.guild_id, "common.none")
        summary = t(
            self.guild_id,
            "games.wizard_summary_v2",
            system=f"{self.draft.system} ({self._category_label(self.draft.category)})",
            format_type=self.draft.format_type,
            points=points_display,
            venue=venue_text,
            army=army_display[:80],
            start_display=start_display,
            duration=self.draft.duration_minutes,
            notes=notes_preview[:120],
        )
        embed.add_field(name="\u200b", value=summary, inline=False)

        if self.step == 2:
            if self.draft.is_virtual:
                avail_text = t(self.guild_id, "games.wizard_tables_virtual")
            elif self.draft.available_tables_count is None:
                avail_text = t(self.guild_id, "games.wizard_tables_unknown")
            elif self.draft.available_tables_count > 0:
                avail_text = t(
                    self.guild_id,
                    "games.wizard_tables_free",
                    count=self.draft.available_tables_count,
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
        next_row = 0

        # Row 0: Category selector (Wargaming vs TCG) — mirrors website CreateChallengeModal
        if len(self.available_categories) > 1:
            cat_select = discord.ui.Select(
                placeholder=t(self.guild_id, "games.wizard_select_category"),
                options=[
                    discord.SelectOption(
                        label=self._category_label(cat),
                        value=cat,
                        emoji="⚔️" if cat == "wargaming" else "🃏",
                        default=(cat == self.draft.category),
                    )
                    for cat in self.available_categories
                ],
                row=next_row,
            )
            cat_select.callback = self._on_category_select
            self.add_item(cat_select)
            next_row += 1

        # System selector filtered to the active category (max 25 per Discord API)
        cat_systems = self._systems_for_category(self.draft.category) or self.systems[:25]
        sys_select = discord.ui.Select(
            placeholder=t(self.guild_id, "games.wizard_select_system"),
            options=[
                discord.SelectOption(
                    label=str(opt["name"])[:100],
                    value=str(opt["name"]),
                    default=(opt["name"] == self.draft.system),
                )
                for opt in cat_systems
            ],
            row=next_row,
        )
        sys_select.callback = self._on_system_select
        self.add_item(sys_select)
        next_row += 1

        # Format selector (1v1 / 2v2)
        fmt_select = discord.ui.Select(
            placeholder=t(self.guild_id, "games.wizard_select_format"),
            options=[
                discord.SelectOption(
                    label=opt, value=opt, default=(opt == self.draft.format_type)
                )
                for opt in FORMAT_OPTIONS
            ],
            row=next_row,
        )
        fmt_select.callback = self._on_format_select
        self.add_item(fmt_select)
        next_row += 1

        # Points selector (only for point-based systems like 40k / AoS / 30k / Old World)
        if self.draft.uses_points and next_row <= 3:
            pts_opts = list(POINTS_OPTIONS)
            if self.draft.points and self.draft.points not in pts_opts:
                pts_opts.append(self.draft.points)
            pts_select = discord.ui.Select(
                placeholder=t(self.guild_id, "games.wizard_select_points"),
                options=[
                    discord.SelectOption(
                        label=f"{opt} pts",
                        value=opt,
                        default=(opt == self.draft.points),
                    )
                    for opt in pts_opts
                ],
                row=next_row,
            )
            pts_select.callback = self._on_points_select
            self.add_item(pts_select)
            next_row += 1

        # Saved Army List selector if row space allows (e.g. single-category club or non-point list system)
        matching_lists = self._matching_lists()
        if matching_lists and next_row <= 3:
            list_options = [
                discord.SelectOption(
                    label=t(self.guild_id, "games.wizard_no_saved_list"),
                    value="__none__",
                    default=(self.draft.army_list_id is None),
                )
            ]
            for al in matching_lists:
                pts_lbl = f" ({al['points']} pts)" if al.get("points") else ""
                list_options.append(
                    discord.SelectOption(
                        label=f"{str(al['name'])[:80]}{pts_lbl}"[:100],
                        value=str(al["id"]),
                        default=(str(al["id"]) == self.draft.army_list_id),
                    )
                )
            list_select = discord.ui.Select(
                placeholder=t(self.guild_id, "games.wizard_select_list"),
                options=list_options,
                row=next_row,
            )
            list_select.callback = self._on_list_select
            self.add_item(list_select)
            next_row += 1

        btn_row = min(next_row, 4)
        next_btn = discord.ui.Button(
            label=t(self.guild_id, "games.wizard_btn_next"),
            style=discord.ButtonStyle.primary,
            row=btn_row,
        )
        next_btn.callback = self._on_next_step
        self.add_item(next_btn)

        notes_btn = discord.ui.Button(
            label=t(self.guild_id, "games.wizard_btn_notes"),
            emoji=EMOJIS["notes"],
            style=discord.ButtonStyle.secondary,
            row=btn_row,
        )
        notes_btn.callback = self._on_open_notes
        self.add_item(notes_btn)

        if not self.draft.club_is_virtual:
            venue_btn = discord.ui.Button(
                label=t(
                    self.guild_id,
                    "games.wizard_btn_switch_in_person"
                    if self.draft.is_virtual
                    else "games.wizard_btn_switch_online",
                ),
                style=discord.ButtonStyle.secondary,
                row=btn_row,
            )
            venue_btn.callback = self._on_toggle_venue
            self.add_item(venue_btn)

        cancel_btn = discord.ui.Button(
            label=t(self.guild_id, "common.cancel"),
            style=discord.ButtonStyle.danger,
            row=btn_row,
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
                discord.SelectOption(
                    label=label, value=iso, default=(iso == self.draft.selected_date)
                )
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
                discord.SelectOption(
                    label=slot, value=slot, default=(slot == self.draft.selected_time)
                )
                for slot in TIME_SLOTS
            ],
            row=1,
        )
        time_select.callback = self._on_time_select
        self.add_item(time_select)

        dur_select = discord.ui.Select(
            placeholder=t(self.guild_id, "games.wizard_select_duration"),
            options=[
                discord.SelectOption(
                    label=t(self.guild_id, "games.wizard_duration_option", minutes=m),
                    value=str(m),
                    default=(m == self.draft.duration_minutes),
                )
                for m in DURATION_OPTIONS
            ],
            row=2,
        )
        dur_select.callback = self._on_duration_select
        self.add_item(dur_select)

        prev_btn = discord.ui.Button(
            label=t(self.guild_id, "games.wizard_btn_prev_week"),
            style=discord.ButtonStyle.secondary,
            disabled=(self.draft.day_offset <= 0),
            row=3,
        )
        prev_btn.callback = self._on_prev_days
        self.add_item(prev_btn)

        next_days_btn = discord.ui.Button(
            label=t(self.guild_id, "games.wizard_btn_next_week"),
            style=discord.ButtonStyle.secondary,
            row=3,
        )
        next_days_btn.callback = self._on_next_days
        self.add_item(next_days_btn)

        if not self.draft.club_is_virtual:
            venue_btn = discord.ui.Button(
                label=t(
                    self.guild_id,
                    "games.wizard_btn_switch_in_person"
                    if self.draft.is_virtual
                    else "games.wizard_btn_switch_online",
                ),
                style=discord.ButtonStyle.secondary,
                row=3,
            )
            venue_btn.callback = self._on_toggle_venue
            self.add_item(venue_btn)

        back_btn = discord.ui.Button(
            label=t(self.guild_id, "games.wizard_btn_back"),
            style=discord.ButtonStyle.secondary,
            row=4,
        )
        back_btn.callback = self._on_back_step
        self.add_item(back_btn)

        no_tables = (
            not self.draft.is_virtual
            and self.draft.available_tables_count is not None
            and self.draft.available_tables_count <= 0
        )
        submit_btn = discord.ui.Button(
            label=t(self.guild_id, "games.wizard_btn_submit"),
            emoji=EMOJIS["check"],
            style=discord.ButtonStyle.success,
            disabled=no_tables,
            row=4,
        )
        submit_btn.callback = self._on_submit
        self.add_item(submit_btn)

        cancel_btn = discord.ui.Button(
            label=t(self.guild_id, "common.cancel"),
            style=discord.ButtonStyle.danger,
            row=4,
        )
        cancel_btn.callback = self._on_cancel
        self.add_item(cancel_btn)

    async def _refresh_table_availability(self) -> None:
        if self.draft.is_virtual:
            self.draft.available_tables_count = None
            return
        status, payload = await self.backend.get_table_availability(
            self.guild_id,
            start_time=self.draft.start_iso(),
            duration_minutes=self.draft.duration_minutes,
            category=self.draft.category,
        )
        if status == 200:
            self.draft.available_tables_count = len(payload.get("available_tables") or [])
        else:
            self.draft.available_tables_count = None

    async def _rerender(self, interaction: discord.Interaction) -> None:
        self._build_items()
        await interaction.response.edit_message(embed=self.build_embed(), view=self)

    async def _on_category_select(self, interaction: discord.Interaction) -> None:
        chosen_cat = interaction.data["values"][0]  # type: ignore[index]
        cat_systems = self._systems_for_category(chosen_cat)
        if cat_systems:
            self._apply_system(cat_systems[0])
        else:
            self.draft.category = chosen_cat
        await self._rerender(interaction)

    async def _on_system_select(self, interaction: discord.Interaction) -> None:
        chosen_name = interaction.data["values"][0]  # type: ignore[index]
        self._apply_system(self._find_system(chosen_name))
        await self._rerender(interaction)

    async def _on_format_select(self, interaction: discord.Interaction) -> None:
        self.draft.format_type = interaction.data["values"][0]  # type: ignore[index]
        await self._rerender(interaction)

    async def _on_points_select(self, interaction: discord.Interaction) -> None:
        self.draft.points = interaction.data["values"][0]  # type: ignore[index]
        await self._rerender(interaction)

    async def _on_list_select(self, interaction: discord.Interaction) -> None:
        val = interaction.data["values"][0]  # type: ignore[index]
        if val == "__none__":
            self.draft.army_list_id = None
            self.draft.army_list_name = ""
        else:
            self.draft.army_list_id = val
            matched = next((al for al in self.user_lists if str(al["id"]) == val), None)
            self.draft.army_list_name = str(matched["name"]) if matched else ""
        await self._rerender(interaction)

    async def _on_toggle_venue(self, interaction: discord.Interaction) -> None:
        if self.draft.club_is_virtual:
            self.draft.is_virtual = True
            await self._rerender(interaction)
            return
        self.draft.is_virtual = not self.draft.is_virtual
        if self.step == 2:
            await interaction.response.defer()
            await self._refresh_table_availability()
            self._build_items()
            await interaction.edit_original_response(embed=self.build_embed(), view=self)
        else:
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

    async def _on_duration_select(self, interaction: discord.Interaction) -> None:
        self.draft.duration_minutes = int(interaction.data["values"][0])  # type: ignore[index]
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
        async def _save_notes(modal_interaction: discord.Interaction, army: str, body: str) -> None:
            self.draft.army = army
            self.draft.notes = body
            self._build_items()
            await modal_interaction.response.edit_message(embed=self.build_embed(), view=self)

        modal = GameNotesModal(
            self.guild_id,
            initial_army=self.draft.army,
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
        points_int = (
            int(self.draft.points)
            if (self.draft.uses_points and self.draft.points.isdigit())
            else None
        )

        status, payload = await self.backend.create_guild_game(
            self.guild_id,
            discord_user_id=interaction.user.id,
            system=self.draft.system,
            format_type=self.draft.format_type,
            points=points_int,
            start_time=self.draft.start_iso(),
            duration_minutes=self.draft.duration_minutes,
            description=self.draft.notes or None,
            required_table_type=self.draft.category,
            is_virtual=self.draft.is_virtual,
            army=self.draft.army or None,
            army_list_id=self.draft.army_list_id,
            is_open_list=bool(self.draft.army_list_id),
        )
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
