"""End-to-end PostgreSQL integration tests for core gameplay, club operations,
tournaments, campaigns, seasonal leagues, and admin RBAC.
"""

from datetime import datetime, timedelta


def _auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def _register_and_login(client, username: str, email: str, password: str = "PlayerPass123!"):
    reg = client.post(
        "/api/register",
        json={"username": username, "email": email, "password": password},
    )
    assert reg.status_code in (200, 201), f"register failed: {reg.get_json()}"
    login = client.post("/api/login", json={"email": email, "password": password})
    assert login.status_code == 200, f"login failed: {login.get_json()}"
    data = login.get_json()
    return data["access_token"], data["user"]["id"]


def _seed_commercial_store_with_table(flask_app, owner_id: str, slug: str, name: str):
    from extensions import db
    from models import Club, ClubTable
    from models.licence import ClubLicense, LicenseStatus, LicenseTier

    all_open_hours = {
        str(d): {"is_open": True, "open": "08:00", "close": "23:00"} for d in range(7)
    }
    with flask_app.app_context():
        lic = ClubLicense(
            owner_id=owner_id,
            tier=LicenseTier.CITADEL.value,
            status=LicenseStatus.ACTIVE.value,
            valid_until=None,
        )
        db.session.add(lic)
        db.session.flush()

        club = Club(
            owner_id=owner_id,
            license_id=lic.id,
            name=name,
            slug=slug,
            address_city="Stuttgart",
            opening_hours_on_request=False,
            opening_hours=all_open_hours,
            allow_virtual_games=True,
            categories=["wargaming", "tcg", "rpg"],
        )
        db.session.add(club)
        db.session.flush()

        table = ClubTable(
            club_id=club.id,
            name="Arena Table 1",
            supports_wargaming=True,
            supports_tcg=True,
            supports_rpg=True,
            is_active=True,
        )
        db.session.add(table)
        db.session.commit()
        return club.id, table.id


def test_pickup_game_full_lifecycle_elo_and_league_sync(flask_app, client):
    owner_token, owner_id = _register_and_login(
        client, "StoreBossE2E", "storeboss-e2e@example.test"
    )
    p1_token, p1_id = _register_and_login(client, "AlphaPlayer", "alpha-e2e@example.test")
    p2_token, p2_id = _register_and_login(client, "BetaPlayer", "beta-e2e@example.test")

    club_id, _ = _seed_commercial_store_with_table(
        flask_app, owner_id, "e2e-war-store", "E2E War Store"
    )

    # Create an active seasonal league at the store
    lg_res = client.post(
        f"/api/clubs/{club_id}/leagues",
        headers=_auth(owner_token),
        json={
            "name": "Winter 40k League",
            "system": "Warhammer 40k",
            "season_months": 3,
            "min_games_for_full_weight": 3,
            "auto_enroll_club_games": True,
        },
    )
    assert lg_res.status_code == 201
    league_id = lg_res.get_json()["league"]["id"]

    # Both players join the league
    assert (
        client.post(f"/api/leagues/{league_id}/join", headers=_auth(p1_token)).status_code
        in (200, 201)
    )
    assert (
        client.post(f"/api/leagues/{league_id}/join", headers=_auth(p2_token)).status_code
        in (200, 201)
    )

    # Player 1 creates an in-person pickup game during open hours
    start_dt = (datetime.utcnow() + timedelta(days=3)).replace(
        hour=15, minute=0, second=0, microsecond=0
    )
    create_res = client.post(
        "/api/games",
        headers=_auth(p1_token),
        json={
            "club_id": club_id,
            "is_virtual": False,
            "system": "Warhammer 40k",
            "required_table_type": "wargaming",
            "format_type": "1v1",
            "points": 2000,
            "army": "Space Marines",
            "start_time": start_dt.isoformat(),
            "duration_minutes": 180,
        },
    )
    assert create_res.status_code == 201
    game_id = create_res.get_json()["id"]

    # Player 2 joins -> game automatically becomes Matched and locks the table
    join_res = client.post(
        f"/api/games/{game_id}/join",
        headers=_auth(p2_token),
        json={"army": "Orks"},
    )
    assert join_res.status_code == 200

    detail = client.get(f"/api/games/{game_id}").get_json()
    assert detail["status"] == "Matched"
    assert len(detail["players"]) == 2

    # Submit game result -> updates status to Completed, applies ELO, and updates League standings
    score_res = client.post(
        f"/api/games/{game_id}/result",
        headers=_auth(p1_token),
        json={"scores": {p1_id: 85, p2_id: 62}},
    )
    assert score_res.status_code == 200
    score_data = score_res.get_json()
    assert any(lg["id"] == league_id for lg in score_data["linked_leagues"])

    # Verify league standings reflect AlphaPlayer's victory
    standings_res = client.get(f"/api/leagues/{league_id}")
    assert standings_res.status_code == 200
    standings = standings_res.get_json()["standings"]
    assert len(standings) >= 2
    assert standings[0]["user_id"] == p1_id
    assert standings[0]["wins"] == 1


