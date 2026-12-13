"""
Redis / RQ background job queue helper with automatic dev fallback.

- Production (REDIS_URL set): Enqueues jobs into Redis for the `rq-worker`
  container with automatic retries.
- Development (REDIS_URL unset) or Redis outage: Gracefully executes the job
  in a local daemon thread so no route ever crashes when Redis isn't running.
"""

from __future__ import annotations

import os
import threading
from datetime import timedelta
from typing import Any, Callable

_redis_conn = None
_redis_lock = threading.Lock()


def get_redis_url() -> str | None:
    url = (os.environ.get("REDIS_URL") or "").strip()
    return url or None


def is_redis_enabled() -> bool:
    return get_redis_url() is not None


def get_redis_connection():
    """Returns a cached Redis client when REDIS_URL is configured, else None."""
    global _redis_conn
    url = get_redis_url()
    if not url:
        return None

    if _redis_conn is not None:
        return _redis_conn

    with _redis_lock:
        if _redis_conn is None:
            import redis

            _redis_conn = redis.Redis.from_url(
                url,
                socket_connect_timeout=2,
                socket_timeout=3,
                retry_on_timeout=True,
                health_check_interval=30,
            )
    return _redis_conn


def get_queue(queue_name: str = "default"):
    """Returns an RQ Queue bound to Redis, or None if Redis is not configured."""
    conn = get_redis_connection()
    if conn is None:
        return None
    from rq import Queue

    return Queue(name=queue_name, connection=conn)


def _run_in_thread(func: Callable[..., Any], args: tuple, kwargs: dict) -> None:
    def _target():
        try:
            func(*args, **kwargs)
        except Exception as exc:
            print(f"ERROR [Queue Fallback]: Background task '{func.__name__}' failed: {exc}")

    thread = threading.Thread(target=_target, daemon=True)
    thread.start()


def enqueue_job(
    func: Callable[..., Any],
    *args: Any,
    queue_name: str = "default",
    retry_max: int = 3,
    job_timeout: int = 300,
    **kwargs: Any,
) -> dict[str, Any]:
    """
    Enqueues a background job in Redis (RQ) when REDIS_URL is configured.
    Falls back to a daemon thread in dev (no REDIS_URL) or if Redis is unreachable.

    NOTE: Always pass JSON/pickle-safe primitive arguments (IDs, strings, dicts)
    rather than SQLAlchemy model instances or Flask request objects.
    """
    queue = get_queue(queue_name)
    if queue is not None:
        try:
            from rq import Retry

            retry = Retry(max=retry_max, interval=[10, 30, 60]) if retry_max > 0 else None
            job = queue.enqueue(
                func,
                *args,
                retry=retry,
                job_timeout=job_timeout,
                **kwargs,
            )
            return {"mode": "rq", "job_id": job.id, "queue": queue_name}
        except Exception as exc:
            print(
                f"WARN [Queue]: Redis enqueue failed for '{func.__name__}' ({exc}); "
                "falling back to local background thread."
            )

    _run_in_thread(func, args, kwargs)
    return {"mode": "thread_fallback", "job_id": None, "queue": queue_name}


def enqueue_in(
    delay_seconds: int,
    func: Callable[..., Any],
    *args: Any,
    queue_name: str = "default",
    retry_max: int = 3,
    job_timeout: int = 300,
    **kwargs: Any,
) -> dict[str, Any]:
    """Schedules a delayed job in Redis (RQ) or via threading.Timer in dev."""
    queue = get_queue(queue_name)
    if queue is not None:
        try:
            from rq import Retry

            retry = Retry(max=retry_max, interval=[10, 30, 60]) if retry_max > 0 else None
            job = queue.enqueue_in(
                timedelta(seconds=max(0, int(delay_seconds))),
                func,
                *args,
                retry=retry,
                job_timeout=job_timeout,
                **kwargs,
            )
            return {"mode": "rq", "job_id": job.id, "queue": queue_name}
        except Exception as exc:
            print(
                f"WARN [Queue]: Redis delayed enqueue failed for '{func.__name__}' ({exc}); "
                "falling back to threading.Timer."
            )

    timer = threading.Timer(max(0, int(delay_seconds)), _run_in_thread, args=(func, args, kwargs))
    timer.daemon = True
    timer.start()
    return {"mode": "timer_fallback", "job_id": None, "queue": queue_name}


def get_queue_health() -> dict[str, Any]:
    """Reports Redis connectivity status for diagnostics without raising."""
    if not is_redis_enabled():
        return {"enabled": False, "status": "disabled_dev_fallback"}
    try:
        conn = get_redis_connection()
        ok = bool(conn and conn.ping())
        return {"enabled": True, "status": "ok" if ok else "unreachable"}
    except Exception as exc:
        return {"enabled": True, "status": "error", "error": str(exc)}
