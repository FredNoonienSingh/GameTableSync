import secrets
from datetime import datetime
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import or_

from extensions import db
from models import (
    Announcement,
    BlogPostSchedule,
    Campaign,
    Club,
    ClubEmployee,
    ClubMember,
    Event,
    Game,
    GameStatus,
    Tournament,
    TournamentStatus,
)
from services.blog_publisher import (
    ensure_live_blog_feed_announcements,
    get_catalog_by_key,
    get_landing_url,
)
from storage import upload_stream_to_s3
from services.discord import (
    create_announcement_discord_post,
    delete_announcement_discord_post,
)
from .utils import (
    can_manage_club_events,
    get_banned_club_ids,
    get_optional_jwt_user_id,
    is_app_admin,
    is_approved_club_member_or_staff,
    is_club_only_venue,
)

announcements_bp = Blueprint("announcements", __name__)

ALLOWED_IMAGE_MIMES = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
    "image/gif": "gif",
}
MAX_IMAGE_BYTES = 5 * 1024 * 1024


def _serialize_club_brief(club: Club | None) -> dict | None:
    if not club:
        return None
    return {
        "id": club.id,
        "name": club.name,
        "slug": club.slug,
        "logo_url": club.logo_url,
    }


def _serialize_announcement(a: Announcement) -> dict:
    return {
        "id": a.id,
        "club_id": a.club_id,
        "is_global": a.club_id is None,
        "title": a.title,
        "body": a.body,
        "link_url": getattr(a, "link_url", None),
        "image_url": a.image_url,
        "is_pinned": bool(a.is_pinned),
        "created_at": a.created_at.isoformat() if a.created_at else None,
        "author_name": a.author.display_name if a.author else None,
        "club": _serialize_club_brief(a.club),
    }


def _parse_announcement_payload(key_prefix: str) -> tuple[dict | None, tuple | None]:
    """Parses JSON or multipart/form-data announcement payload with optional S3 image upload."""
    if request.content_type and "multipart/form-data" in request.content_type.lower():
        title = (request.form.get("title") or "").strip()
        body = (request.form.get("body") or "").strip()
        is_pinned = str(request.form.get("is_pinned") or "").strip().lower() in ("1", "true", "yes", "on")
        image_url = (request.form.get("image_url") or "").strip() or None
        s3_key = None

        if "image" in request.files and request.files["image"].filename:
            file = request.files["image"]
            content_type = (file.mimetype or "").lower()
            if content_type not in ALLOWED_IMAGE_MIMES:
                return None, (jsonify({"msg": "Nur PNG, JPG, WEBP oder GIF erlaubt."}), 400)
            ext = ALLOWED_IMAGE_MIMES[content_type]
            s3_key = f"{key_prefix}/{secrets.token_hex(8)}.{ext}"
            uploaded_url, upload_err = upload_stream_to_s3(
                file.stream, s3_key, content_type=content_type, max_bytes=MAX_IMAGE_BYTES
            )
            if upload_err == "too_large":
                return None, (jsonify({"msg": "Bild darf maximal 5 MB groß sein."}), 400)
            if not uploaded_url:
                return None, (jsonify({"msg": "Bild-Upload zu S3 fehlgeschlagen."}), 500)
            image_url = uploaded_url
    else:
        data = request.get_json(silent=True) or {}
        title = (data.get("title") or "").strip()
        body = (data.get("body") or "").strip()
        is_pinned = bool(data.get("is_pinned", False))
        image_url = (data.get("image_url") or "").strip() or None
        s3_key = None

    if not title or not body:
        return None, (jsonify({"msg": "Titel und Text sind erforderlich."}), 400)
    if len(title) > 160:
        return None, (jsonify({"msg": "Titel darf maximal 160 Zeichen lang sein."}), 400)

    return {
        "title": title,
        "body": body,
        "is_pinned": is_pinned,
        "image_url": image_url,
        "s3_key": s3_key,
    }, None


