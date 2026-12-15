"""Blog publication schedule seeding, GTS App Feed announcements & Discord broadcast."""

from __future__ import annotations

import json
import os
import sys
import threading
import time
from datetime import datetime, timedelta
from typing import Any

from extensions import db
from models import Announcement, BlogPostSchedule, Club
from services.discord import bot_broadcast_blog_post


def log(msg: str) -> None:
    print(msg, file=sys.stderr, flush=True)


def is_demo_instance() -> bool:
    return os.environ.get("IS_DEMO_INSTANCE", "false").strip().lower() in (
        "1",
        "true",
        "yes",
        "on",
    )


_CATALOG_CACHE: list[dict[str, Any]] | None = None
_SCHEDULER_STARTED = False


def get_landing_url() -> str:
    configured = (
        os.environ.get("LANDING_URL")
        or os.environ.get("NEXT_PUBLIC_SITE_URL")
        or "https://gametablesync.com"
    ).strip()
    return configured.rstrip("/")


def load_blog_catalog(*, force_reload: bool = False) -> list[dict[str, Any]]:
    global _CATALOG_CACHE
    if _CATALOG_CACHE is not None and not force_reload:
        return _CATALOG_CACHE
    catalog_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "blog_catalog.json")
    if not os.path.exists(catalog_path):
        _CATALOG_CACHE = []
        return _CATALOG_CACHE
    with open(catalog_path, "r", encoding="utf-8") as fh:
        data = json.load(fh)
    _CATALOG_CACHE = data if isinstance(data, list) else []
    return _CATALOG_CACHE


def get_catalog_by_key() -> dict[str, dict[str, Any]]:
    return {item["key"]: item for item in load_blog_catalog()}


def _default_anchor_utc() -> datetime:
    """Default anchor for initial 3 live posts (today 09:00 UTC, or now if earlier)."""
    now = datetime.utcnow().replace(second=0, microsecond=0)
    today_nine = now.replace(hour=9, minute=0)
    return today_nine if today_nine <= now else now


def seed_default_blog_schedule() -> int:
    """Idempotently creates BlogPostSchedule rows for any catalog entries not yet in DB."""
    catalog = load_blog_catalog()
    if not catalog:
        return 0

    existing_keys = {
        row.post_key for row in BlogPostSchedule.query.with_entities(BlogPostSchedule.post_key).all()
    }
    anchor = _default_anchor_utc()
    created = 0

    for item in catalog:
        key = item["key"]
        if key in existing_keys:
            continue
        week_offset = int(item.get("default_week_offset", 0))
        publish_at = anchor + timedelta(days=7 * week_offset)
        row = BlogPostSchedule(
            post_key=key,
            sort_order=int(item.get("sort_order", 0)),
            publish_at=publish_at,
            is_enabled=True,
        )
        db.session.add(row)
        created += 1

    if created > 0:
        db.session.commit()
        log(f"📰 Seeded {created} default blog schedule entries (3 live now + 1/week).")
    return created


def apply_auto_cadence(
    *,
    live_count: int = 3,
    interval_days: int = 7,
    start_at: datetime | None = None,
) -> list[BlogPostSchedule]:
    """Resets publish_at across all catalog posts: first `live_count` live immediately, then 1 every `interval_days`."""
    seed_default_blog_schedule()
    catalog = load_blog_catalog()
    anchor = (start_at or datetime.utcnow()).replace(second=0, microsecond=0)
    safe_live = max(0, min(live_count, len(catalog)))
    safe_interval = max(1, min(interval_days, 90))

    rows_by_key = {r.post_key: r for r in BlogPostSchedule.query.all()}
    updated: list[BlogPostSchedule] = []

    for idx, item in enumerate(catalog):
        row = rows_by_key.get(item["key"])
        if not row:
            continue
        row.sort_order = idx + 1
        row.is_enabled = True
        if idx < safe_live:
            row.publish_at = anchor
        else:
            step = idx - safe_live + 1
            row.publish_at = anchor + timedelta(days=safe_interval * step)
        updated.append(row)

    db.session.commit()
    return updated


def _build_club_announcement_channel_map() -> dict[str, str]:
    """Maps discord_guild_id -> configured announcements_channel_id across linked clubs."""
    mapping: dict[str, str] = {}
    clubs = Club.query.filter(Club.discord_guild_id.isnot(None)).all()
    for club in clubs:
        gid = str(club.discord_guild_id or "").strip()
        if not gid:
            continue
        cfg = club.discord_channel_config if isinstance(club.discord_channel_config, dict) else {}
        chan_id = (
            cfg.get("announcements_channel_id")
            or cfg.get("hub_channel_id")
            or cfg.get("general_channel_id")
        )
        if chan_id:
            mapping[gid] = str(chan_id)
    return mapping


def _localized_article_payload(entry: dict[str, Any], locale: str = "de") -> tuple[str, str, str]:
    loc = locale if locale in ("de", "en", "fr", "pl") else "de"
    locales = entry.get("locales") or {}
    loc_data = locales.get(loc) or locales.get("de") or locales.get("en") or {}
    title = str(loc_data.get("title") or entry.get("key") or "GameTableSync Blog")
    summary = str(loc_data.get("summary") or "")
    slug = str(loc_data.get("slug") or "")
    url = f"{get_landing_url()}/{loc}/blog/{slug}" if slug else f"{get_landing_url()}/{loc}/blog"
    return title, summary, url


