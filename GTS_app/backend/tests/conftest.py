"""Pytest fixtures for GameTableSync backend unit & PostgreSQL integration tests."""

import os
import pytest


def _has_postgres_url() -> bool:
    url = (os.environ.get("DATABASE_URL") or "").strip()
    return url.startswith("postgresql://") or url.startswith("postgres://")


@pytest.fixture(scope="session")
def flask_app():
    """Creates a live Flask app bound to the CI/dev PostgreSQL test database."""
    if not _has_postgres_url():
        pytest.skip("Integration tests require PostgreSQL DATABASE_URL")

    os.environ.setdefault("SECRET_KEY", "test-secret-key-for-ci-only-32bytes")
    os.environ.setdefault("JWT_SECRET_KEY", "test-jwt-secret-key-for-ci-only-32b")
    os.environ.setdefault("RATELIMIT_ENABLED", "false")
    os.environ.setdefault("IS_DEMO_INSTANCE", "false")
    os.environ.setdefault("SEED_MOCK_DATA", "false")
    os.environ.setdefault("FRONTEND_URL", "https://app.gametablesync.com")
    os.environ.setdefault("MAIL_MOCK_MODE", "true")
    os.environ.setdefault("STRIPE_MOCK_MODE", "true")

    from app import app
    from extensions import db

    app.config["TESTING"] = True
    with app.app_context():
        db.drop_all()
        db.create_all()
        yield app
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def client(flask_app):
    return flask_app.test_client()