def _get_connected_clubs(user_id: str) -> list[Club]:
    club_ids: set[str] = set()

    for c in Club.query.filter_by(owner_id=user_id).all():
        club_ids.add(str(c.id))

    for emp in ClubEmployee.query.filter_by(user_id=user_id).all():
        club_ids.add(str(emp.club_id))

    for mem in ClubMember.query.filter_by(user_id=user_id, status="Approved").all():
        club_ids.add(str(mem.club_id))

    if not club_ids:
        return []
    return Club.query.filter(Club.id.in_(list(club_ids))).order_by(Club.name.asc()).all()


# ==========================================
# DASHBOARD FEED (LOGGED-IN USER)
# ==========================================

@announcements_bp.route("/api/feed", methods=["GET"])
@jwt_required()
def get_dashboard_feed():
    """Returns a paginated/infinite-scroll feed of global + connected store announcements, events, tournaments, and games."""
    user_id = get_jwt_identity()
    kind_filter = (request.args.get("filter") or "all").strip().lower()
    club_filter = (request.args.get("club_id") or "").strip() or None
    try:
        limit = min(max(int(request.args.get("limit", "10")), 1), 50)
    except ValueError:
        limit = 10
    try:
        offset = max(int(request.args.get("offset", "0")), 0)
    except ValueError:
        offset = 0

    connected_clubs = _get_connected_clubs(user_id)
    club_ids = [c.id for c in connected_clubs]
    club_id_set = set(club_ids)
    banned_club_ids = get_banned_club_ids(user_id)
    now = datetime.utcnow()
    all_items: list[dict] = []

    # 1. Announcements (Global platform + connected stores/clubs)
    ensure_live_blog_feed_announcements()
    req_locale = (request.args.get("locale") or "de").strip().lower()
    if req_locale not in ("de", "en", "fr", "pl"):
        req_locale = "de"

    blog_by_ann_id = {
        str(b.announcement_id): b
        for b in BlogPostSchedule.query.filter(BlogPostSchedule.announcement_id.isnot(None)).all()
    }
    blog_catalog = get_catalog_by_key() if blog_by_ann_id else {}
    landing_url = get_landing_url() if blog_by_ann_id else ""

    if club_ids:
        ann_query = Announcement.query.filter(
            or_(Announcement.club_id.is_(None), Announcement.club_id.in_(club_ids))
        )
    else:
        ann_query = Announcement.query.filter(Announcement.club_id.is_(None))

    for a in ann_query.order_by(Announcement.is_pinned.desc(), Announcement.created_at.desc()).all():
        if club_filter and str(a.club_id or "") != club_filter:
            continue
        title = a.title
        summary = a.body
        href_path = getattr(a, "link_url", None) or (f"/s/{a.club.slug}" if a.club else None)
        blog_row = blog_by_ann_id.get(str(a.id))
        if blog_row:
            if not blog_row.is_live(now):
                continue
            entry = blog_catalog.get(blog_row.post_key) or {}
            loc_data = (entry.get("locales") or {}).get(req_locale) or {}
            if loc_data.get("title"):
                title = loc_data["title"]
            if loc_data.get("summary"):
                summary = loc_data["summary"]
            if loc_data.get("slug"):
                href_path = f"{landing_url}/{req_locale}/blog/{loc_data['slug']}"

        all_items.append({
            "id": f"announcement:{a.id}",
            "entity_id": a.id,
            "kind": "announcement",
            "is_global": a.club_id is None,
            "is_pinned": bool(a.is_pinned),
            "title": title,
            "summary": summary,
            "image_url": a.image_url,
            "timestamp": a.created_at.isoformat() if a.created_at else now.isoformat(),
            "event_time": None,
            "club": _serialize_club_brief(a.club),
            "author_name": a.author.display_name if a.author else None,
            "meta": {"blog_post_key": blog_row.post_key} if blog_row else {},
            "href_path": href_path,
        })

    # 2. Connected Store Events
    if club_ids:
        events = (
            Event.query.filter(Event.club_id.in_(club_ids), Event.start_time >= now)
            .order_by(Event.start_time.asc())
            .all()
        )
        for ev in events:
            if club_filter and str(ev.club_id) != club_filter:
                continue
            all_items.append({
                "id": f"event:{ev.id}",
                "entity_id": ev.id,
                "kind": "event",
                "is_global": False,
                "is_pinned": False,
                "title": ev.title,
                "summary": ev.description or "",
                "image_url": None,
                "timestamp": ev.start_time.isoformat() if ev.start_time else now.isoformat(),
                "event_time": ev.start_time.isoformat() if ev.start_time else None,
                "club": _serialize_club_brief(ev.club),
                "author_name": None,
                "meta": {
                    "attendees_count": ev.attendees.count(),
                },
                "href_path": f"/s/{ev.club.slug}" if ev.club else "/locations",
            })

    # 3. Open Tournaments (public stores + all non-completed from connected stores)
    tournaments = (
        Tournament.query.filter(Tournament.status != TournamentStatus.COMPLETED.value)
        .order_by(Tournament.start_date.asc())
        .all()
    )
    for trn in tournaments:
        if trn.club_id in banned_club_ids:
            continue
        if club_filter and str(trn.club_id) != club_filter:
            continue
        is_connected = trn.club_id in club_id_set
        is_public_open = (
            trn.status == TournamentStatus.REGISTRATION.value
            and trn.club is not None
            and not is_club_only_venue(trn.club)
        )
        if not is_connected and not is_public_open:
            continue
        all_items.append({
            "id": f"tournament:{trn.id}",
            "entity_id": trn.id,
            "kind": "tournament",
            "is_global": False,
            "is_pinned": False,
            "title": trn.name,
            "summary": f"{trn.system} • {trn.format_type}",
            "image_url": None,
            "timestamp": (
                trn.created_at.isoformat()
                if getattr(trn, "created_at", None)
                else (trn.start_date.isoformat() if trn.start_date else now.isoformat())
            ),
            "event_time": trn.start_date.isoformat() if trn.start_date else None,
            "club": _serialize_club_brief(trn.club),
            "author_name": None,
            "meta": {
                "system": trn.system,
                "format_type": trn.format_type,
                "status": trn.status,
                "participants_count": trn.participants.count(),
                "max_players": trn.max_players,
            },
            "href_path": f"/tournaments/{trn.id}",
        })

    # 4. Open GameFinder Entries (virtual + public stores + connected stores/clubs)
    games = (
        Game.query.filter(
            Game.status.in_(["Open", "Matched"]),
            Game.start_time >= now,
        )
        .order_by(Game.start_time.asc())
        .all()
    )
    for gm in games:
        if gm.club_id and gm.club_id in banned_club_ids:
            continue
        if club_filter and str(gm.club_id or "") != club_filter:
            continue
        is_connected = bool(gm.club_id and gm.club_id in club_id_set)
        is_public_open = gm.status == GameStatus.OPEN.value and (
            bool(gm.is_virtual)
            or (gm.club is not None and not is_club_only_venue(gm.club))
        )
        if not is_connected and not is_public_open:
            continue
        all_items.append({
            "id": f"game:{gm.id}",
            "entity_id": gm.id,
            "kind": "game",
            "is_global": False,
            "is_pinned": False,
            "title": f"{gm.system} — {gm.format_type}",
            "summary": gm.description or "",
            "image_url": None,
            "timestamp": gm.start_time.isoformat() if gm.start_time else now.isoformat(),
            "event_time": gm.start_time.isoformat() if gm.start_time else None,
            "club": _serialize_club_brief(gm.club),
            "author_name": gm.creator.display_name if getattr(gm, "creator", None) else None,
            "meta": {
                "system": gm.system,
                "points": gm.points,
                "format_type": gm.format_type,
                "status": gm.status,
                "is_virtual": bool(gm.is_virtual),
            },
            "href_path": "/games",
        })

    # 5. Narrative Campaigns (virtual + public stores + connected stores/clubs)
    campaigns = (
        Campaign.query.filter(
            Campaign.status.in_(["Registration", "In Progress"]),
        )
        .order_by(Campaign.start_date.asc())
        .all()
    )
    for cmpn in campaigns:
        if cmpn.club_id and cmpn.club_id in banned_club_ids:
            continue
        if club_filter and str(cmpn.club_id or "") != club_filter:
            continue
        is_connected = bool(cmpn.club_id and cmpn.club_id in club_id_set)
        is_public_open = bool(cmpn.is_virtual) or (
            cmpn.club is not None and not is_club_only_venue(cmpn.club)
        )
        if not is_connected and not is_public_open:
            continue
        all_items.append({
            "id": f"campaign:{cmpn.id}",
            "entity_id": cmpn.id,
            "kind": "campaign",
            "is_global": False,
            "is_pinned": False,
            "title": cmpn.name,
            "summary": cmpn.description or f"{cmpn.system} • {cmpn.campaign_type}",
            "image_url": None,
            "timestamp": cmpn.start_date.isoformat() if cmpn.start_date else now.isoformat(),
            "event_time": cmpn.start_date.isoformat() if cmpn.start_date else None,
            "club": _serialize_club_brief(cmpn.club),
            "author_name": cmpn.creator.display_name if getattr(cmpn, "creator", None) else None,
            "meta": {
                "system": cmpn.system,
                "category": cmpn.category,
                "campaign_type": cmpn.campaign_type,
                "status": cmpn.status,
                "participants_count": cmpn.participants.count(),
                "max_players": cmpn.max_players,
            },
            "href_path": f"/campaigns/{cmpn.id}",
        })

    counts = {
        "all": len(all_items),
        "announcement": sum(1 for it in all_items if it["kind"] == "announcement"),
        "event": sum(1 for it in all_items if it["kind"] == "event"),
        "tournament": sum(1 for it in all_items if it["kind"] == "tournament"),
        "campaign": sum(1 for it in all_items if it["kind"] == "campaign"),
        "game": sum(1 for it in all_items if it["kind"] == "game"),
    }

    normalized_filter = kind_filter.rstrip("s") if kind_filter != "all" else "all"
    if normalized_filter in ("announcement", "event", "tournament", "campaign", "game"):
        filtered = [it for it in all_items if it["kind"] == normalized_filter]
    else:
        filtered = all_items

    # Pinned announcements float to top; everything else ordered newest first
    filtered.sort(key=lambda it: (1 if it["is_pinned"] else 0, it["timestamp"]), reverse=True)

    total = len(filtered)
    page_items = filtered[offset : offset + limit]

    return jsonify({
        "connected_clubs": [_serialize_club_brief(c) for c in connected_clubs],
        "counts": counts,
        "total": total,
        "offset": offset,
        "limit": limit,
        "has_more": (offset + len(page_items)) < total,
        "items": page_items,
    }), 200