def announce_blog_post(
    row: BlogPostSchedule,
    *,
    force: bool = False,
    author_id: str | None = None,
) -> dict[str, Any]:
    """
    Publishes a global GTS App Feed Announcement for a blog post and broadcasts it
    to EVERY Discord server connected to the GTS Discord Bot.
    Idempotent unless force=True.
    """
    catalog_map = get_catalog_by_key()
    entry = catalog_map.get(row.post_key)
    if not entry:
        return {"ok": False, "error": f"Unknown blog post key: {row.post_key}"}

    now = datetime.utcnow()

    if not force:
        # Atomic guard so concurrent workers / pollers cannot double-broadcast
        claimed = (
            db.session.query(BlogPostSchedule)
            .filter(
                BlogPostSchedule.post_key == row.post_key,
                BlogPostSchedule.announced_at.is_(None),
            )
            .update({"announced_at": now}, synchronize_session=False)
        )
        db.session.commit()
        if claimed == 0:
            return {"ok": True, "already_announced": True, "delivered_guilds": row.announced_guild_count}
        db.session.refresh(row)

    # 1. Create or refresh the Global App Feed Announcement (club_id=None)
    title_de, summary_de, url_de = _localized_article_payload(entry, "de")
    ann: Announcement | None = (
        db.session.get(Announcement, row.announcement_id) if row.announcement_id else None
    )
    if ann is None:
        ann = Announcement(
            club_id=None,
            author_id=author_id,
            title=title_de[:160],
            body=summary_de,
            link_url=url_de,
            is_pinned=False,
            created_at=row.publish_at if row.publish_at <= now else now,
        )
        db.session.add(ann)
        db.session.flush()
        row.announcement_id = ann.id
    else:
        ann.title = title_de[:160]
        ann.body = summary_de
        ann.link_url = url_de

    # 2. Broadcast to EVERY connected Discord server (skipped on demo instance so demo never spams prod servers)
    delivered_count = 0
    total_guilds = 0
    discord_error = None
    if not is_demo_instance():
        landing_url = get_landing_url()
        channel_map = _build_club_announcement_channel_map()
        status, res = bot_broadcast_blog_post(
            post_key=row.post_key,
            audience_tone=str(entry.get("audience_tone") or "b2b"),
            landing_url=landing_url,
            locales=entry.get("locales") or {},
            club_channel_map=channel_map,
        )
        if status < 400 and isinstance(res, dict):
            delivered_count = int(res.get("delivered_count", 0))
            total_guilds = int(res.get("total_guilds", 0))
        else:
            discord_error = (res or {}).get("error") if isinstance(res, dict) else f"HTTP {status}"
            log(f"⚠️ Blog Discord broadcast for '{row.post_key}' returned {status}: {discord_error}")

    row.announced_at = now
    row.announced_guild_count = delivered_count
    db.session.commit()

    log(
        f"📣 Blog post '{row.post_key}' announced in GTS Feed (announcement={row.announcement_id}) "
        f"and broadcast to {delivered_count}/{total_guilds} Discord server(s)."
    )
    return {
        "ok": True,
        "post_key": row.post_key,
        "announcement_id": row.announcement_id,
        "delivered_guilds": delivered_count,
        "total_guilds": total_guilds,
        "discord_error": discord_error,
    }


def process_due_blog_announcements() -> dict[str, Any]:
    """Finds all enabled blog posts whose publish_at <= now and have not yet been announced."""
    seed_default_blog_schedule()
    now = datetime.utcnow()
    due_rows = (
        BlogPostSchedule.query.filter(
            BlogPostSchedule.is_enabled.is_(True),
            BlogPostSchedule.publish_at <= now,
            BlogPostSchedule.announced_at.is_(None),
        )
        .order_by(BlogPostSchedule.publish_at.asc(), BlogPostSchedule.sort_order.asc())
        .all()
    )

    results = []
    for row in due_rows:
        results.append(announce_blog_post(row, force=False))

    return {
        "processed_count": len(results),
        "results": results,
    }


def serialize_blog_schedule_row(
    row: BlogPostSchedule,
    entry: dict[str, Any] | None = None,
    *,
    now: datetime | None = None,
) -> dict[str, Any]:
    ref = now or datetime.utcnow()
    locales = (entry or {}).get("locales") or {}
    return {
        "post_key": row.post_key,
        "sort_order": row.sort_order,
        "audience_tone": (entry or {}).get("audience_tone", "b2b"),
        "publish_at": row.publish_at.strftime("%Y-%m-%dT%H:%M:%SZ") if row.publish_at else None,
        "is_enabled": bool(row.is_enabled),
        "is_live": row.is_live(ref),
        "announcement_id": row.announcement_id,
        "announced_at": (
            row.announced_at.strftime("%Y-%m-%dT%H:%M:%SZ") if row.announced_at else None
        ),
        "announced_guild_count": int(row.announced_guild_count or 0),
        "locales": locales,
    }


def start_blog_scheduler(flask_app) -> None:
    """Starts a lightweight background daemon thread checking due blog posts every 5 minutes."""
    global _SCHEDULER_STARTED
    if _SCHEDULER_STARTED:
        return
    _SCHEDULER_STARTED = True

    interval_sec = max(60, int(os.environ.get("BLOG_SCHEDULER_INTERVAL_SEC", "300")))

    def _loop():
        time.sleep(15)
        while True:
            try:
                with flask_app.app_context():
                    res = process_due_blog_announcements()
                    if res.get("processed_count", 0) > 0:
                        log(f"🗞️ Blog scheduler processed {res['processed_count']} due post(s).")
            except Exception as exc:
                log(f"⚠️ Blog scheduler tick error: {exc}")
            time.sleep(interval_sec)

    thread = threading.Thread(target=_loop, name="gts-blog-scheduler", daemon=True)
    thread.start()
