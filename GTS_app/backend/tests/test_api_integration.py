"""End-to-end Flask API integration tests against PostgreSQL 16."""

from unittest.mock import patch
import pyotp
import pytest
from werkzeug.security import generate_password_hash

pytestmark = pytest.mark.integration


def _auth(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def test_sanity_endpoint(client):
    res = client.get("/api/sanity")
    assert res.status_code == 200
    body = res.get_json()
    assert body["status"] == "ok"


def test_register_login_and_account_me(client):
    reg = client.post(
        "/api/register",
        json={
            "username": "TestCommander",
            "email": "commander@example.test",
            "password": "StrongPassword123!",
        },
    )
    assert reg.status_code == 201

    login = client.post(
        "/api/login",
        json={"email": "commander@example.test", "password": "StrongPassword123!"},
    )
    assert login.status_code == 200
    data = login.get_json()
    assert "access_token" in data
    assert data["requires_2fa_setup"] is False

    me = client.get("/api/account/me", headers=_auth(data["access_token"]))
    assert me.status_code == 200
    assert me.get_json()["user"]["username"] == "TestCommander"


def test_sudo_admin_mandatory_2fa_and_cli_reset(flask_app, client):
    from app import reset_user_2fa
    from extensions import db
    from models import User

    with flask_app.app_context():
        admin = User(
            display_name="RootSudoCI",
            email="sudo-ci@example.test",
            password_hash=generate_password_hash("AdminPass123!"),
            is_app_admin=True,
        )
        db.session.add(admin)
        db.session.commit()

    # 1. Initial login before 2FA enrollment flags requires_2fa_setup=True
    login = client.post(
        "/api/login",
        json={"email": "sudo-ci@example.test", "password": "AdminPass123!"},
    )
    assert login.status_code == 200
    body = login.get_json()
    assert body["requires_2fa_setup"] is True
    token = body["access_token"]

    # 2. Admin routes are strictly blocked (403) until 2FA is enrolled
    blocked = client.get("/api/admin/stats", headers=_auth(token))
    assert blocked.status_code == 403

    # 3. Enroll 2FA via setup -> confirm
    setup = client.post("/api/auth/2fa/setup", headers=_auth(token))
    assert setup.status_code == 200
    secret = setup.get_json()["secret"]
    assert setup.get_json()["qr_svg_data_uri"].startswith("data:image/svg+xml;base64,")

    code = pyotp.TOTP(secret).now()
    confirm = client.post(
        "/api/auth/2fa/confirm",
        headers=_auth(token),
        json={"code": code},
    )
    assert confirm.status_code == 200
    confirmed_data = confirm.get_json()
    assert len(confirmed_data["backup_codes"]) == 8
    mfa_token_jwt = confirmed_data["access_token"]

    # 4. Admin routes now succeed with MFA-verified JWT
    allowed = client.get("/api/admin/stats", headers=_auth(mfa_token_jwt))
    assert allowed.status_code == 200

    # 5. SudoAdmin cannot self-disable 2FA
    disable = client.post(
        "/api/auth/2fa/disable",
        headers=_auth(mfa_token_jwt),
        json={"password": "AdminPass123!", "code": pyotp.TOTP(secret).now()},
    )
    assert disable.status_code == 403

    # 6. Next login prompts for 2FA challenge -> backup code works once, fails on reuse
    login2 = client.post(
        "/api/login",
        json={"email": "sudo-ci@example.test", "password": "AdminPass123!"},
    )
    assert login2.status_code == 200
    assert login2.get_json()["requires_2fa"] is True
    challenge_token = login2.get_json()["mfa_token"]

    first_backup = confirmed_data["backup_codes"][0]
    verify_backup = client.post(
        "/api/login/2fa",
        json={"mfa_token": challenge_token, "code": first_backup},
    )
    assert verify_backup.status_code == 200
    assert "access_token" in verify_backup.get_json()

    reuse_backup = client.post(
        "/api/login/2fa",
        json={"mfa_token": challenge_token, "code": first_backup},
    )
    assert reuse_backup.status_code == 401

    # 7. Emergency CLI reset clears 2FA cleanly
    with flask_app.app_context():
        assert reset_user_2fa("sudo-ci@example.test") is True

    login3 = client.post(
        "/api/login",
        json={"email": "sudo-ci@example.test", "password": "AdminPass123!"},
    )
    assert login3.status_code == 200
    assert login3.get_json()["requires_2fa_setup"] is True


def test_public_storefront_on_request_virtual_games_and_qr(flask_app, client):
    from extensions import db
    from models import Club, User

    with flask_app.app_context():
        owner = User(
            display_name="ShopOwnerCI",
            email="owner-ci@example.test",
            password_hash=generate_password_hash("OwnerPass123!"),
        )
        db.session.add(owner)
        db.session.flush()

        club = Club(
            owner_id=owner.id,
            name="Iron Dice Store",
            slug="iron-dice-store",
            address_city="Berlin",
            categories=["wargaming", "tcg"],
            opening_hours_on_request=True,
            allow_virtual_games=True,
        )
        db.session.add(club)
        db.session.commit()

    # Unauthenticated guest can view public storefront
    pub = client.get("/api/clubs/iron-dice-store/public")
    assert pub.status_code == 200
    pub_data = pub.get_json()
    assert pub_data["name"] == "Iron Dice Store"
    assert pub_data["opening_hours_on_request"] is True
    assert pub_data["allow_virtual_games"] is True

    # QR code generation for valid store
    qr_ok = client.get("/api/qr?kind=store&target=iron-dice-store&locale=de")
    assert qr_ok.status_code == 200
    qr_json = qr_ok.get_json()
    assert qr_json["url"].endswith("/de/s/iron-dice-store")
    assert qr_json["svg_data_uri"].startswith("data:image/svg+xml;base64,")

    # QR code SVG download mode
    qr_svg = client.get("/api/qr?kind=store&target=iron-dice-store&locale=de&download=svg")
    assert qr_svg.status_code == 200
    assert qr_svg.mimetype == "image/svg+xml"
    assert b"<svg" in qr_svg.data
    assert b'id="gts-qr-logo"' in qr_svg.data

    # Strict allowlist blocks arbitrary kinds & unknown slugs
    assert client.get("/api/qr?kind=external&target=https://evil.test").status_code == 400
    assert client.get("/api/qr?kind=store&target=does-not-exist").status_code == 404

    # Printable A4 Poster endpoints (JSON preview, pure-vector SVG download, printable HTML)
    poster_json_res = client.get("/api/qr/poster?kind=store&target=iron-dice-store&locale=de")
    assert poster_json_res.status_code == 200
    poster_json = poster_json_res.get_json()
    assert poster_json["theme"] == "dark"
    assert poster_json["store_name"] == "Iron Dice Store"
    assert poster_json["svg_data_uri"].startswith("data:image/svg+xml;base64,")
    assert "format=svg" in poster_json["download_svg_url"]
    assert "format=html" in poster_json["print_html_url"]

    poster_svg = client.get("/api/qr/poster?kind=store&target=iron-dice-store&locale=de&format=svg")
    assert poster_svg.status_code == 200
    assert poster_svg.mimetype == "image/svg+xml"
    assert b'width="210mm"' in poster_svg.data
    assert b"#0f100c" in poster_svg.data
    assert b"GAMETABLESYNC" in poster_svg.data
    assert b"Iron Dice Store" in poster_svg.data
    assert b"STORE &amp; CLUB" not in poster_svg.data
    assert b">WARGAMING<" in poster_svg.data
    assert b">TCG<" in poster_svg.data
    assert b">RPG<" not in poster_svg.data

    poster_html = client.get("/api/qr/poster?kind=store&target=iron-dice-store&locale=de&format=html")
    assert poster_html.status_code == 200
    assert poster_html.mimetype == "text/html"
    assert b"@page" in poster_html.data
    assert b"window.print()" in poster_html.data
    assert b"Iron Dice Store" in poster_html.data

    assert client.get("/api/qr/poster?kind=external&target=https://evil.test").status_code == 400
    assert client.get("/api/qr/poster?kind=store&target=does-not-exist").status_code == 404


def test_public_game_detail_endpoint_for_share_previews(flask_app, client):
    from datetime import datetime, timedelta
    from extensions import db
    from models import Game, GamePlayer, User

    with flask_app.app_context():
        host = User.query.filter_by(email="commander@example.test").first()
        start = datetime.utcnow() + timedelta(days=1)
        game = Game(
            system="Warhammer 40k",
            format_type="1v1",
            points=2000,
            required_table_type="wargaming",
            start_time=start,
            end_time=start + timedelta(hours=3),
            is_virtual=True,
            is_approved=True,
            created_by_id=host.id,
            description="Matched Play Pariah Nexus",
        )
        db.session.add(game)
        db.session.flush()
        db.session.add(GamePlayer(game_id=game.id, user_id=host.id, team="Team 1"))
        db.session.commit()
        game_id = game.id

    # Guest / social unfurler can read public pickup game detail
    res = client.get(f"/api/games/{game_id}")
    assert res.status_code == 200
    payload = res.get_json()
    assert payload["id"] == game_id
    assert payload["system"] == "Warhammer 40k"
    assert payload["points"] == 2000
    assert len(payload["players"]) == 1

    # Invalid ID returns 404 cleanly
    assert client.get("/api/games/not-a-uuid").status_code == 404


def test_bug_report_endpoint_validation_persistence_and_github_sync(client):
    # Unauthenticated request rejected
    unauth = client.post("/api/bug-reports", json={"title": "Test bug", "description": "Something broke here"})
    assert unauth.status_code == 401

    # Login existing user from earlier test
    login = client.post(
        "/api/login",
        json={"email": "commander@example.test", "password": "StrongPassword123!"},
    )
    token = login.get_json()["access_token"]

    # Validation check: short title rejected
    bad = client.post(
        "/api/bug-reports",
        headers=_auth(token),
        json={"title": "Bug", "description": "This description is long enough."},
    )
    assert bad.status_code == 400

    # Valid report persisted and synced to mocked GitHub Issues API
    with patch(
        "endpoints.bug_reports.create_github_issue",
        return_value=(77, "https://github.com/FredNoonienSingh/GameTableSync/issues/77", "created"),
    ):
        ok = client.post(
            "/api/bug-reports",
            headers=_auth(token),
            json={
                "title": "Mobile pinch zoom triggered on modal",
                "description": "Pinching inside the match score modal zoomed the viewport.",
                "steps_to_reproduce": "1. Open match modal\n2. Pinch with two fingers",
                "category": "mobile",
                "severity": "medium",
                "source": "user_settings",
                "page_url": "https://app.gametablesync.com/de/account/settings",
                "client_meta": {"locale": "de", "viewport": "390x844", "platform": "mobile-web"},
            },
        )

    assert ok.status_code == 201
    report = ok.get_json()["report"]
    assert report["ticket_number"] == 77
    assert report["report_type"] == "bug"
    # Never expose internal GitHub repository URLs to end users
    assert "github_issue_url" not in report

    # Feature request submission works cleanly via the same endpoint
    with patch(
        "endpoints.bug_reports.create_github_issue",
        return_value=(78, "https://github.com/FredNoonienSingh/GameTableSync/issues/78", "created"),
    ):
        feat = client.post(
            "/api/bug-reports",
            headers=_auth(token),
            json={
                "report_type": "feature",
                "title": "Export league standings as CSV",
                "description": "Allow store owners to export seasonal league standings for printing.",
                "category": "leagues",
                "source": "user_settings",
            },
        )
    assert feat.status_code == 201
    feat_report = feat.get_json()["report"]
    assert feat_report["report_type"] == "feature"
    assert feat_report["ticket_number"] == 78
    assert "github_issue_url" not in feat_report

    # Reports appear in user's history without GitHub URLs
    mine = client.get("/api/bug-reports/mine", headers=_auth(token))
    assert mine.status_code == 200
    reports = mine.get_json()["reports"]
    assert any(r["id"] == report["id"] and r["ticket_number"] == 77 for r in reports)
    assert any(r["id"] == feat_report["id"] and r["report_type"] == "feature" for r in reports)
    assert all("github_issue_url" not in r for r in reports)


def test_table_statuses_for_on_request_and_closed_venues_and_game_request(flask_app, client):
    from datetime import datetime, timedelta
    from extensions import db
    from models import Club, ClubTable, User
    from models.licence import ClubLicense, LicenseStatus, LicenseTier

    with flask_app.app_context():
        owner = User(
            display_name="VenueStatusOwner",
            email="venue-status@example.test",
            password_hash=generate_password_hash("VenuePass123!"),
        )
        db.session.add(owner)
        db.session.flush()

        lic = ClubLicense(
            owner_id=owner.id,
            tier=LicenseTier.STRONGHOLD.value,
            status=LicenseStatus.ACTIVE.value,
            valid_until=None,
        )
        db.session.add(lic)
        db.session.flush()

        # 1) On-request store/club: active table must report 'on_request', NEVER 'free'
        on_req_club = Club(
            owner_id=owner.id,
            license_id=lic.id,
            name="On Request Tabletop Club",
            slug="on-request-club-ci",
            address_city="Munich",
            opening_hours_on_request=True,
            categories=["wargaming"],
        )
        db.session.add(on_req_club)
        db.session.flush()
        db.session.add(
            ClubTable(
                club_id=on_req_club.id,
                name="Table Req 1",
                supports_wargaming=True,
                is_active=True,
            )
        )

        # 2) Closed store (all weekdays closed): active table must report 'offline', NEVER 'free'
        closed_hours = {str(d): {"is_open": False, "open": "10:00", "close": "18:00"} for d in range(7)}
        closed_store = Club(
            owner_id=owner.id,
            license_id=lic.id,
            name="Closed Tabletop Store",
            slug="closed-store-ci",
            address_city="Hamburg",
            opening_hours_on_request=False,
            opening_hours=closed_hours,
            categories=["wargaming"],
        )
        db.session.add(closed_store)
        db.session.flush()
        db.session.add(
            ClubTable(
                club_id=closed_store.id,
                name="Table Closed 1",
                supports_wargaming=True,
                is_active=True,
            )
        )
        db.session.commit()
        on_req_club_id = on_req_club.id

    # Verify on-request public storefront reports 'on_request' (not 'free')
    res_req = client.get("/api/clubs/on-request-club-ci/public")
    assert res_req.status_code == 200
    data_req = res_req.get_json()
    assert data_req["is_open_now"] is False
    assert len(data_req["tables"]) == 1
    assert data_req["tables"][0]["status"] == "on_request"

    # Verify closed store public storefront reports 'offline' (not 'free')
    res_closed = client.get("/api/clubs/closed-store-ci/public")
    assert res_closed.status_code == 200
    data_closed = res_closed.get_json()
    assert data_closed["is_open_now"] is False
    assert len(data_closed["tables"]) == 1
    assert data_closed["tables"][0]["status"] == "offline"

    # Verify a player can request a pickup game directly at the on-request venue (pending approval)
    login = client.post(
        "/api/login",
        json={"email": "commander@example.test", "password": "StrongPassword123!"},
    )
    token = login.get_json()["access_token"]
    start_dt = (datetime.utcnow() + timedelta(days=2)).replace(hour=18, minute=0, second=0, microsecond=0)
    create_res = client.post(
        "/api/games",
        headers=_auth(token),
        json={
            "club_id": on_req_club_id,
            "is_virtual": False,
            "system": "Warhammer 40k",
            "required_table_type": "wargaming",
            "format_type": "1v1",
            "points": 2000,
            "army": "Necrons",
            "start_time": start_dt.isoformat(),
            "duration_minutes": 180,
            "description": "Casual 2k match request",
        },
    )
    assert create_res.status_code == 201
    created_body = create_res.get_json()
    assert created_body["is_approved"] is False
    assert created_body["opening_hours_on_request"] is True

    # Newly requested game shows up in the storefront pickup_games list
    refreshed = client.get("/api/clubs/on-request-club-ci/public")
    assert refreshed.status_code == 200
    pickup_games = refreshed.get_json()["pickup_games"]
    assert any(g["id"] == created_body["id"] and g["is_approved"] is False for g in pickup_games)
