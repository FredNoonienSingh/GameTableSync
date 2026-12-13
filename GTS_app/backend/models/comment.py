import uuid
from datetime import datetime
from sqlalchemy.dialects.postgresql import JSONB, UUID
from extensions import db


from .enums import CommentEntityType, CommentSource

VALID_COMMENT_ENTITY_TYPES = tuple(e.value for e in CommentEntityType)


class MirroredComment(db.Model):
    """
    Shared bidirectional comment / chat message mirrored between GTS and Discord threads.
    Supports: Pick-Up Games, Announcements, Events, Tournaments, and Campaigns.
    """

    __tablename__ = "mirrored_comments"

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    entity_type = db.Column(db.String(32), nullable=False, index=True)
    entity_id = db.Column(UUID(as_uuid=False), nullable=False, index=True)

    # Populated for GTS authors and Discord authors who have linked their GTS account
    user_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    # External Discord author snapshot (used for unlinked Discord members & display fallback)
    external_discord_user_id = db.Column(db.String(64), nullable=True, index=True)
    external_author_name = db.Column(db.String(100), nullable=True)
    external_author_avatar = db.Column(db.String(512), nullable=True)

    content = db.Column(db.Text, nullable=False, default="")
    attachments = db.Column(JSONB, default=list, nullable=False)

    # 'gts' | 'discord'
    source = db.Column(db.String(16), nullable=False, default="gts")

    discord_channel_id = db.Column(db.String(64), nullable=True, index=True)
    discord_message_id = db.Column(db.String(64), unique=True, nullable=True, index=True)

    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False, index=True)
    edited_at = db.Column(db.DateTime, nullable=True)
    deleted_at = db.Column(db.DateTime, nullable=True, index=True)

    user = db.relationship("User", foreign_keys=[user_id])
