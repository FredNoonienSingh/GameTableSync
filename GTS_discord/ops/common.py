"""Shared helpers and error types for Discord API operations."""

from __future__ import annotations

from typing import Any
import discord


class DiscordOpError(Exception):
    def __init__(self, status: int, message: str) -> None:
        super().__init__(message)
        self.status = status
        self.message = message


def get_guild(bot: discord.Client, guild_id: int) -> discord.Guild:
    guild = bot.get_guild(guild_id)
    if guild is None:
        raise DiscordOpError(404, f"Guild {guild_id} not found or bot is not a member.")
    return guild


def parse_color(raw_color: str | int | None) -> discord.Color:
    if raw_color is None:
        return discord.Color.default()
    if isinstance(raw_color, int):
        return discord.Color(raw_color)
    cleaned = str(raw_color).strip().lstrip("#")
    try:
        return discord.Color(int(cleaned, 16))
    except ValueError as exc:
        raise DiscordOpError(400, f"Invalid hex color '{raw_color}'.") from exc


def build_embed(embed_dict: dict[str, Any] | None) -> discord.Embed | None:
    if not embed_dict:
        return None
    color = parse_color(embed_dict.get("color"))
    embed = discord.Embed(
        title=embed_dict.get("title"),
        description=embed_dict.get("description"),
        url=embed_dict.get("url"),
        color=color,
    )
    for field in embed_dict.get("fields") or []:
        embed.add_field(
            name=str(field.get("name", "")),
            value=str(field.get("value", "")),
            inline=bool(field.get("inline", False)),
        )
    footer = embed_dict.get("footer")
    if isinstance(footer, dict) and footer.get("text"):
        embed.set_footer(text=str(footer["text"]))
    image = embed_dict.get("image")
    if isinstance(image, dict) and image.get("url"):
        embed.set_image(url=str(image["url"]))
    elif isinstance(image, str) and image:
        embed.set_image(url=image)
    thumb = embed_dict.get("thumbnail")
    if isinstance(thumb, dict) and thumb.get("url"):
        embed.set_thumbnail(url=str(thumb["url"]))
    elif isinstance(thumb, str) and thumb:
        embed.set_thumbnail(url=thumb)
    return embed