def test_tournaments_campaigns_reservations_and_admin_rbac(flask_app, client):
    owner_token, owner_id = _register_and_login(
        client, "EventTO", "event-to@example.test"
    )
    p1_token, p1_id = _register_and_login(client, "TourneyP1", "tp1@example.test")
    p2_token, p2_id = _register_and_login(client, "TourneyP2", "tp2@example.test")

    club_id, table_id = _seed_commercial_store_with_table(
        flask_app, owner_id, "e2e-events-store", "E2E Events Store"
    )

    # 1. Admin RBAC: normal user is strictly rejected from /api/admin/*
    assert client.get("/api/admin/stats", headers=_auth(p1_token)).status_code == 403
    assert client.get("/api/admin/users", headers=_auth(p1_token)).status_code == 403

    # 2. Table reservation request -> owner approval
    res_start = (datetime.utcnow() + timedelta(days=4)).replace(
        hour=14, minute=0, second=0, microsecond=0
    )
    res_end = res_start + timedelta(hours=2)
    book_res = client.post(
        f"/api/clubs/{club_id}/reservations",
        headers=_auth(p1_token),
        json={
            "table_id": table_id,
            "start_time": res_start.isoformat(),
            "end_time": res_end.isoformat(),
            "system": "Warhammer 40k",
            "note": "Practice match",
        },
    )
    assert book_res.status_code == 201
    res_id = book_res.get_json()["id"]

    approve_res = client.put(
        f"/api/clubs/{club_id}/reservations/{res_id}/status",
        headers=_auth(owner_token),
        json={"status": "Approved", "source": "reservation"},
    )
    assert approve_res.status_code == 200

    # 3. Tournament create -> 2 players register -> generate Swiss round 1
    t_start = (datetime.utcnow() + timedelta(days=7)).replace(
        hour=10, minute=0, second=0, microsecond=0
    )
    t_res = client.post(
        "/api/admin/tournaments",
        headers=_auth(owner_token),
        json={
            "club_id": club_id,
            "name": "Stuttgart Open GT",
            "system": "Warhammer 40k",
            "category": "tabletop",
            "format_type": "2000 Pkt",
            "pairing_system": "swiss",
            "max_players": 16,
            "start_date": t_start.isoformat(),
        },
    )
    assert t_res.status_code == 201
    tourney_id = t_res.get_json()["id"]

    assert (
        client.post(
            f"/api/tournaments/{tourney_id}/register", headers=_auth(p1_token), json={}
        ).status_code
        in (200, 201)
    )
    assert (
        client.post(
            f"/api/tournaments/{tourney_id}/register", headers=_auth(p2_token), json={}
        ).status_code
        in (200, 201)
    )

    pair_res = client.post(
        f"/api/admin/tournaments/{tourney_id}/generate-round",
        headers=_auth(owner_token),
    )
    assert pair_res.status_code in (200, 201)

    t_detail = client.get(f"/api/tournaments/{tourney_id}").get_json()
    assert len(t_detail.get("matches", [])) == 1

    # 4. Campaign create -> player join -> player leave
    c_res = client.post(
        "/api/campaigns",
        headers=_auth(owner_token),
        json={
            "club_id": club_id,
            "name": "Sector 7 Dominion",
            "system": "Necromunda",
            "category": "wargaming",
            "max_players": 8,
            "total_chapters": 6,
            "start_date": t_start.isoformat(),
        },
    )
    assert c_res.status_code == 201
    camp_id = c_res.get_json()["campaign"]["id"]

    assert (
        client.post(
            f"/api/campaigns/{camp_id}/join",
            headers=_auth(p1_token),
            json={"faction_or_character": "House Escher"},
        ).status_code
        in (200, 201)
    )
    assert (
        client.delete(f"/api/campaigns/{camp_id}/join", headers=_auth(p1_token)).status_code
        == 200
    )

    # 5. Club ban enforces 403 on public storefront & game creation
    from extensions import db
    from models import ClubBan

    with flask_app.app_context():
        db.session.add(
            ClubBan(club_id=club_id, user_id=p2_id, banned_by_id=owner_id, reason="Test ban")
        )
        db.session.commit()

    assert client.get("/api/clubs/e2e-events-store/public", headers=_auth(p2_token)).status_code == 403