# ==========================================
# STORE / CLUB ANNOUNCEMENTS
# ==========================================

@announcements_bp.route("/api/clubs/<string:club_id>/announcements", methods=["GET"])
def list_club_announcements(club_id):
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"msg": "Club nicht gefunden."}), 404

    viewer_id = get_optional_jwt_user_id()
    if club.is_private and not is_approved_club_member_or_staff(viewer_id, club.id):
        return jsonify({"msg": "Zugriff verweigert."}), 403

    rows = (
        Announcement.query.filter_by(club_id=club.id)
        .order_by(Announcement.is_pinned.desc(), Announcement.created_at.desc())
        .all()
    )
    return jsonify([_serialize_announcement(a) for a in rows]), 200


@announcements_bp.route("/api/clubs/<string:club_id>/announcements", methods=["POST"])
@jwt_required()
def create_club_announcement(club_id):
    user_id = get_jwt_identity()
    club = db.session.get(Club, club_id)
    if not club:
        return jsonify({"msg": "Club nicht gefunden."}), 404

    if not can_manage_club_events(user_id, club.id):
        return jsonify({"msg": "Keine Berechtigung für Ankündigungen in diesem Store/Club."}), 403

    parsed, err_resp = _parse_announcement_payload(f"announcements/club/{club.id}")
    if err_resp:
        return err_resp

    ann = Announcement(
        club_id=club.id,
        author_id=user_id,
        title=parsed["title"],
        body=parsed["body"],
        image_url=parsed["image_url"],
        s3_key=parsed["s3_key"],
        is_pinned=parsed["is_pinned"],
    )
    db.session.add(ann)
    db.session.flush()
    create_announcement_discord_post(ann)
    db.session.commit()
    return jsonify({
        "msg": "Ankündigung veröffentlicht!",
        "announcement": _serialize_announcement(ann),
    }), 201


