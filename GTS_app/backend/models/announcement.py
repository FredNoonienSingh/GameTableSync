import uuid
from datetime import datetime
from sqlalchemy.dialects.postgresql import UUID
from extensions import db


class Announcement(db.Model):
    __tablename__ = 'announcements'

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    # Nullable: None = Global Platform / SudoAdmin announcement; non-null = Store/Club announcement
    club_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey('clubs.id', ondelete='CASCADE'),
        nullable=True,
        index=True,
    )
    author_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey('users.id', ondelete='SET NULL'),
        nullable=True,
    )
    title = db.Column(db.String(160), nullable=False)
    body = db.Column(db.Text, nullable=False)
    link_url = db.Column(db.String(512), nullable=True)
    image_url = db.Column(db.String(512), nullable=True)
    s3_key = db.Column(db.String(512), nullable=True)
    is_pinned = db.Column(db.Boolean, default=False, nullable=False)
    discord_channel_id = db.Column(db.String(64), nullable=True)
    discord_message_id = db.Column(db.String(64), nullable=True)
    discord_thread_id = db.Column(db.String(64), nullable=True, index=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False, index=True)

    club = db.relationship(
        'Club',
        backref=db.backref('announcements', lazy='dynamic', cascade='all, delete-orphan'),
    )
    author = db.relationship('User', foreign_keys=[author_id])
