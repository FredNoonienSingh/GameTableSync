import uuid
from datetime import datetime, timedelta
from sqlalchemy.dialects.postgresql import UUID, JSONB
from extensions import db
from .enums import LeagueStatus


class League(db.Model):
    __tablename__ = "leagues"

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    club_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey("clubs.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    created_by_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )

    name = db.Column(db.String(120), nullable=False)
    system = db.Column(db.String(64), nullable=False, default="Warhammer 40k", index=True)
    description = db.Column(db.Text, nullable=True)
    status = db.Column(
        db.String(24),
        nullable=False,
        default=LeagueStatus.ACTIVE.value,
        index=True,
    )

    # Season configuration (default 3-month / 90-day season)
    season_months = db.Column(db.Integer, default=3, nullable=False)
    starts_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, index=True)
    ends_at = db.Column(
        db.DateTime,
        nullable=False,
        default=lambda: datetime.utcnow() + timedelta(days=90),
        index=True,
    )

    # Scoring parameters & automation
    min_games_for_full_weight = db.Column(db.Integer, default=5, nullable=False)
    auto_enroll_club_games = db.Column(db.Boolean, default=True, nullable=False)

    # Finalization & Winner
    winner_user_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    finalized_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    club = db.relationship(
        "Club",
        backref=db.backref("leagues", lazy="dynamic", cascade="all, delete-orphan"),
    )
    created_by = db.relationship("User", foreign_keys=[created_by_id])
    winner = db.relationship("User", foreign_keys=[winner_user_id])
    participants = db.relationship(
        "LeagueParticipant",
        back_populates="league",
        lazy="dynamic",
        cascade="all, delete-orphan",
    )
    league_games = db.relationship(
        "LeagueGame",
        back_populates="league",
        lazy="dynamic",
        cascade="all, delete-orphan",
    )


class LeagueParticipant(db.Model):
    __tablename__ = "league_participants"

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    league_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey("leagues.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    user_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    joined_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    games_played = db.Column(db.Integer, default=0, nullable=False)
    wins = db.Column(db.Integer, default=0, nullable=False)
    draws = db.Column(db.Integer, default=0, nullable=False)
    losses = db.Column(db.Integer, default=0, nullable=False)
    points_scored = db.Column(db.Integer, default=0, nullable=False)
    points_conceded = db.Column(db.Integer, default=0, nullable=False)
    league_score = db.Column(db.Float, default=0.0, nullable=False)
    final_rank = db.Column(db.Integer, nullable=True)

    __table_args__ = (
        db.UniqueConstraint("league_id", "user_id", name="uq_league_participant_user"),
    )

    league = db.relationship("League", back_populates="participants")
    user = db.relationship(
        "User",
        backref=db.backref("league_participations", lazy="dynamic", cascade="all, delete-orphan"),
    )


class LeagueGame(db.Model):
    __tablename__ = "league_games"

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    league_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey("leagues.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    game_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey("games.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    linked_reason = db.Column(db.String(32), default="club_match", nullable=False)
    linked_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    __table_args__ = (
        db.UniqueConstraint("league_id", "game_id", name="uq_league_game"),
    )

    league = db.relationship("League", back_populates="league_games")
    game = db.relationship(
        "Game",
        backref=db.backref("league_links", lazy="dynamic", cascade="all, delete-orphan"),
    )


class UserAchievement(db.Model):
    __tablename__ = "user_achievements"

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    code = db.Column(db.String(64), nullable=False, index=True)
    title = db.Column(db.String(160), nullable=False)
    description = db.Column(db.String(300), nullable=True)
    tier = db.Column(db.String(24), default="gold", nullable=False)
    icon = db.Column(db.String(32), default="crown", nullable=False)
    club_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey("clubs.id", ondelete="SET NULL"),
        nullable=True,
    )
    league_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey("leagues.id", ondelete="SET NULL"),
        nullable=True,
    )
    meta = db.Column(JSONB, default=dict, nullable=False)
    awarded_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    __table_args__ = (
        db.UniqueConstraint("user_id", "code", "league_id", name="uq_user_achievement_league"),
    )

    user = db.relationship(
        "User",
        backref=db.backref("achievements", lazy="dynamic", cascade="all, delete-orphan"),
    )
    club = db.relationship("Club", foreign_keys=[club_id])
    league = db.relationship("League", foreign_keys=[league_id])
