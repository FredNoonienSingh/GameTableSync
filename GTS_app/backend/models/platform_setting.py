from datetime import datetime
from extensions import db


class PlatformSetting(db.Model):
    """Key-value store for global Sudo-Admin platform toggles & feature flags."""

    __tablename__ = "platform_settings"

    key = db.Column(db.String(64), primary_key=True)
    value = db.Column(db.JSON, nullable=False)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    @classmethod
    def get_bool(cls, key: str, default: bool = True) -> bool:
        try:
            row = cls.query.filter_by(key=key).first()
            if row is None:
                return default
            return bool(row.value)
        except Exception:
            return default

    @classmethod
    def set_value(cls, key: str, val) -> "PlatformSetting":
        row = cls.query.filter_by(key=key).first()
        if row is None:
            row = cls(key=key, value=val)
            db.session.add(row)
        else:
            row.value = val
            row.updated_at = datetime.utcnow()
        return row