@announcements_bp.route("/api/clubs/<string:club_id>/announcements/<string:announcement_id>", methods=["DELETE"])
@jwt_required()
def delete_club_announcement(club_id, announcement_id):
    user_id = get_jwt_identity()
    if not can_manage_club_events(user_id, club_id):
        return jsonify({"msg": "Keine Berechtigung."}), 403

    ann = Announcement.query.filter_by(id=announcement_id, club_id=club_id).first()
    if not ann:
        return jsonify({"msg": "Ankündigung nicht gefunden."}), 404

    delete_announcement_discord_post(ann)
    db.session.delete(ann)
    db.session.commit()
    return jsonify({"msg": "Ankündigung gelöscht."}), 200


# ==========================================
# GLOBAL PLATFORM ANNOUNCEMENTS (SUDO ADMIN)
# ==========================================

@announcements_bp.route("/api/admin/announcements", methods=["GET"])
@jwt_required()
def list_global_announcements():
    if not is_app_admin():
        return jsonify({"msg": "Sudo-Zugriff verweigert (Nur AppAdmin)."}), 403

    rows = (
        Announcement.query.filter(Announcement.club_id.is_(None))
        .order_by(Announcement.is_pinned.desc(), Announcement.created_at.desc())
        .all()
    )
    return jsonify([_serialize_announcement(a) for a in rows]), 200


