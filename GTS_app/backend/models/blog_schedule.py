from datetime import datetime
from sqlalchemy.dialects.postgresql import UUID
from extensions import db


class BlogPostSchedule(db.Model):
    __tablename__ = "blog_post_schedules"

    post_key = db.Column(db.String(64), primary_key=True)
    sort_order = db.Column(db.Integer, default=0, nullable=False)
    publish_at = db.Column(db.DateTime, nullable=False, index=True)
    is_enabled = db.Column(db.Boolean, default=True, nullable=False)
    announcement_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey("announcements.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    announced_at = db.Column(db.DateTime, nullable=True, index=True)
    announced_guild_count = db.Column(db.Integer, default=0, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    updated_at = db.Column(
        db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False
    )

    announcement = db.relationship("Announcement", foreign_keys=[announcement_id])

    def is_live(self, now: datetime | None = None) -> bool:
        ref = now or datetime.utcnow()
        return bool(self.is_enabled and self.publish_at and self.publish_at <= ref)
