"""In-app Bug Report & Feature Request endpoints for Users and Store Owners."""

import uuid

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from extensions import db, limiter
from models import (
    BugReport,
    BugReportCategory,
    BugReportSeverity,
    BugReportSource,
    BugReportType,
    Club,
    ClubEmployee,
    User,
)
from services.github_issues import create_github_issue

bug_reports_bp = Blueprint("bug_reports", __name__)

VALID_CATEGORIES = {c.value for c in BugReportCategory}
VALID_SEVERITIES = {s.value for s in BugReportSeverity}
VALID_SOURCES = {src.value for src in BugReportSource}
VALID_TYPES = {rt.value for rt in BugReportType}


def _parse_uuid(raw):
    if not raw:
        return None
    try:
        return str(uuid.UUID(str(raw)))
    except (ValueError, TypeError):
        return None


def _resolve_reporter_role(user: User, club: Club | None) -> str:
    if user.is_app_admin:
        return "AppAdmin"
    if user.is_salesman:
        return "Salesman"
    if club:
        if club.owner_id == user.id:
            return "Store Owner"
        emp = ClubEmployee.query.filter_by(club_id=club.id, user_id=user.id).first()
        if emp:
            return emp.role_title or "Store Staff"
    return "Player"


@bug_reports_bp.route("/api/bug-reports", methods=["POST"])
@jwt_required()
@limiter.limit("5 per hour;20 per day")
def submit_bug_report():
    user_id = _parse_uuid(get_jwt_identity())
    user = db.session.get(User, user_id) if user_id else None
    if not user:
        return jsonify({"msg": "Benutzer nicht gefunden."}), 404

    data = request.get_json(silent=True) or {}
    title = str(data.get("title") or "").strip()
    description = str(data.get("description") or "").strip()
    steps = str(data.get("steps_to_reproduce") or "").strip() or None
    page_url = str(data.get("page_url") or "").strip()[:512] or None

    if len(title) < 5 or len(title) > 180:
        return jsonify({"msg": "Titel muss zwischen 5 und 180 Zeichen lang sein."}), 400
    if len(description) < 10 or len(description) > 4000:
        return jsonify({"msg": "Beschreibung muss zwischen 10 und 4000 Zeichen lang sein."}), 400
    if steps and len(steps) > 3000:
        steps = steps[:3000]

    report_type = str(data.get("report_type") or BugReportType.BUG.value).strip().lower()
    if report_type not in VALID_TYPES:
        report_type = BugReportType.BUG.value

    category = str(data.get("category") or BugReportCategory.OTHER.value).strip().lower()
    if category not in VALID_CATEGORIES:
        category = BugReportCategory.OTHER.value

    severity = str(data.get("severity") or BugReportSeverity.MEDIUM.value).strip().lower()
    if severity not in VALID_SEVERITIES:
        severity = BugReportSeverity.MEDIUM.value

    source = str(data.get("source") or BugReportSource.USER_SETTINGS.value).strip().lower()
    if source not in VALID_SOURCES:
        source = BugReportSource.USER_SETTINGS.value

    club = None
    club_uuid = _parse_uuid(data.get("club_id"))
    if club_uuid:
        candidate = db.session.get(Club, club_uuid)
        if candidate:
            is_staff = (
                user.is_app_admin
                or candidate.owner_id == user.id
                or ClubEmployee.query.filter_by(club_id=candidate.id, user_id=user.id).first()
                is not None
            )
            if is_staff:
                club = candidate

    raw_meta = data.get("client_meta")
    safe_meta = {}
    if isinstance(raw_meta, dict):
        for key in ("locale", "viewport", "platform", "user_agent"):
            val = raw_meta.get(key)
            if val is not None:
                safe_meta[key] = str(val).strip()[:240]

    report = BugReport(
        user_id=user.id,
        club_id=club.id if club else None,
        report_type=report_type,
        source=source,
        category=category,
        severity=severity,
        title=title,
        description=description,
        steps_to_reproduce=steps,
        page_url=page_url,
        client_meta=safe_meta,
        github_sync_status="pending",
    )
    db.session.add(report)
    db.session.flush()

    issue_number, issue_url, sync_status = create_github_issue(
        report_id=str(report.id),
        report_type=report.report_type,
        title=report.title,
        description=report.description,
        steps_to_reproduce=report.steps_to_reproduce,
        source=report.source,
        category=report.category,
        severity=report.severity,
        reporter_username=user.display_name or "Unknown",
        reporter_id=str(user.id),
        reporter_role=_resolve_reporter_role(user, club),
        club_name=club.name if club else None,
        club_slug=club.slug if club else None,
        page_url=report.page_url,
        client_meta=safe_meta,
    )

    report.github_issue_number = issue_number
    report.github_issue_url = issue_url
    report.github_sync_status = sync_status
    db.session.commit()

    return jsonify({"report": report.to_dict()}), 201


@bug_reports_bp.route("/api/bug-reports/mine", methods=["GET"])
@jwt_required()
def list_my_bug_reports():
    user_id = _parse_uuid(get_jwt_identity())
    if not user_id:
        return jsonify({"msg": "Nicht autorisiert."}), 401

    club_uuid = _parse_uuid(request.args.get("club_id"))
    query = BugReport.query.filter_by(user_id=user_id)
    if club_uuid:
        query = query.filter_by(club_id=club_uuid)

    reports = query.order_by(BugReport.created_at.desc()).limit(10).all()
    return jsonify({"reports": [r.to_dict() for r in reports]}), 200
