"""Persistent user & store-owner bug reports and feature requests with internal GitHub Issue sync."""

from datetime import datetime, timezone
import uuid

from sqlalchemy.dialects.postgresql import JSONB, UUID

from extensions import db
from .enums import BugReportCategory, BugReportSeverity, BugReportSource, BugReportType


class BugReport(db.Model):
    __tablename__ = "bug_reports"

    id = db.Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    club_id = db.Column(
        UUID(as_uuid=False),
        db.ForeignKey("clubs.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    report_type = db.Column(
        db.String(16),
        nullable=False,
        default=BugReportType.BUG.value,
    )
    source = db.Column(
        db.String(32),
        nullable=False,
        default=BugReportSource.USER_SETTINGS.value,
    )
    category = db.Column(
        db.String(32),
        nullable=False,
        default=BugReportCategory.OTHER.value,
    )
    severity = db.Column(
        db.String(16),
        nullable=False,
        default=BugReportSeverity.MEDIUM.value,
    )

    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text, nullable=False)
    steps_to_reproduce = db.Column(db.Text, nullable=True)
    page_url = db.Column(db.String(512), nullable=True)
    client_meta = db.Column(JSONB, nullable=False, default=dict)

    github_issue_number = db.Column(db.Integer, nullable=True)
    github_issue_url = db.Column(db.String(512), nullable=True)
    github_sync_status = db.Column(db.String(32), nullable=False, default="pending")

    created_at = db.Column(
        db.DateTime,
        nullable=False,
        default=lambda: datetime.now(timezone.utc).replace(tzinfo=None),
        index=True,
    )

    def to_dict(self):
        """User-safe serialization (never exposes internal GitHub repository URLs)."""
        return {
            "id": str(self.id),
            "user_id": str(self.user_id) if self.user_id else None,
            "club_id": str(self.club_id) if self.club_id else None,
            "report_type": self.report_type or BugReportType.BUG.value,
            "source": self.source,
            "category": self.category,
            "severity": self.severity,
            "title": self.title,
            "description": self.description,
            "steps_to_reproduce": self.steps_to_reproduce,
            "page_url": self.page_url,
            "ticket_number": self.github_issue_number,
            "status": "submitted",
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
