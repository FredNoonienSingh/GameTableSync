"""Blog publication schedule API (public read, SudoAdmin management & bot due-processor)."""

from __future__ import annotations

import hmac
import os
from datetime import datetime, timezone
from functools import wraps
from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from extensions import db
from models import BlogPostSchedule
from .utils import is_app_admin
from services.blog_publisher import (
    announce_blog_post,
    apply_auto_cadence,
    get_catalog_by_key,
    process_due_blog_announcements,
    seed_default_blog_schedule,
    serialize_blog_schedule_row,
)

blog_bp = Blueprint("blog", __name__)


def _require_bot_service_token(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        expected = (os.environ.get("DISCORD_BOT_SERVICE_TOKEN") or "").strip()
        if not expected:
            return jsonify({"msg": "DISCORD_BOT_SERVICE_TOKEN is not configured."}), 503
        provided = (request.headers.get("X-Bot-Service-Token") or "").strip()
        if not hmac.compare_digest(provided, expected):
            return jsonify({"msg": "Unauthorized bot service token."}), 401
        return fn(*args, **kwargs)

    return wrapper


def _parse_iso_utc(raw: str | None) -> datetime | None:
    if not raw or not isinstance(raw, str):
        return None
    cleaned = raw.strip()
    if not cleaned:
        return None
    if cleaned.endswith("Z"):
        cleaned = cleaned[:-1] + "+00:00"
    try:
        dt = datetime.fromisoformat(cleaned)
    except ValueError:
        return None
    if dt.tzinfo is not None:
        dt = dt.astimezone(timezone.utc).replace(tzinfo=None)
    return dt


# ==========================================
# PUBLIC READ-ONLY SCHEDULE (LANDING PAGE)
# ==========================================


@blog_bp.route("/api/blog/schedule", methods=["GET"])
def get_public_blog_schedule():
    """Returns the live publication schedule for GTS_landingpage SSR & sitemap."""
    seed_default_blog_schedule()
    now = datetime.utcnow()
    rows = BlogPostSchedule.query.order_by(
        BlogPostSchedule.sort_order.asc(), BlogPostSchedule.publish_at.asc()
    ).all()
    return (
        jsonify(
            {
                "now": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
                "items": [
                    {
                        "post_key": r.post_key,
                        "sort_order": r.sort_order,
                        "publish_at": (
                            r.publish_at.strftime("%Y-%m-%dT%H:%M:%SZ") if r.publish_at else None
                        ),
                        "is_enabled": bool(r.is_enabled),
                        "is_live": r.is_live(now),
                    }
                    for r in rows
                ],
            }
        ),
        200,
    )


# ==========================================
# SUDO ADMIN BLOG SCHEDULE MANAGEMENT
# ==========================================


@blog_bp.route("/api/admin/blog-schedule", methods=["GET"])
@jwt_required()
def admin_list_blog_schedule():
    if not is_app_admin():
        return jsonify({"msg": "Sudo-Zugriff verweigert (Nur AppAdmin)."}), 403

    seed_default_blog_schedule()
    now = datetime.utcnow()
    catalog_map = get_catalog_by_key()
    rows = BlogPostSchedule.query.order_by(
        BlogPostSchedule.sort_order.asc(), BlogPostSchedule.publish_at.asc()
    ).all()

    items = [serialize_blog_schedule_row(r, catalog_map.get(r.post_key), now=now) for r in rows]
    live_count = sum(1 for i in items if i["is_live"])
    scheduled_count = sum(1 for i in items if i["is_enabled"] and not i["is_live"])
    announced_count = sum(1 for i in items if i["announced_at"])

    return (
        jsonify(
            {
                "now": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
                "summary": {
                    "total": len(items),
                    "live": live_count,
                    "scheduled": scheduled_count,
                    "announced": announced_count,
                },
                "items": items,
            }
        ),
        200,
    )


def _build_announce_feedback(res: dict | None, *, default_ok_msg: str) -> tuple[str, bool]:
    """Returns (message, is_warning) reflecting actual GTS Feed + Discord broadcast outcome."""
    if not isinstance(res, dict):
        return default_ok_msg, False
    delivered = int(res.get("delivered_guilds") or 0)
    total = int(res.get("total_guilds") or 0)
    if res.get("discord_ok") is False or res.get("discord_error"):
        err = res.get("discord_error") or "Discord-Bot nicht erreichbar"
        return (
            f"Im App-Feed veröffentlicht, aber Discord-Broadcast fehlgeschlagen ({delivered}/{total} Server): {err}",
            True,
        )
    if res.get("already_announced"):
        return f"Bereits angekündigt ({delivered} Discord-Server).", False
    if total > 0:
        return f"{default_ok_msg} ({delivered}/{total} Discord-Server)", False
    return default_ok_msg, False


@blog_bp.route("/api/admin/blog-schedule/<string:post_key>", methods=["PATCH"])
@jwt_required()
def admin_update_blog_schedule(post_key: str):
    if not is_app_admin():
        return jsonify({"msg": "Sudo-Zugriff verweigert (Nur AppAdmin)."}), 403

    seed_default_blog_schedule()
    row = db.session.get(BlogPostSchedule, post_key)
    if not row:
        return jsonify({"msg": f"Blog-Eintrag '{post_key}' nicht gefunden."}), 404

    data = request.get_json(silent=True) or {}

    if "publish_at" in data:
        parsed = _parse_iso_utc(data.get("publish_at"))
        if parsed is None:
            return jsonify({"msg": "Ungültiges Datumsformat für publish_at (ISO-8601 erwartet)."}), 400
        row.publish_at = parsed

    if "is_enabled" in data:
        row.is_enabled = bool(data.get("is_enabled"))

    if "sort_order" in data:
        try:
            row.sort_order = int(data.get("sort_order"))
        except (TypeError, ValueError):
            return jsonify({"msg": "sort_order muss eine Ganzzahl sein."}), 400

    db.session.commit()

    # If the updated entry is now live and enabled and not yet announced, announce automatically
    announce_res = None
    if row.is_live() and row.announced_at is None:
        announce_res = announce_blog_post(row, force=False, author_id=get_jwt_identity())

    msg, warning = _build_announce_feedback(
        announce_res, default_ok_msg="Blog-Zeitplan aktualisiert."
    )
    catalog_map = get_catalog_by_key()
    return (
        jsonify(
            {
                "msg": msg,
                "warning": warning,
                "item": serialize_blog_schedule_row(row, catalog_map.get(row.post_key)),
                "announcement_result": announce_res,
            }
        ),
        200,
    )


@blog_bp.route("/api/admin/blog-schedule/<string:post_key>/publish-now", methods=["POST"])
@jwt_required()
def admin_publish_blog_now(post_key: str):
    if not is_app_admin():
        return jsonify({"msg": "Sudo-Zugriff verweigert (Nur AppAdmin)."}), 403

    seed_default_blog_schedule()
    row = db.session.get(BlogPostSchedule, post_key)
    if not row:
        return jsonify({"msg": f"Blog-Eintrag '{post_key}' nicht gefunden."}), 404

    row.is_enabled = True
    row.publish_at = datetime.utcnow()
    db.session.commit()

    res = announce_blog_post(row, force=False, author_id=get_jwt_identity())
    msg, warning = _build_announce_feedback(
        res, default_ok_msg="Artikel sofort veröffentlicht und angekündigt."
    )
    catalog_map = get_catalog_by_key()
    return (
        jsonify(
            {
                "msg": msg,
                "warning": warning,
                "item": serialize_blog_schedule_row(row, catalog_map.get(row.post_key)),
                "announcement_result": res,
            }
        ),
        200,
    )


@blog_bp.route("/api/admin/blog-schedule/<string:post_key>/announce", methods=["POST"])
@jwt_required()
def admin_announce_blog_post(post_key: str):
    if not is_app_admin():
        return jsonify({"msg": "Sudo-Zugriff verweigert (Nur AppAdmin)."}), 403

    seed_default_blog_schedule()
    row = db.session.get(BlogPostSchedule, post_key)
    if not row:
        return jsonify({"msg": f"Blog-Eintrag '{post_key}' nicht gefunden."}), 404

    # Pushing an article manually ensures it is also live in the GTS App Feed immediately
    now = datetime.utcnow()
    changed = False
    if not row.is_enabled:
        row.is_enabled = True
        changed = True
    if not row.publish_at or row.publish_at > now:
        row.publish_at = now
        changed = True
    if changed:
        db.session.commit()

    res = announce_blog_post(row, force=True, author_id=get_jwt_identity())
    msg, warning = _build_announce_feedback(
        res,
        default_ok_msg="Ankündigung im Feed erstellt und an alle verbundenen Discord-Server gepusht.",
    )
    catalog_map = get_catalog_by_key()
    return (
        jsonify(
            {
                "msg": msg,
                "warning": warning,
                "item": serialize_blog_schedule_row(row, catalog_map.get(row.post_key)),
                "announcement_result": res,
            }
        ),
        200,
    )


@blog_bp.route("/api/admin/blog-schedule/auto-cadence", methods=["POST"])
@jwt_required()
def admin_apply_auto_cadence():
    if not is_app_admin():
        return jsonify({"msg": "Sudo-Zugriff verweigert (Nur AppAdmin)."}), 403

    data = request.get_json(silent=True) or {}
    try:
        live_count = int(data.get("live_count", 3))
        interval_days = int(data.get("interval_days", 7))
    except (TypeError, ValueError):
        return jsonify({"msg": "live_count und interval_days müssen Ganzzahlen sein."}), 400

    start_at = _parse_iso_utc(data.get("start_at")) if data.get("start_at") else None
    rows = apply_auto_cadence(
        live_count=live_count, interval_days=interval_days, start_at=start_at
    )
    due_res = process_due_blog_announcements()
    failed = [
        r for r in (due_res.get("results") or []) if isinstance(r, dict) and r.get("discord_ok") is False
    ]
    msg = f"Zeitplan gesetzt: {live_count} sofort live, danach 1 Artikel alle {interval_days} Tage."
    warning = False
    if failed:
        warning = True
        first_err = failed[0].get("discord_error") or "Discord-Broadcast fehlgeschlagen"
        msg = f"{msg} — Warnung: {len(failed)} Discord-Broadcast(s) fehlgeschlagen ({first_err})."
    catalog_map = get_catalog_by_key()
    return (
        jsonify(
            {
                "msg": msg,
                "warning": warning,
                "items": [
                    serialize_blog_schedule_row(r, catalog_map.get(r.post_key)) for r in rows
                ],
                "due_result": due_res,
            }
        ),
        200,
    )


@blog_bp.route("/api/admin/blog-schedule/process-due", methods=["POST"])
@jwt_required()
def admin_process_due_blogs():
    if not is_app_admin():
        return jsonify({"msg": "Sudo-Zugriff verweigert (Nur AppAdmin)."}), 403

    res = process_due_blog_announcements()
    results = res.get("results") or []
    failed = [r for r in results if isinstance(r, dict) and r.get("discord_ok") is False]
    delivered_total = sum(
        int(r.get("delivered_guilds") or 0)
        for r in results
        if isinstance(r, dict) and r.get("discord_ok") is not False
    )
    if failed:
        first_err = failed[0].get("discord_error") or "Discord-Broadcast fehlgeschlagen"
        msg = (
            f"Fällige Artikel im App-Feed aktiv, aber {len(failed)}/{len(results)} Discord-Broadcast(s) "
            f"fehlgeschlagen: {first_err}"
        )
        return jsonify({"msg": msg, "warning": True, **res}), 200
    msg = (
        f"Fällige Blog-Ankündigungen verarbeitet ({len(results)} Artikel, {delivered_total} Discord-Zustellungen)."
        if results
        else "Keine unangekündigten fälligen Blog-Artikel vorhanden."
    )
    return jsonify({"msg": msg, "warning": False, **res}), 200


# ==========================================
# DISCORD BOT BACKGROUND POLLER ENDPOINT
# ==========================================


@blog_bp.route("/api/bot/blog/process-due", methods=["POST"])
@_require_bot_service_token
def bot_process_due_blogs():
    res = process_due_blog_announcements()
    return jsonify(res), 200
