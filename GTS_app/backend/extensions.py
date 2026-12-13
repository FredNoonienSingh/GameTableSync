import logging
import os
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

try:
    from flask_limiter import Limiter
    from flask_limiter.util import get_remote_address

    # Uses Redis in production when REDIS_URL is set, falls back to in-memory storage in dev.
    # swallow_errors=True ensures a transient Redis outage never causes 500s on API routes.
    limiter = Limiter(
        key_func=get_remote_address,
        storage_uri=(os.environ.get("REDIS_URL") or "").strip() or "memory://",
        default_limits=[],
        swallow_errors=True,
    )
except ImportError:
    logging.warning(
        "flask_limiter is not installed in this image; rate limiting is disabled until the container is rebuilt (pip install -r requirements.txt)."
    )

    class _NoOpLimiter:
        def init_app(self, app):
            return None

        def limit(self, *args, **kwargs):
            def decorator(fn):
                return fn

            return decorator

    limiter = _NoOpLimiter()
