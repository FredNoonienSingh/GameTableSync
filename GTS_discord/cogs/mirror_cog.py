"""
Inbound Discord event & reply/thread mirroring listener.

Strict loop prevention: always ignores bot messages and webhook messages so
GTS -> Discord mirrored messages never bounce back into GTS.
"""

from __future__ import annotations

from typing import Any
import discord
from discord.ext import commands


def _serialize_message(message: discord.Message) -> dict[str, Any]:
    is_thread = isinstance(message.channel, discord.Thread)
    parent_id = str(message.channel.parent_id) if is_thread and message.channel.parent_id else None
    reply_to_id = (
        str(message.reference.message_id)
        if message.reference and message.reference.message_id
        else None
    )
    return {
        "guild_id": str(message.guild.id) if message.guild else None,
        "channel_id": str(message.channel.id),
        "parent_channel_id": parent_id,
        "is_thread": is_thread,
        "message_id": str(message.id),
        "reply_to_message_id": reply_to_id,
        "discord_user_id": str(message.author.id),
        "author_name": message.author.display_name,
        "author_username": message.author.name,
        "author_avatar_url": str(message.author.display_avatar.url)
        if message.author.display_avatar
        else None,
        "content": message.content or "",
        "attachments": [
            {
                "url": att.url,
                "filename": att.filename,
                "content_type": att.content_type,
            }
            for att in message.attachments
        ],
        "created_at": message.created_at.isoformat() if message.created_at else None,
    }


def _should_forward_message(message: discord.Message) -> bool:
    if message.guild is None:
        return False
    # Loop prevention: never forward bot or webhook messages back to GTS
    if message.author.bot or message.webhook_id is not None:
        return False
    # Only forward thread messages (forum posts / discussion threads) or direct replies
    is_thread = isinstance(message.channel, discord.Thread)
    is_reply = message.reference is not None
    return is_thread or is_reply


class MirrorCog(commands.Cog):
    def __init__(self, bot: commands.Bot) -> None:
        self.bot = bot

    @commands.Cog.listener()
    async def on_member_join(self, member: discord.Member) -> None:
        backend = getattr(self.bot, "backend")
        await backend.notify_discord_hook(
            "member_joined",
            {
                "guild_id": str(member.guild.id),
                "discord_user_id": str(member.id),
                "username": member.name,
            },
        )

    @commands.Cog.listener()
    async def on_member_remove(self, member: discord.Member) -> None:
        backend = getattr(self.bot, "backend")
        await backend.notify_discord_hook(
            "member_left",
            {
                "guild_id": str(member.guild.id),
                "discord_user_id": str(member.id),
                "username": member.name,
            },
        )

    @commands.Cog.listener()
    async def on_message(self, message: discord.Message) -> None:
        if not _should_forward_message(message):
            return

        # Enforce per-match-thread write rights inside restricted pickup-games forums:
        # if @everyone cannot write in threads of this parent forum, only joined members
        # of THIS specific thread (or server moderators) may post here.
        if (
            isinstance(message.channel, discord.Thread)
            and isinstance(message.channel.parent, discord.ForumChannel)
            and message.guild is not None
            and isinstance(message.author, discord.Member)
        ):
            parent = message.channel.parent
            everyone_ow = parent.overwrites_for(message.guild.default_role)
            if everyone_ow.send_messages_in_threads is False:
                perms = message.author.guild_permissions
                is_mod = bool(perms.administrator or perms.manage_threads or perms.manage_messages)
                if not is_mod:
                    try:
                        members = await message.channel.fetch_members()
                        is_joined = any(m.id == message.author.id for m in members)
                    except Exception:
                        is_joined = True
                    if not is_joined:
                        try:
                            await message.delete()
                        except Exception:
                            pass
                        return

        backend = getattr(self.bot, "backend")
        await backend.notify_discord_hook("message_created", _serialize_message(message))

    @commands.Cog.listener()
    async def on_message_edit(
        self, _before: discord.Message, after: discord.Message
    ) -> None:
        if not _should_forward_message(after):
            return
        backend = getattr(self.bot, "backend")
        await backend.notify_discord_hook("message_edited", _serialize_message(after))

    @commands.Cog.listener()
    async def on_message_delete(self, message: discord.Message) -> None:
        if not _should_forward_message(message):
            return
        backend = getattr(self.bot, "backend")
        await backend.notify_discord_hook(
            "message_deleted",
            {
                "guild_id": str(message.guild.id) if message.guild else None,
                "channel_id": str(message.channel.id),
                "is_thread": isinstance(message.channel, discord.Thread),
                "message_id": str(message.id),
            },
        )


async def setup(bot: commands.Bot) -> None:
    await bot.add_cog(MirrorCog(bot))
