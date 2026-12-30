import uuid
from datetime import datetime, time as dt_time, timedelta
from enum import Enum
from sqlalchemy.dialects.postgresql import UUID, JSONB
from extensions import db

from .licence import (
    ClubLicense,
    LicenseTier,
    LicenseStatus,
    load_club_tiers,
    get_all_tiers,
    get_tier_limits,
)


class ClubCategory(str, Enum):
    WARGAMING = "wargaming"
    TCG = "tcg"
    RPG = "rpg"


class ReservationStatus(str, Enum):
    PENDING = "Pending"
    APPROVED = "Approved"
    REJECTED = "Rejected"


class MembershipStatus(str, Enum):
    PENDING = "Pending"
    APPROVED = "Approved"


class ClubPicture(db.Model):
    __tablename__ = "club_pictures"

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    club_id = db.Column(UUID(as_uuid=False), db.ForeignKey("clubs.id", ondelete="CASCADE"), nullable=False, index=True)
    uploaded_by_id = db.Column(UUID(as_uuid=False), db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    gallery_name = db.Column(db.String(128), default="IMPRESSIONEN // GALERIE", nullable=False)
    title = db.Column(db.String(128), nullable=True)
    s3_key = db.Column(db.String(256), nullable=False)
    url = db.Column(db.String(512), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    club = db.relationship("Club", back_populates="pictures")


class Club(db.Model):
    __tablename__ = "clubs"

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    owner_id = db.Column(UUID(as_uuid=False), db.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    license_id = db.Column(UUID(as_uuid=False), db.ForeignKey("club_licenses.id", ondelete="SET NULL"), nullable=True, index=True)

    name = db.Column(db.String(120), unique=True, nullable=False)
    slug = db.Column(db.String(120), unique=True, nullable=False, index=True)
    description = db.Column(db.Text, nullable=True)
    logo_url = db.Column(db.String(512), nullable=True)
    is_private = db.Column(db.Boolean, default=False, nullable=False)
    is_virtual = db.Column(db.Boolean, default=False, nullable=False)
    opening_hours_on_request = db.Column(db.Boolean, default=False, nullable=False)
    allow_virtual_games = db.Column(db.Boolean, default=False, nullable=False)

    # Physical Address
    address_street = db.Column(db.String(256), nullable=True)
    address_city = db.Column(db.String(128), nullable=True)
    address_postal_code = db.Column(db.String(32), nullable=True)
    address_country = db.Column(db.String(64), default="DE", nullable=True)
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)
    geocoded_at = db.Column(db.DateTime, nullable=True)

    # Supported systems & ClubCategory values ('wargaming', 'tcg', 'rpg')
    game_systems = db.Column(JSONB, default=list, nullable=False)
    categories = db.Column(JSONB, default=list, nullable=False)

    # Contact & Store Links
    contact_email = db.Column(db.String(120), nullable=True)
    contact_phone = db.Column(db.String(64), nullable=True)
    website_url = db.Column(db.String(256), nullable=True)
    online_store_url = db.Column(db.String(256), nullable=True)
    social_links = db.Column(JSONB, default=dict, nullable=False)

    # Discord Server & Bot Configuration
    discord_guild_id = db.Column(db.String(64), nullable=True)
    discord_invite_url = db.Column(db.String(256), nullable=True)
    discord_config = db.Column(JSONB, default=dict, nullable=False)

    # Custom Club Page Theming
    theme_config = db.Column(
        JSONB,
        default=lambda: {
            "primary_color": "#d97706",
            "accent_color": "#f59e0b",
            "background_style": "dark",
            "logo_s3_key": None,
            "banner_s3_key": None,
        },
        nullable=False,
    )

    # Weekly Opening Hours (0=Mon .. 6=Sun)
    opening_hours = db.Column(
        JSONB,
        default=lambda: {
            "0": {"is_open": True, "open": "14:00", "close": "22:00"},
            "1": {"is_open": True, "open": "14:00", "close": "22:00"},
            "2": {"is_open": True, "open": "14:00", "close": "22:00"},
            "3": {"is_open": True, "open": "14:00", "close": "22:00"},
            "4": {"is_open": True, "open": "14:00", "close": "23:00"},
            "5": {"is_open": True, "open": "10:00", "close": "22:00"},
            "6": {"is_open": False, "open": "12:00", "close": "18:00"},
        },
        nullable=True,
    )

    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    owner = db.relationship("User", backref=db.backref("owned_clubs", lazy="dynamic"))
    license = db.relationship("ClubLicense", back_populates="clubs")
    tables = db.relationship("ClubTable", back_populates="club", lazy="dynamic", cascade="all, delete-orphan")
    employees = db.relationship("ClubEmployee", back_populates="club", lazy="dynamic", cascade="all, delete-orphan")
    employee_shifts = db.relationship("ClubEmployeeShift", back_populates="club", lazy="dynamic", cascade="all, delete-orphan")
    time_off_requests = db.relationship("ClubEmployeeTimeOffRequest", back_populates="club", lazy="dynamic", cascade="all, delete-orphan")
    bans = db.relationship("ClubBan", back_populates="club", lazy="dynamic", cascade="all, delete-orphan")
    pictures = db.relationship("ClubPicture", back_populates="club", lazy="dynamic", cascade="all, delete-orphan")
    table_reservations = db.relationship("ClubTableReservation", back_populates="club", lazy="dynamic", cascade="all, delete-orphan")
    members = db.relationship("ClubMember", back_populates="club", lazy="dynamic", cascade="all, delete-orphan")

    @property
    def tier(self) -> str:
        if self.license and self.license.status == LicenseStatus.ACTIVE.value:
            return self.license.tier
        return load_club_tiers().get("default_tier", LicenseTier.OUTPOST.value)

    @property
    def tier_limits(self) -> dict:
        return get_tier_limits(self.tier)

    @property
    def accepts_virtual_games(self) -> bool:
        return bool(self.is_virtual or self.allow_virtual_games)


class ClubBan(db.Model):
    __tablename__ = "club_bans"

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    club_id = db.Column(UUID(as_uuid=False), db.ForeignKey("clubs.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = db.Column(UUID(as_uuid=False), db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    banned_by_id = db.Column(UUID(as_uuid=False), db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    reason = db.Column(db.String(256), nullable=True)
    expires_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    __table_args__ = (
        db.UniqueConstraint("club_id", "user_id", name="uq_club_ban_user"),
    )

    club = db.relationship("Club", back_populates="bans")
    user = db.relationship(
        "User",
        foreign_keys=[user_id],
        backref=db.backref("store_bans", lazy="dynamic", cascade="all, delete-orphan"),
    )
    banned_by = db.relationship("User", foreign_keys=[banned_by_id])

    @property
    def is_currently_active(self) -> bool:
        return not (self.expires_at and datetime.utcnow() > self.expires_at)


class ClubEmployee(db.Model):
    __tablename__ = "club_employees"

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    club_id = db.Column(UUID(as_uuid=False), db.ForeignKey("clubs.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = db.Column(UUID(as_uuid=False), db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    role_title = db.Column(db.String(64), default="Staff", nullable=False)
    weekly_hours = db.Column(db.Float, default=20.0, nullable=False)
    is_keymaster = db.Column(db.Boolean, default=False, nullable=False)
    can_manage_tournaments = db.Column(db.Boolean, default=False, nullable=False)
    can_manage_events = db.Column(db.Boolean, default=False, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    __table_args__ = (
        db.UniqueConstraint("club_id", "user_id", name="uq_club_employee_user"),
    )

    club = db.relationship("Club", back_populates="employees")
    user = db.relationship("User", backref=db.backref("club_employments", lazy="dynamic"))
    shifts = db.relationship("ClubEmployeeShift", back_populates="employee", lazy="dynamic", cascade="all, delete-orphan")
    time_off_requests = db.relationship("ClubEmployeeTimeOffRequest", back_populates="employee", lazy="dynamic", cascade="all, delete-orphan")


class ClubEmployeeShift(db.Model):
    __tablename__ = "club_employee_shifts"

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    club_id = db.Column(UUID(as_uuid=False), db.ForeignKey("clubs.id", ondelete="CASCADE"), nullable=False, index=True)
    employee_id = db.Column(UUID(as_uuid=False), db.ForeignKey("club_employees.id", ondelete="CASCADE"), nullable=False, index=True)

    start_time = db.Column(db.DateTime, nullable=False, index=True)
    end_time = db.Column(db.DateTime, nullable=False, index=True)
    note = db.Column(db.String(256), nullable=True)

    club = db.relationship("Club", back_populates="employee_shifts")
    employee = db.relationship("ClubEmployee", back_populates="shifts")


class ClubEmployeeTimeOffRequest(db.Model):
    __tablename__ = "club_employee_time_off_requests"

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    club_id = db.Column(UUID(as_uuid=False), db.ForeignKey("clubs.id", ondelete="CASCADE"), nullable=False, index=True)
    employee_id = db.Column(UUID(as_uuid=False), db.ForeignKey("club_employees.id", ondelete="CASCADE"), nullable=False, index=True)

    start_date = db.Column(db.Date, nullable=False, index=True)
    end_date = db.Column(db.Date, nullable=False, index=True)
    request_type = db.Column(db.String(32), default="vacation", nullable=False)  # vacation | sick | personal | other
    reason = db.Column(db.String(500), nullable=True)
    status = db.Column(db.String(24), default="pending", nullable=False, index=True)  # pending | approved | rejected | cancelled

    reviewer_id = db.Column(UUID(as_uuid=False), db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    reviewer_note = db.Column(db.String(300), nullable=True)

    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    club = db.relationship("Club", back_populates="time_off_requests")
    employee = db.relationship("ClubEmployee", back_populates="time_off_requests")
    reviewer = db.relationship("User", foreign_keys=[reviewer_id])


class ClubTable(db.Model):
    __tablename__ = "club_tables"

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    club_id = db.Column(UUID(as_uuid=False), db.ForeignKey("clubs.id", ondelete="CASCADE"), nullable=False, index=True)
    name = db.Column(db.String(64), nullable=False)

    supports_wargaming = db.Column(db.Boolean, default=True, nullable=False)
    supports_tcg = db.Column(db.Boolean, default=False, nullable=False)
    supports_rpg = db.Column(db.Boolean, default=False, nullable=False)

    dimensions = db.Column(db.String(64), nullable=True)
    max_players = db.Column(db.Integer, default=4, nullable=False)
    is_active = db.Column(db.Boolean, default=True, nullable=False)

    club = db.relationship("Club", back_populates="tables")
    schedules = db.relationship("ClubTableSchedule", back_populates="table", lazy="dynamic", cascade="all, delete-orphan")

    def supports_category(self, category: ClubCategory | str) -> bool:
        cat_val = category.value if isinstance(category, ClubCategory) else category
        if cat_val == ClubCategory.WARGAMING.value:
            return self.supports_wargaming
        if cat_val == ClubCategory.TCG.value:
            return self.supports_tcg
        if cat_val == ClubCategory.RPG.value:
            return self.supports_rpg
        return False

    def is_open_during(self, start_time: datetime, end_time: datetime) -> bool:
        if not self.is_active:
            return False

        st = start_time.replace(tzinfo=None) if start_time.tzinfo is not None else start_time
        et = end_time.replace(tzinfo=None) if end_time.tzinfo is not None else end_time

        target_date = st.date()
        weekday_str = str(st.weekday())

        on_request = bool(self.club and getattr(self.club, "opening_hours_on_request", False))
        store_hours = None if on_request else (self.club.opening_hours if self.club else None)
        if isinstance(store_hours, dict) and store_hours:
            day_cfg = store_hours.get(weekday_str)
            if not isinstance(day_cfg, dict) or not day_cfg.get("is_open", True):
                return False
            open_str = day_cfg.get("open")
            close_str = day_cfg.get("close")
            if open_str and close_str:
                try:
                    s_open = datetime.combine(target_date, dt_time.fromisoformat(open_str))
                    s_close = datetime.combine(target_date, dt_time.fromisoformat(close_str))
                except ValueError:
                    return False
                if s_close <= s_open:
                    s_close = s_close + timedelta(days=1)
                if st < s_open or et > s_close:
                    return False

        date_overrides = self.schedules.filter_by(specific_date=target_date, is_blocked=True).all()
        for s in date_overrides:
            if not s.open_time or not s.close_time:
                return False
            block_start = datetime.combine(target_date, s.open_time)
            block_end = datetime.combine(target_date, s.close_time)
            if st < block_end and et > block_start:
                return False

        return True


class ClubTableSchedule(db.Model):
    __tablename__ = "club_table_schedules"

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    table_id = db.Column(UUID(as_uuid=False), db.ForeignKey("club_tables.id", ondelete="CASCADE"), nullable=False, index=True)

    day_of_week = db.Column(db.Integer, nullable=True)
    specific_date = db.Column(db.Date, nullable=True)

    open_time = db.Column(db.Time, nullable=True)
    close_time = db.Column(db.Time, nullable=True)

    is_blocked = db.Column(db.Boolean, default=False, nullable=False)
    note = db.Column(db.String(128), nullable=True)

    table = db.relationship("ClubTable", back_populates="schedules")


class ClubTableReservation(db.Model):
    __tablename__ = "club_table_reservations"

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    club_id = db.Column(UUID(as_uuid=False), db.ForeignKey("clubs.id", ondelete="CASCADE"), nullable=False, index=True)
    table_id = db.Column(UUID(as_uuid=False), db.ForeignKey("club_tables.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = db.Column(UUID(as_uuid=False), db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    game_id = db.Column(UUID(as_uuid=False), db.ForeignKey("games.id", ondelete="SET NULL"), nullable=True)

    system = db.Column(db.String(64), nullable=True)
    start_time = db.Column(db.DateTime, nullable=False, index=True)
    end_time = db.Column(db.DateTime, nullable=False, index=True)
    status = db.Column(db.String(32), default=ReservationStatus.PENDING.value, nullable=False)
    note = db.Column(db.String(256), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    club = db.relationship("Club", back_populates="table_reservations")
    table = db.relationship("ClubTable", backref=db.backref("reservations", lazy="dynamic", cascade="all, delete-orphan"))
    user = db.relationship("User", backref=db.backref("table_reservations", lazy="dynamic"))


class ClubMember(db.Model):
    __tablename__ = "club_members"

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    club_id = db.Column(UUID(as_uuid=False), db.ForeignKey("clubs.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = db.Column(UUID(as_uuid=False), db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    status = db.Column(db.String(32), default=MembershipStatus.PENDING.value, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    __table_args__ = (
        db.UniqueConstraint("club_id", "user_id", name="uq_club_member_user"),
    )

    club = db.relationship("Club", back_populates="members")
    user = db.relationship("User", backref=db.backref("club_memberships", lazy="dynamic", cascade="all, delete-orphan"))