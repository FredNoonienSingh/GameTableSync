import uuid
from datetime import datetime
from sqlalchemy.dialects.postgresql import UUID
from extensions import db


class Campaign(db.Model):
    __tablename__ = 'campaigns'

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    club_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey('clubs.id', ondelete='CASCADE'),
        nullable=True,
        index=True,
    )
    created_by_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey('users.id', ondelete='SET NULL'),
        nullable=True,
    )
    dm_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey('users.id', ondelete='SET NULL'),
        nullable=True,
        index=True,
    )

    name = db.Column(db.String(150), nullable=False)
    system = db.Column(db.String(64), nullable=False, index=True)
    # Narrative categories: 'wargaming' | 'rpg'
    category = db.Column(db.String(32), default='wargaming', nullable=False, index=True)
    campaign_type = db.Column(db.String(64), default='Narrative', nullable=False)
    setting = db.Column(db.String(140), nullable=True)
    description = db.Column(db.Text, nullable=True)

    is_virtual = db.Column(db.Boolean, default=False, nullable=False)
    max_players = db.Column(db.Integer, default=8, nullable=False)
    current_chapter = db.Column(db.Integer, default=1, nullable=False)
    total_chapters = db.Column(db.Integer, default=6, nullable=True)
    session_cadence = db.Column(db.String(64), nullable=True)

    # Status values: 'Registration' | 'In Progress' | 'Completed'
    status = db.Column(db.String(32), default='Registration', nullable=False, index=True)
    start_date = db.Column(db.DateTime, nullable=False)
    discord_channel_id = db.Column(db.String(64), nullable=True)
    discord_message_id = db.Column(db.String(64), nullable=True)
    discord_thread_id = db.Column(db.String(64), nullable=True, index=True)
    discord_role_id = db.Column(db.String(64), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    club = db.relationship(
        'Club',
        backref=db.backref('campaigns', lazy='dynamic', cascade='all, delete-orphan'),
    )
    creator = db.relationship('User', foreign_keys=[created_by_id])
    dm = db.relationship('User', foreign_keys=[dm_id])
    participants = db.relationship(
        'CampaignParticipant',
        backref='campaign',
        lazy='dynamic',
        cascade='all, delete-orphan',
    )
    sessions = db.relationship(
        'CampaignSession',
        backref='campaign',
        lazy='dynamic',
        cascade='all, delete-orphan',
        order_by='CampaignSession.chapter_number.asc()',
    )
    journal_entries = db.relationship(
        'CampaignJournalEntry',
        backref='campaign',
        lazy='dynamic',
        cascade='all, delete-orphan',
        order_by='CampaignJournalEntry.chapter_number.asc(), CampaignJournalEntry.created_at.asc()',
    )
    archetype_state = db.relationship(
        'CampaignArchetypeState',
        backref='campaign',
        uselist=False,
        cascade='all, delete-orphan',
    )


class CampaignParticipant(db.Model):
    __tablename__ = 'campaign_participants'

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    campaign_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey('campaigns.id', ondelete='CASCADE'),
        nullable=False,
        index=True,
    )
    user_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey('users.id', ondelete='CASCADE'),
        nullable=False,
        index=True,
    )
    role = db.Column(db.String(32), default='Player', nullable=False)  # 'GM', 'Campaign Master', 'Player'
    faction_or_character = db.Column(db.String(120), nullable=True)
    army_list_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey('army_lists.id', ondelete='SET NULL'),
        nullable=True,
    )
    joined_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    __table_args__ = (
        db.UniqueConstraint('campaign_id', 'user_id', name='uq_campaign_participant_user'),
    )

    user = db.relationship('User', backref=db.backref('campaign_participations', lazy='dynamic'))
    army_list = db.relationship('ArmyList')


class CampaignSession(db.Model):
    __tablename__ = 'campaign_sessions'

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    campaign_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey('campaigns.id', ondelete='CASCADE'),
        nullable=False,
        index=True,
    )
    chapter_number = db.Column(db.Integer, default=1, nullable=False)
    title = db.Column(db.String(150), nullable=False)
    summary = db.Column(db.Text, nullable=True)
    scheduled_at = db.Column(db.DateTime, nullable=True)
    status = db.Column(db.String(32), default='Scheduled', nullable=False)  # 'Scheduled' | 'Completed'
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)


class CampaignJournalEntry(db.Model):
    __tablename__ = 'campaign_journal_entries'

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    campaign_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey('campaigns.id', ondelete='CASCADE'),
        nullable=False,
        index=True,
    )
    author_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey('users.id', ondelete='SET NULL'),
        nullable=True,
        index=True,
    )
    entry_type = db.Column(db.String(32), default='mission_log', nullable=False)  # 'gm_chronicle' | 'mission_log'
    chapter_number = db.Column(db.Integer, default=1, nullable=False)
    title = db.Column(db.String(160), nullable=False)
    body = db.Column(db.Text, nullable=False)
    image_url = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    author = db.relationship('User', foreign_keys=[author_id])


class CampaignArchetypeState(db.Model):
    __tablename__ = 'campaign_archetype_states'

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    campaign_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey('campaigns.id', ondelete='CASCADE'),
        nullable=False,
        unique=True,
        index=True,
    )
    archetype = db.Column(db.String(40), nullable=False)
    state_data = db.Column(db.JSON, nullable=False, default=dict)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
