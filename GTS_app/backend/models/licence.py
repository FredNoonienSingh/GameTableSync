import os
import json
import uuid
from datetime import datetime
from enum import Enum
from sqlalchemy.dialects.postgresql import UUID
from extensions import db

_TIERS_CACHE = None
_TIERS_MTIME = None


class LicenseTier(str, Enum):
    OUTPOST = "tier_1"
    STRONGHOLD = "tier_2"
    CITADEL = "tier_3"
    FORTRESS_OF_TERRA = "tier_4"


class LicenseStatus(str, Enum):
    ACTIVE = "active"
    PENDING_VERIFICATION = "pending_verification"
    PAST_DUE = "past_due"
    CANCELED = "canceled"
    EXPIRED = "expired"


class LicenseType(str, Enum):
    NON_PROFIT = "non_profit"
    SINGLE_COMMERCIAL = "single_commercial"
    MULTI_STORE_HOST = "multi_store_host"


def load_club_tiers() -> dict:
    """Loads and caches tier definitions from tiers.json."""
    global _TIERS_CACHE, _TIERS_MTIME
    json_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "tiers.json")

    mtime = os.path.getmtime(json_path)
    if _TIERS_CACHE is None or _TIERS_MTIME != mtime:
        with open(json_path, "r", encoding="utf-8") as f:
            _TIERS_CACHE = json.load(f)
            _TIERS_MTIME = mtime
    return _TIERS_CACHE


def get_all_tiers() -> dict:
    return load_club_tiers()["tiers"]


def get_tier_limits(tier_key: str) -> dict:
    data = load_club_tiers()
    tiers = data["tiers"]
    default_key = data.get("default_tier", LicenseTier.OUTPOST.value)
    return tiers.get(tier_key) or tiers[default_key]


class ClubLicense(db.Model):
    __tablename__ = "club_licenses"

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    owner_id = db.Column(UUID(as_uuid=False), db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    tier = db.Column(db.String(32), default=LicenseTier.OUTPOST.value, nullable=False)
    status = db.Column(db.String(32), default=LicenseStatus.ACTIVE.value, nullable=False)
    license_type = db.Column(db.String(32), default=LicenseType.SINGLE_COMMERCIAL.value, nullable=False)

    included_stores = db.Column(db.Integer, default=1, nullable=False)
    extra_stores = db.Column(db.Integer, default=0, nullable=False)

    billing_cycle = db.Column(db.String(32), default="yearly", nullable=False)
    discount_percent = db.Column(db.Integer, default=0, nullable=False)
    price_eur = db.Column(db.Float, nullable=True)

    stripe_subscription_id = db.Column(db.String(128), unique=True, nullable=True)
    stripe_checkout_session_id = db.Column(db.String(128), nullable=True)
    cancel_at_period_end = db.Column(db.Boolean, default=False, nullable=False)
    is_mock = db.Column(db.Boolean, default=False, nullable=False)
    is_trial = db.Column(db.Boolean, default=False, nullable=False)
    trial_note = db.Column(db.String(200), nullable=True)

    issued_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    valid_until = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    owner = db.relationship("User", backref=db.backref("club_licenses", lazy="dynamic"))
    clubs = db.relationship("Club", back_populates="license", lazy="dynamic")

    @property
    def is_commercial(self) -> bool:
        return bool(get_tier_limits(self.tier).get("is_commercial", self.tier != LicenseTier.OUTPOST.value))

    @property
    def max_allowed_stores(self) -> int:
        tier_cfg = get_tier_limits(self.tier)
        base = tier_cfg.get("included_stores", self.included_stores or 1)
        if self.tier == LicenseTier.FORTRESS_OF_TERRA.value:
            return base + max(0, self.extra_stores or 0)
        return base

    @property
    def active_stores_count(self) -> int:
        return self.clubs.count()

    @property
    def remaining_store_slots(self) -> int:
        return max(0, self.max_allowed_stores - self.active_stores_count)

    @property
    def is_expired(self) -> bool:
        return bool(self.valid_until and self.valid_until < datetime.utcnow())

    @property
    def can_create_additional_store(self) -> bool:
        return (
            self.status == LicenseStatus.ACTIVE.value
            and not self.is_expired
            and self.remaining_store_slots > 0
        )

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "owner_id": self.owner_id,
            "tier": self.tier,
            "status": self.status,
            "license_type": self.license_type,
            "is_commercial": self.is_commercial,
            "is_trial": bool(self.is_trial),
            "trial_note": self.trial_note,
            "is_expired": self.is_expired,
            "cancel_at_period_end": bool(self.cancel_at_period_end),
            "auto_renew": bool(
                self.status == LicenseStatus.ACTIVE.value
                and not self.cancel_at_period_end
                and not self.is_trial
                and bool(self.stripe_subscription_id)
            ),
            "included_stores": self.included_stores,
            "extra_stores": self.extra_stores,
            "max_allowed_stores": self.max_allowed_stores,
            "active_stores_count": self.active_stores_count,
            "remaining_store_slots": self.remaining_store_slots,
            "billing_cycle": self.billing_cycle,
            "discount_percent": self.discount_percent,
            "price_eur": self.price_eur,
            "issued_at": self.issued_at.isoformat() if self.issued_at else None,
            "valid_until": self.valid_until.isoformat() if self.valid_until else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }