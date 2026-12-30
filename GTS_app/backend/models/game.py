import uuid
from datetime import datetime
from sqlalchemy.dialects.postgresql import UUID
from extensions import db


class GameSystemConfig(db.Model):
    __tablename__ = 'game_system_configs'

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = db.Column(db.String(80), unique=True, nullable=False, index=True)
    category = db.Column(db.String(32), nullable=False, default="wargaming", index=True)  # 'wargaming', 'tcg', 'rpg'
    uses_points = db.Column(db.Boolean, default=True, nullable=False)
    default_points = db.Column(db.Integer, nullable=True)
    uses_army_lists = db.Column(db.Boolean, default=True, nullable=False)
    is_active = db.Column(db.Boolean, default=True, nullable=False)
    sort_order = db.Column(db.Integer, default=0, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    restrictions = db.relationship(
        'SystemRestrictionDef',
        back_populates='system_config',
        cascade='all, delete-orphan',
        order_by='SystemRestrictionDef.sort_order.asc()',
        lazy='selectin',
    )


class SystemRestrictionDef(db.Model):
    __tablename__ = 'system_restriction_defs'

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    system_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey('game_system_configs.id', ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    key = db.Column(db.String(64), nullable=False)
    label_en = db.Column(db.String(120), nullable=False)
    label_de = db.Column(db.String(120), nullable=False)
    field_type = db.Column(db.String(32), nullable=False, default="boolean")  # 'boolean', 'select', 'number', 'text'
    default_value = db.Column(db.String(120), nullable=True)
    is_required = db.Column(db.Boolean, default=False, nullable=False)
    sort_order = db.Column(db.Integer, default=0, nullable=False)

    __table_args__ = (
        db.UniqueConstraint('system_id', 'key', name='uq_system_restriction_key'),
    )

    system_config = db.relationship('GameSystemConfig', back_populates='restrictions')
    options = db.relationship(
        'SystemRestrictionOption',
        back_populates='restriction_def',
        cascade='all, delete-orphan',
        order_by='SystemRestrictionOption.sort_order.asc()',
        lazy='selectin',
    )

    def get_label(self, locale: str = "en") -> str:
        return self.label_de if locale == "de" else self.label_en


class SystemRestrictionOption(db.Model):
    __tablename__ = 'system_restriction_options'

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    restriction_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey('system_restriction_defs.id', ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    value = db.Column(db.String(80), nullable=False)
    label_en = db.Column(db.String(120), nullable=False)
    label_de = db.Column(db.String(120), nullable=False)
    sort_order = db.Column(db.Integer, default=0, nullable=False)

    restriction_def = db.relationship('SystemRestrictionDef', back_populates='options')

    def get_label(self, locale: str = "en") -> str:
        return self.label_de if locale == "de" else self.label_en


class GameRestrictionValue(db.Model):
    __tablename__ = 'game_restriction_values'

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    game_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey('games.id', ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    restriction_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey('system_restriction_defs.id', ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    value = db.Column(db.String(120), nullable=False)

    __table_args__ = (
        db.UniqueConstraint('game_id', 'restriction_id', name='uq_game_restriction_val'),
    )

    game_ref = db.relationship('Game', back_populates='restriction_values')
    restriction_def = db.relationship('SystemRestrictionDef')


class Game(db.Model):
    __tablename__ = 'games'

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    system = db.Column(db.String(64), nullable=False, index=True)
    is_structured = db.Column(db.Boolean, default=True, nullable=False)
    format_type = db.Column(db.String(10), nullable=False, default="1v1")
    points = db.Column(db.Integer, nullable=True)
    description = db.Column(db.Text, nullable=True)
    
    start_time = db.Column(db.DateTime, nullable=False, index=True)
    end_time = db.Column(db.DateTime, nullable=False, index=True)
    status = db.Column(db.String(20), default="Open")
    
    # Club & Table scheduling integration
    club_id = db.Column(UUID(as_uuid=False), db.ForeignKey('clubs.id', ondelete="SET NULL"), nullable=True, index=True)
    table_id = db.Column(UUID(as_uuid=False), db.ForeignKey('club_tables.id', ondelete="SET NULL"), nullable=True, index=True)
    required_table_type = db.Column(db.String(32), default="wargaming", nullable=False)  # 'wargaming', 'tcg', 'rpg'

    is_virtual = db.Column(db.Boolean, default=False, nullable=False)
    is_approved = db.Column(db.Boolean, default=False, nullable=False)
    is_open_list = db.Column(db.Boolean, default=False)
    elo_processed = db.Column(db.Boolean, default=False, nullable=False)
    discord_channel_id = db.Column(db.String(100), nullable=True)
    discord_thread_id = db.Column(db.String(100), nullable=True, index=True)
    discord_message_id = db.Column(db.String(100), nullable=True)

    created_by_id = db.Column(UUID(as_uuid=False), db.ForeignKey('users.id', ondelete="CASCADE"), nullable=False)
    
    club = db.relationship('Club', backref='games')
    table = db.relationship('ClubTable', backref='games')
    participations = db.relationship(
        'GamePlayer', 
        back_populates='game_ref',
        cascade='all, delete-orphan',
        lazy='dynamic'
    )
    restriction_values = db.relationship(
        'GameRestrictionValue',
        back_populates='game_ref',
        cascade='all, delete-orphan',
        lazy='selectin',
    )


class GamePlayer(db.Model):
    __tablename__ = 'game_players'

    user_id = db.Column(UUID(as_uuid=False), db.ForeignKey('users.id', ondelete="CASCADE"), primary_key=True)
    game_id = db.Column(UUID(as_uuid=False), db.ForeignKey('games.id', ondelete="CASCADE"), primary_key=True)
    
    faction_id = db.Column(UUID(as_uuid=False), db.ForeignKey('factions.id', ondelete="SET NULL"), nullable=True)
    custom_army = db.Column(db.String(128), nullable=True)
    team = db.Column(db.String(32), nullable=True)
    score = db.Column(db.Integer, nullable=True)
    
    joined_at = db.Column(db.DateTime, default=datetime.utcnow)

    user = db.relationship('User', backref=db.backref('game_participations', lazy='dynamic'))
    game_ref = db.relationship('Game', back_populates='participations')
    faction = db.relationship('Faction', backref='participations', lazy=True)

    army_list_id = db.Column(
        UUID(as_uuid=False), db.ForeignKey("army_lists.id", ondelete="SET NULL"), nullable=True
    )
    army_list = db.relationship("ArmyList")

    @property
    def game(self):
        return self.game_ref