@announcements_bp.route("/api/admin/announcements", methods=["POST"])
@jwt_required()
def create_global_announcement():
    if not is_app_admin():
        return jsonify({"msg": "Sudo-Zugriff verweigert (Nur AppAdmin)."}), 403

    user_id = get_jwt_identity()
    parsed, err_resp = _parse_announcement_payload("announcements/global")
    if err_resp:
        return err_resp

    ann = Announcement(
        club_id=None,
        author_id=user_id,
        title=parsed["title"],
        body=parsed["body"],
        image_url=parsed["image_url"],
        s3_key=parsed["s3_key"],
        is_pinned=parsed["is_pinned"],
    )
    db.session.add(ann)
    db.session.commit()
    return jsonify({
        "msg": "Globale Plattform-Ankündigung veröffentlicht!",
        "announcement": _serialize_announcement(ann),
    }), 201


@announcements_bp.route("/api/admin/announcements/<string:announcement_id>", methods=["DELETE"])
@jwt_required()
def delete_global_announcement(announcement_id):
    if not is_app_admin():
        return jsonify({"msg": "Sudo-Zugriff verweigert (Nur AppAdmin)."}), 403

    ann = Announcement.query.filter(
        Announcement.id == announcement_id,
        Announcement.club_id.is_(None),
    ).first()
    if not ann:
        return jsonify({"msg": "Ankündigung nicht gefunden."}), 404

    db.session.delete(ann)
    db.session.commit()
    return jsonify({"msg": "Globale Ankündigung gelöscht."}), 200
