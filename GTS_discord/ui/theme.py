"""GTS visual theme constants, custom Application Emoji slots, and deep-link URLs."""

from __future__ import annotations

import os
from datetime import datetime
import discord

# Core GTS Palette (matches packages/ui/styles/variables.css)
COLOR_PRIMARY = discord.Color(0x1864FF)
COLOR_ACCENT = discord.Color(0x29D4FF)
COLOR_GOLD = discord.Color(0xE5C158)
COLOR_SUCCESS = discord.Color(0x22C55E)
COLOR_WARNING = discord.Color(0xF59F00)
COLOR_DANGER = discord.Color(0xE0282B)

# Custom Discord Application Emojis can be injected via env (e.g. GTS_EMOJI_GAME="<:gts_dice:12345>")
EMOJIS: dict[str, str] = {
    "logo": os.getenv("GTS_EMOJI_LOGO", "🎲"),
    "game": os.getenv("GTS_EMOJI_GAME", "⚔️"),
    "event": os.getenv("GTS_EMOJI_EVENT", "📅"),
    "score": os.getenv("GTS_EMOJI_SCORE", "📊"),
    "table": os.getenv("GTS_EMOJI_TABLE", "🪑"),
    "link": os.getenv("GTS_EMOJI_LINK", "🔗"),
    "notes": os.getenv("GTS_EMOJI_NOTES", "📝"),
    "check": os.getenv("GTS_EMOJI_CHECK", "✅"),
}


def get_frontend_url() -> str:
    return (os.getenv("FRONTEND_URL") or "https://app.gametablesync.com").rstrip("/")


def get_account_link_url(locale: str = "de") -> str:
    return f"{get_frontend_url()}/{locale}/account/settings"


def format_discord_timestamp(iso_or_dt: str | datetime | None, fallback: str = "TBD") -> str:
    """Formats an ISO datetime string into Discord's auto-localized <t:unix:F> tag."""
    if not iso_or_dt:
        return fallback
    try:
        dt = (
            iso_or_dt
            if isinstance(iso_or_dt, datetime)
            else datetime.fromisoformat(str(iso_or_dt).replace("Z", "+00:00"))
        )
        return f"<t:{int(dt.timestamp())}:F>"
    except Exception:
        return str(iso_or_dt)[:16]
