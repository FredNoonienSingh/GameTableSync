"""Thin CLI wrapper delegating to the canonical `init_factions()` in `app.py`."""

from extensions import db


def init_factions(flask_app):
    from app import init_factions as _canonical_init_factions

    with flask_app.app_context():
        db.create_all()
        _canonical_init_factions()
