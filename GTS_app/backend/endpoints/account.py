import secrets
from datetime import datetime, timedelta
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt, get_jwt_identity
from sqlalchemy import func, or_, text
from sqlalchemy.exc import IntegrityError
from werkzeug.security import check_password_hash, generate_password_hash

from extensions import db, limiter
from models import (
    User,
    UserSystemElo,
    Event,
    ArmyList,
    ShowcasePicture,
    Game,
    GamePlayer,
    Tournament,
    TournamentParticipant,
    TournamentJudge,
    TournamentMatch,
    Club,
    ClubEmployee,
    ClubEmployeeShift,
    ClubMember,
    ClubTableReservation,
    Campaign,
    CampaignParticipant,
    CampaignSession,
    CampaignStatus,
    MatchStatus,
    TournamentStatus,
)
from storage import upload_stream_to_s3
from .auth import ALLOWED_IMAGE_MIMES, _ensure_user_profile_columns, _serialize_user
from .utils import log, get_user_club_roles, get_banned_club_ids, get_optional_jwt_user_id

account_bp = Blueprint("account", __name__)


def _as_list(rel_obj):
    """Safely converts either a dynamic AppenderQuery or an InstrumentedList into a Python list."""
    if rel_obj is None:
        return []
    if hasattr(rel_obj, "all") and callable(rel_obj.all):
        return rel_obj.all()
    return list(rel_obj)


@account_bp.route("/api/account/overview", methods=["GET"])
@jwt_required()
def get_account_overview():
    user_id = get_jwt_identity()
    user = db.session.get(User, user_id)

    if not user:
        return jsonify({"msg": "Benutzer nicht gefunden."}), 404

    now = datetime.utcnow()
    banned_clubs = get_banned_club_ids(user.id)

    # 1. Events the user is attending
    raw_events = _as_list(getattr(user, "events", None))
    upcoming_events = sorted(
        [
            e for e in raw_events
            if getattr(e, "start_time", None) and e.start_time >= now and getattr(e, "club_id", None) not in banned_clubs
        ],
        key=lambda x: x.start_time,
    )

    events_data = [
        {
            "id": e.id,
            "title": getattr(e, "title", getattr(e, "name", "")),
            "system": getattr(e, "system", None),
            "club_id": getattr(e, "club_id", None),
            "start_time": e.start_time.isoformat() if getattr(e, "start_time", None) else None,
            "end_time": e.end_time.isoformat() if getattr(e, "end_time", None) else None,
            "location": getattr(e, "location", None),
        }
        for e in upcoming_events
    ]

    # 2. User's Army Lists (ordered by created_at)
    army_lists = (
        ArmyList.query.filter_by(user_id=user.id)
        .order_by(ArmyList.created_at.desc())
        .all()
    )
    lists_data = [
        {
            "id": al.id,
            "name": getattr(al, "name", getattr(al, "title", "Unbenannte Liste")),
            "system": getattr(al, "system", None),
            "faction": (
                al.faction.name
                if hasattr(getattr(al, "faction", None), "name")
                else getattr(al, "faction", getattr(al, "faction_name", None))
            ),
            "points": getattr(al, "points", 0),
            "created_at": al.created_at.isoformat() if getattr(al, "created_at", None) else None,
        }
        for al in army_lists
    ]

    # 3. User's Upcoming & Recent Games
    participations = GamePlayer.query.filter_by(user_id=user.id).all()
    game_ids = {p.game_id for p in participations}
    created_games = Game.query.filter_by(created_by_id=user.id).all()
    for g in created_games:
        game_ids.add(g.id)

    user_games = (
        Game.query.filter(Game.id.in_(game_ids))
        .order_by(Game.start_time.asc())
        .all()
        if game_ids
        else []
    )

    games_data = [
        {
            "id": g.id,
            "title": getattr(g, "title", None),
            "system": getattr(g, "system", None),
            "points": getattr(g, "points", 0),
            "status": getattr(g, "status", "Open"),
            "club_id": getattr(g, "club_id", None),
            "table_id": getattr(g, "table_id", None),
            "is_virtual": getattr(g, "is_virtual", False),
            "start_time": g.start_time.isoformat() if getattr(g, "start_time", None) else None,
            "end_time": g.end_time.isoformat() if getattr(g, "end_time", None) else None,
        }
        for g in user_games
        if getattr(g, "club_id", None) not in banned_clubs
    ]

    # 4. User's Registered Tournaments
    t_parts = TournamentParticipant.query.filter_by(user_id=user.id).all()
    tournaments_data = []
    for tp in t_parts:
        t = db.session.get(Tournament, tp.tournament_id)
        if t and getattr(t, "club_id", None) not in banned_clubs:
            tournaments_data.append({
                "id": t.id,
                "name": getattr(t, "name", getattr(t, "title", "")),
                "system": getattr(t, "system", None),
                "status": getattr(t, "status", "Registration"),
                "club_id": getattr(t, "club_id", None),
                "start_time": t.start_time.isoformat() if getattr(t, "start_time", None) else None,
                "participant_status": getattr(tp, "status", "Registered"),
            })

    # 5. User's ELO Ratings & Rated Progression Chart per System
    raw_elos = (
        UserSystemElo.query.filter_by(user_id=user.id)
        .order_by(UserSystemElo.elo.desc(), UserSystemElo.matches_played.desc())
        .all()
    )
    elos_data = [
        {
            "system": elo.system,
            "elo": elo.elo,
            "games_played": elo.matches_played,
            "matches_played": elo.matches_played,
        }
        for elo in raw_elos
    ]

    # Collect completed rated matches (TournamentMatches + completed Games with scores)
    completed_t_matches = (
        TournamentMatch.query.filter(
            or_(
                TournamentMatch.player1_id == user.id,
                TournamentMatch.player2_id == user.id,
            ),
            TournamentMatch.status == MatchStatus.COMPLETED.value,
        )
        .order_by(TournamentMatch.id.asc())
        .all()
    )

    rated_events_by_sys: dict[str, list[dict]] = {}
    for tm in completed_t_matches:
        tour = db.session.get(Tournament, tm.tournament_id)
        if not tour or not tour.system:
            continue
        is_p1 = str(tm.player1_id) == str(user.id)
        my_score = (tm.score_player1 if is_p1 else tm.score_player2) or 0
        opp_score = (tm.score_player2 if is_p1 else tm.score_player1) or 0
        opp_user = (tm.player2 if is_p1 else tm.player1)
        opp_name = opp_user.display_name if opp_user else "BYE"
        if tm.winner_id is None:
            res_code = "draw"
        elif str(tm.winner_id) == str(user.id):
            res_code = "win"
        else:
            res_code = "loss"
        dt_iso = (
            tm.scheduled_at.isoformat()
            if getattr(tm, "scheduled_at", None)
            else (tour.start_date.isoformat() if getattr(tour, "start_date", None) else now.isoformat())
        )
        rated_events_by_sys.setdefault(tour.system, []).append({
            "date": dt_iso,
            "label": f"{tour.name} • R{tm.round_number}",
            "opponent_name": opp_name,
            "result": res_code,
            "my_score": int(my_score),
            "opp_score": int(opp_score),
            "score_label": f"{my_score}:{opp_score}",
            "source_kind": "tournament",
        })

    # NOTE: Only Organized Play (TournamentMatch) is ELO-rated to prevent casual multi-account boosting.
    elo_series = []
    for elo_row in raw_elos:
        sys_name = elo_row.system
        events = sorted(rated_events_by_sys.get(sys_name, []), key=lambda x: x["date"])
        if elo_row.matches_played <= 0 and not events:
            continue

        higher_count = UserSystemElo.query.filter(
            UserSystemElo.system == sys_name,
            UserSystemElo.elo > elo_row.elo,
        ).count()
        total_in_sys = UserSystemElo.query.filter_by(system=sys_name).count()

        history_points = [
            {
                "index": 0,
                "label": "Start",
                "date": user.created_at.isoformat() if user.created_at else now.isoformat(),
                "elo": 1500,
                "delta": 0,
                "opponent_name": "—",
                "result": "start",
                "score_label": "1500",
                "source_kind": "seed",
            }
        ]
        running_elo = 1500
        wins = 0
        losses = 0
        draws = 0

        if events:
            for idx, ev in enumerate(events, start=1):
                if ev["result"] == "win":
                    wins += 1
                    step_delta = 18
                elif ev["result"] == "loss":
                    losses += 1
                    step_delta = -16
                else:
                    draws += 1
                    step_delta = 0

                if idx == len(events):
                    step_delta = elo_row.elo - running_elo
                    running_elo = elo_row.elo
                else:
                    running_elo = max(100, running_elo + step_delta)

                history_points.append({
                    "index": idx,
                    "label": ev["label"],
                    "date": ev["date"],
                    "elo": running_elo,
                    "delta": step_delta,
                    "opponent_name": ev["opponent_name"],
                    "result": ev["result"],
                    "score_label": ev["score_label"],
                    "source_kind": ev["source_kind"],
                })
        else:
            # Synthesize progression steps from 1500 to current elo_row.elo across matches_played
            n_matches = max(1, min(10, int(elo_row.matches_played)))
            total_diff = elo_row.elo - 1500
            for idx in range(1, n_matches + 1):
                if idx == n_matches:
                    next_elo = elo_row.elo
                else:
                    next_elo = round(1500 + (total_diff * (idx / n_matches)) + ((1 if idx % 2 == 1 else -1) * 6))
                step_delta = next_elo - running_elo
                running_elo = next_elo
                res_code = "win" if step_delta > 0 else ("loss" if step_delta < 0 else "draw")
                if res_code == "win":
                    wins += 1
                elif res_code == "loss":
                    losses += 1
                else:
                    draws += 1
                history_points.append({
                    "index": idx,
                    "label": f"Match #{idx}",
                    "date": (elo_row.updated_at or now).isoformat(),
                    "elo": running_elo,
                    "delta": step_delta,
                    "opponent_name": "Rated Match",
                    "result": res_code,
                    "score_label": f"{'+' if step_delta >= 0 else ''}{step_delta} ELO",
                    "source_kind": "rated",
                })

        peak_elo = max(pt["elo"] for pt in history_points)
        elo_series.append({
            "system": sys_name,
            "current_elo": elo_row.elo,
            "peak_elo": peak_elo,
            "matches_played": max(int(elo_row.matches_played), len(events)),
            "wins": wins,
            "losses": losses,
            "draws": draws,
            "rank": higher_count + 1,
            "total_players": max(1, total_in_sys),
            "history": history_points,
        })

    # 6. Pending Score Submissions (Matched Pickup Games & Open Tournament Matches)
    pending_score_submissions = []
    for g in user_games:
        if getattr(g, "club_id", None) in banned_clubs:
            continue
        if g.status in ("Matched", "Locked", "In Progress"):
            g_parts = g.participations.all()
            me_p = next((p for p in g_parts if str(p.user_id) == str(user.id)), None)
            opp_p = next((p for p in g_parts if str(p.user_id) != str(user.id)), None)
            if me_p and me_p.score is None and len(g_parts) >= 2:
                pending_score_submissions.append({
                    "id": g.id,
                    "kind": "pickup",
                    "system": g.system,
                    "title": f"{g.system} ({g.format_type})",
                    "opponent_name": opp_p.user.display_name if (opp_p and opp_p.user) else "Opponent",
                    "date": g.start_time.isoformat() if g.start_time else None,
                    "club_name": g.club.name if g.club else None,
                    "tournament_id": None,
                    "round_number": None,
                })

    open_t_matches = (
        TournamentMatch.query.filter(
            or_(
                TournamentMatch.player1_id == user.id,
                TournamentMatch.player2_id == user.id,
            ),
            TournamentMatch.status.in_(["Pending", "Disputed"]),
        )
        .order_by(TournamentMatch.round_number.desc())
        .all()
    )
    for tm in open_t_matches:
        is_p1 = str(tm.player1_id) == str(user.id)
        already_submitted = tm.p1_submitted if is_p1 else tm.p2_submitted
        if already_submitted and tm.status != "Disputed":
            continue
        tour = db.session.get(Tournament, tm.tournament_id)
        if not tour or getattr(tour, "club_id", None) in banned_clubs:
            continue
        opp_user = tm.player2 if is_p1 else tm.player1
        pending_score_submissions.append({
            "id": tm.id,
            "kind": "tournament",
            "system": tour.system,
            "title": f"{tour.name} • R{tm.round_number}",
            "opponent_name": opp_user.display_name if opp_user else "BYE",
            "date": (
                tm.hand_in_by.isoformat()
                if tm.hand_in_by
                else (tour.start_date.isoformat() if tour.start_date else None)
            ),
            "club_name": tour.club.name if tour.club else None,
            "tournament_id": tour.id,
            "round_number": tm.round_number,
        })

    # 7. Judge & DM Duties
    judge_rows = TournamentJudge.query.filter_by(user_id=user.id).all()
    judge_t_ids = list({j.tournament_id for j in judge_rows})
    judge_tournaments_payload = []
    judge_matches_payload = []
    if judge_t_ids:
        j_tournaments = (
            Tournament.query.filter(
                Tournament.id.in_(judge_t_ids),
                Tournament.status != TournamentStatus.COMPLETED.value,
            )
            .order_by(Tournament.start_date.asc())
            .all()
        )
        for jt in j_tournaments:
            open_m = TournamentMatch.query.filter(
                TournamentMatch.tournament_id == jt.id,
                TournamentMatch.status.in_(["Pending", "Disputed"]),
            ).all()
            disputed_m = [m for m in open_m if m.status == "Disputed"]
            judge_tournaments_payload.append({
                "id": jt.id,
                "name": jt.name,
                "system": jt.system,
                "status": jt.status,
                "start_date": jt.start_date.isoformat() if jt.start_date else None,
                "club_name": jt.club.name if jt.club else None,
                "open_matches_count": len(open_m),
                "disputed_matches_count": len(disputed_m),
            })
            for m in (disputed_m + [x for x in open_m if x.status != "Disputed"])[:6]:
                judge_matches_payload.append({
                    "id": m.id,
                    "tournament_id": jt.id,
                    "tournament_name": jt.name,
                    "round_number": m.round_number,
                    "player1_name": m.player1.display_name if m.player1 else "TBD",
                    "player2_name": m.player2.display_name if m.player2 else "BYE",
                    "status": m.status,
                })

    dm_campaigns = (
        Campaign.query.filter(
            or_(Campaign.dm_id == user.id, Campaign.created_by_id == user.id),
            Campaign.status != CampaignStatus.COMPLETED.value,
        )
        .order_by(Campaign.created_at.desc())
        .all()
    )
    dm_campaigns_payload = []
    for camp in dm_campaigns:
        next_sess = (
            CampaignSession.query.filter(
                CampaignSession.campaign_id == camp.id,
                CampaignSession.status != CampaignStatus.COMPLETED.value,
            )
            .order_by(CampaignSession.scheduled_at.asc().nullslast())
            .first()
        )
        dm_campaigns_payload.append({
            "id": camp.id,
            "title": getattr(camp, "name", getattr(camp, "title", "")),
            "system": camp.system,
            "category": camp.category,
            "club_name": camp.club.name if camp.club else None,
            "status": camp.status,
            "participants_count": CampaignParticipant.query.filter_by(campaign_id=camp.id).count(),
            "max_players": camp.max_players,
            "current_chapter": camp.current_chapter,
            "total_chapters": camp.total_chapters,
            "next_session_title": next_sess.title if next_sess else None,
            "next_session_at": (
                next_sess.scheduled_at.isoformat()
                if next_sess and next_sess.scheduled_at
                else None
            ),
        })

    # 8. Earned Badges (Milestone & Role Badges; expanded further on game result submission)
    total_rated_matches = sum(s["matches_played"] for s in elo_series)
    highest_elo = max((s["current_elo"] for s in elo_series), default=1500)
    badges_payload = [
        {
            "id": "badge-first-blood",
            "code": "first_blood",
            "tier": "bronze",
            "icon": "swords",
            "earned": total_rated_matches >= 1,
            "progress_label": f"{min(1, total_rated_matches)} / 1",
        },
        {
            "id": "badge-veteran",
            "code": "veteran_commander",
            "tier": "silver",
            "icon": "shield",
            "earned": total_rated_matches >= 5,
            "progress_label": f"{min(5, total_rated_matches)} / 5",
        },
        {
            "id": "badge-elo-climber",
            "code": "elo_climber",
            "tier": "gold",
            "icon": "crown",
            "earned": highest_elo >= 1550,
            "progress_label": f"{highest_elo} / 1550 ELO",
        },
        {
            "id": "badge-multi-system",
            "code": "multi_system",
            "tier": "cyan",
            "icon": "flame",
            "earned": len(elo_series) >= 2,
            "progress_label": f"{len(elo_series)} / 2",
        },
        {
            "id": "badge-tournament",
            "code": "tournament_contender",
            "tier": "silver",
            "icon": "trophy",
            "earned": len(tournaments_data) >= 1,
            "progress_label": f"{min(1, len(tournaments_data))} / 1",
        },
        {
            "id": "badge-judge",
            "code": "arbiter_of_law",
            "tier": "gold",
            "icon": "gavel",
            "earned": len(judge_rows) >= 1,
            "progress_label": f"{min(1, len(judge_rows))} / 1",
        },
        {
            "id": "badge-dm",
            "code": "loremaster_dm",
            "tier": "cyan",
            "icon": "compass",
            "earned": len(dm_campaigns_payload) >= 1,
            "progress_label": f"{min(1, len(dm_campaigns_payload))} / 1",
        },
        {
            "id": "badge-armory",
            "code": "armory_architect",
            "tier": "bronze",
            "icon": "shield",
            "earned": len(lists_data) >= 1,
            "progress_label": f"{min(1, len(lists_data))} / 1",
        },
    ]

    # Append earned persistent UserAchievements (e.g., Club/Store League Season Champion trophies)
    from models import UserAchievement
    from services.leagues import process_expired_leagues

    process_expired_leagues()
    earned_achievements = (
        UserAchievement.query.filter_by(user_id=user.id)
        .order_by(UserAchievement.awarded_at.desc())
        .all()
    )
    for ach in earned_achievements:
        badges_payload.append({
            "id": f"ach-{ach.id}",
            "code": ach.code,
            "tier": ach.tier or "gold",
            "icon": ach.icon or "crown",
            "earned": True,
            "custom_title": ach.title,
            "custom_description": ach.description or "",
            "progress_label": ach.awarded_at.strftime("%d.%m.%Y") if ach.awarded_at else "",
        })

    # 9. Table Reservations
    raw_reservations = (
        ClubTableReservation.query.filter_by(user_id=user.id)
        .order_by(ClubTableReservation.start_time.asc())
        .all()
    )
    reservations_payload = [
        {
            "id": r.id,
            "club_id": r.club_id,
            "club_name": r.club.name if r.club else "",
            "club_slug": r.club.slug if r.club else "",
            "table_id": r.table_id,
            "table_name": r.table.name if r.table else "",
            "system": r.system,
            "start_time": r.start_time.isoformat() if r.start_time else None,
            "end_time": r.end_time.isoformat() if r.end_time else None,
            "status": r.status,
            "note": r.note,
            "opening_hours_on_request": bool(
                r.club and getattr(r.club, "opening_hours_on_request", False)
            ),
        }
        for r in raw_reservations
        if r.club_id not in banned_clubs
    ]

    # 10. Showcase Pictures
    raw_pics = _as_list(getattr(user, "showcase_pictures", None))
    showcase_data = [
        {
            "id": pic.id,
            "title": getattr(pic, "title", None),
            "s3_key": getattr(pic, "s3_key", getattr(pic, "image_url", None)),
            "url": getattr(pic, "url", getattr(pic, "image_url", None)),
            "created_at": pic.created_at.isoformat() if getattr(pic, "created_at", None) else None,
        }
        for pic in raw_pics
    ]

    return jsonify({
        "user": {
            "id": user.id,
            "display_name": user.display_name,
            "email": user.email,
            "discord_id": getattr(user, "discord_id", None),
            "discord_account": getattr(user, "discord_account", None),
            "discord_avatar": getattr(user, "discord_avatar", None),
            "is_app_admin": bool(getattr(user, "is_app_admin", False)),
            "is_salesman": bool(getattr(user, "is_salesman", False)),
            "created_at": user.created_at.isoformat() if getattr(user, "created_at", None) else None,
        },
        "club_roles": get_user_club_roles(user.id),
        "events": events_data,
        "army_lists": lists_data,
        "games": games_data,
        "tournaments": tournaments_data,
        "elos": elos_data,
        "elo_series": elo_series,
        "pending_score_submissions": pending_score_submissions,
        "table_reservations": reservations_payload,
        "duties": {
            "judge_tournaments": judge_tournaments_payload,
            "judge_action_matches": judge_matches_payload,
            "dm_campaigns": dm_campaigns_payload,
        },
        "badges": badges_payload,
        "showcase_pictures": showcase_data,
    }), 200


@account_bp.route("/api/account/me", methods=["GET"])
@jwt_required()
def get_current_account_profile():
    """Returns the authenticated user's profile, SeaweedFS avatar_url, bio, city, and club roles."""
    _ensure_user_profile_columns()
    user_id = get_jwt_identity()
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"msg": "Benutzer nicht gefunden."}), 404

    claims = get_jwt()
    return jsonify({
        "user": _serialize_user(user),
        "mfa_verified": bool(claims.get("mfa_verified", False)),
        "club_roles": get_user_club_roles(str(user.id)),
    }), 200


@account_bp.route("/api/account/profile", methods=["PUT"])
@jwt_required()
def update_account_profile():
    """Updates username (or display_name), real_name, age, city_or_zip, and bio."""
    _ensure_user_profile_columns()
    user_id = get_jwt_identity()
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"msg": "Benutzer nicht gefunden."}), 404

    data = request.get_json() or {}
    new_username = (data.get("username") or data.get("display_name") or "").strip()
    real_name = (data.get("real_name") or "").strip()[:80]
    city_or_zip = (data.get("city_or_zip") or "").strip()[:100]
    bio = (data.get("bio") or "").strip()[:300]
    raw_age = data.get("age")

    if not new_username:
        return jsonify({"msg": "Benutzername darf nicht leer sein."}), 400

    if len(new_username) < 2 or len(new_username) > 50:
        return jsonify({"msg": "Benutzername muss zwischen 2 und 50 Zeichen lang sein."}), 400

    # Check if another user already owns this display_name
    existing = User.query.filter(func.lower(User.display_name) == new_username.lower()).first()
    if existing and str(existing.id) != str(user.id):
        return jsonify({"msg": "Dieser Benutzername ist bereits vergeben."}), 409

    parsed_age = None
    if raw_age not in (None, ""):
        try:
            parsed_age = int(raw_age)
            if parsed_age < 6 or parsed_age > 120:
                return jsonify({"msg": "Bitte gib ein gültiges Alter zwischen 6 und 120 ein."}), 400
        except (ValueError, TypeError):
            return jsonify({"msg": "Alter muss eine Zahl sein."}), 400

    user.display_name = new_username

    if "discord_account" in data:
        new_discord = (data.get("discord_account") or "").strip()
        user.discord_account = new_discord or None

    if hasattr(user, "real_name"):
        user.real_name = real_name or None
    if hasattr(user, "age"):
        user.age = parsed_age
    if hasattr(user, "city_or_zip"):
        user.city_or_zip = city_or_zip or None
    if hasattr(user, "bio"):
        user.bio = bio or None

    try:
        table_name = getattr(User, "__tablename__", "users")
        db.session.execute(
            text(
                f'UPDATE "{table_name}" '
                "SET display_name = :dn, real_name = :rn, age = :age, city_or_zip = :cz, bio = :bio "
                "WHERE id = :uid"
            ),
            {
                "dn": new_username,
                "rn": real_name or None,
                "age": parsed_age,
                "cz": city_or_zip or None,
                "bio": bio or None,
                "uid": user.id,
            },
        )
        db.session.commit()
        db.session.refresh(user)
    except IntegrityError:
        db.session.rollback()
        return jsonify({"msg": "Dieser Benutzername ist bereits vergeben."}), 409
    except Exception as e:
        db.session.rollback()
        log(f"ERROR [Account]: Failed to update profile for user {user.id}: {e}")
        return jsonify({"msg": "Fehler beim Speichern des Profils."}), 500

    serialized = _serialize_user(user)
    serialized["real_name"] = real_name
    serialized["age"] = parsed_age
    serialized["city_or_zip"] = city_or_zip
    serialized["bio"] = bio

    return jsonify({
        "msg": "Profil erfolgreich gespeichert!",
        "user": serialized,
    }), 200


@account_bp.route("/api/account/avatar", methods=["POST"])
@limiter.limit("10 per minute")
@jwt_required()
def upload_custom_avatar():
    """Uploads a custom profile picture to SeaweedFS S3 and updates user.avatar_url."""
    user_id = get_jwt_identity()
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"msg": "Benutzer nicht gefunden."}), 404

    if "file" not in request.files:
        return jsonify({"msg": "Keine Bilddatei übermittelt."}), 400

    file = request.files["file"]
    content_type = (file.mimetype or "").lower()
    if content_type not in ALLOWED_IMAGE_MIMES:
        return jsonify({"msg": "Nur PNG, JPG, WEBP oder GIF erlaubt."}), 400

    ext = ALLOWED_IMAGE_MIMES[content_type]
    token_hex = secrets.token_hex(6)
    object_key = f"avatars/custom/{user.id}/{token_hex}.{ext}"

    s3_url, upload_err = upload_stream_to_s3(
        file.stream, object_key, content_type=content_type, max_bytes=5 * 1024 * 1024
    )
    if upload_err == "too_large":
        return jsonify({"msg": "Bild darf maximal 5 MB groß sein."}), 400
    if not s3_url:
        return jsonify({"msg": "S3-Upload fehlgeschlagen."}), 500

    user.avatar_url = s3_url
    db.session.commit()

    return jsonify({
        "msg": "Profilbild erfolgreich aktualisiert!",
        "avatar_url": user.avatar_url,
        "user": _serialize_user(user),
    }), 200


@account_bp.route("/api/account/password", methods=["PUT"])
@jwt_required()
def change_account_password():
    user_id = get_jwt_identity()
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"msg": "Benutzer nicht gefunden."}), 404

    data = request.get_json() or {}
    current_pw = data.get("current_password") or ""
    new_pw = data.get("new_password") or ""

    if len(new_pw) < 6:
        return jsonify({"msg": "Das neue Passwort muss mindestens 6 Zeichen lang sein."}), 400

    if user.password_hash and not check_password_hash(user.password_hash, current_pw):
        return jsonify({"msg": "Aktuelles Passwort ist falsch."}), 401

    user.password_hash = generate_password_hash(new_pw)
    db.session.commit()
    return jsonify({"msg": "Passwort erfolgreich geändert!"}), 200


@account_bp.route("/api/dashboard/hub", methods=["GET"])
@jwt_required()
def get_dashboard_hub():
    """Returns role-tailored dashboard data for Player, Club Owner/Manager, Employee, Judge, and DM tabs."""
    user_id = get_jwt_identity()
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"msg": "Benutzer nicht gefunden."}), 404

    now = datetime.utcnow()
    banned_clubs = get_banned_club_ids(user.id)

    # ------------------------------------------------------------------
    # 1. PLAYER TAB: ELO per system (+ global rank), upcoming games, tournaments & campaigns
    # ------------------------------------------------------------------
    user_elos = (
        UserSystemElo.query.filter_by(user_id=user.id)
        .order_by(UserSystemElo.elo.desc(), UserSystemElo.matches_played.desc())
        .all()
    )
    elos_payload = []
    for ue in user_elos:
        higher_count = (
            UserSystemElo.query.filter(
                UserSystemElo.system == ue.system,
                UserSystemElo.elo > ue.elo,
            ).count()
        )
        total_players = UserSystemElo.query.filter_by(system=ue.system).count()
        elos_payload.append({
            "system": ue.system,
            "elo": ue.elo,
            "matches_played": ue.matches_played,
            "rank": higher_count + 1,
            "total_players": total_players,
        })

    participations = GamePlayer.query.filter_by(user_id=user.id).all()
    player_game_ids = {p.game_id for p in participations}
    for cg in Game.query.filter_by(created_by_id=user.id).all():
        player_game_ids.add(cg.id)

    upcoming_player_games = (
        Game.query.filter(
            Game.id.in_(player_game_ids),
            Game.start_time >= now - timedelta(hours=2),
        )
        .order_by(Game.start_time.asc())
        .limit(12)
        .all()
        if player_game_ids
        else []
    )
    club_cache: dict[str, Club | None] = {}

    def _get_club(cid: str | None) -> Club | None:
        if not cid:
            return None
        if cid not in club_cache:
            club_cache[cid] = db.session.get(Club, cid)
        return club_cache[cid]

    player_games_payload = []
    for g in upcoming_player_games:
        if g.club_id in banned_clubs:
            continue
        club = _get_club(g.club_id)
        player_games_payload.append({
            "id": g.id,
            "system": g.system,
            "format_type": g.format_type,
            "points": g.points,
            "status": g.status,
            "is_virtual": bool(g.is_virtual),
            "club_name": club.name if club else None,
            "start_time": g.start_time.isoformat() if g.start_time else None,
            "players": [
                {
                    "user_id": gp.user_id,
                    "display_name": gp.user.display_name if gp.user else "Player",
                }
                for gp in (g.participations or [])
            ],
        })

    t_parts = TournamentParticipant.query.filter_by(user_id=user.id).all()
    player_tournaments_payload = []
    for tp in t_parts:
        t = db.session.get(Tournament, tp.tournament_id)
        if not t or t.club_id in banned_clubs:
            continue
        if t.status == TournamentStatus.COMPLETED.value:
            continue
        club = _get_club(t.club_id)
        player_tournaments_payload.append({
            "id": t.id,
            "name": t.name,
            "system": t.system,
            "status": t.status,
            "start_date": t.start_date.isoformat() if t.start_date else None,
            "club_name": club.name if club else None,
        })
    player_tournaments_payload.sort(key=lambda x: x["start_date"] or "9999")

    c_parts = CampaignParticipant.query.filter_by(user_id=user.id).all()
    player_campaigns_payload = []
    for cp in c_parts:
        camp = db.session.get(Campaign, cp.campaign_id)
        if not camp or camp.club_id in banned_clubs or camp.status == CampaignStatus.COMPLETED.value:
            continue
        club = _get_club(camp.club_id)
        next_sess = (
            CampaignSession.query.filter(
                CampaignSession.campaign_id == camp.id,
                CampaignSession.status != CampaignStatus.COMPLETED.value,
            )
            .order_by(CampaignSession.scheduled_at.asc().nullslast())
            .first()
        )
        player_campaigns_payload.append({
            "id": camp.id,
            "title": camp.name,
            "system": camp.system,
            "category": camp.category,
            "status": camp.status,
            "current_chapter": camp.current_chapter,
            "total_chapters": camp.total_chapters,
            "club_name": club.name if club else None,
            "next_session_at": (
                next_sess.scheduled_at.isoformat()
                if next_sess and next_sess.scheduled_at
                else None
            ),
        })

    # ------------------------------------------------------------------
    # 2. CLUB OWNER / MANAGER TAB
    # ------------------------------------------------------------------
    club_roles = get_user_club_roles(user.id)
    managed_club_roles = [
        r for r in club_roles
        if r.get("is_owner") or r.get("is_keymaster") or r.get("can_manage_tournaments") or r.get("can_manage_events")
    ]
    clubs_payload = []
    for role in managed_club_roles:
        cid = role["club_id"]
        club = _get_club(cid)
        if not club:
            continue

        scheduled_games = (
            Game.query.filter(
                Game.club_id == cid,
                Game.start_time >= now - timedelta(hours=2),
            )
            .order_by(Game.start_time.asc())
            .limit(10)
            .all()
        )
        upcoming_events = (
            Event.query.filter(
                Event.club_id == cid,
                Event.start_time >= now,
            )
            .order_by(Event.start_time.asc())
            .limit(8)
            .all()
        )
        upcoming_tournaments = (
            Tournament.query.filter(
                Tournament.club_id == cid,
                Tournament.status != TournamentStatus.COMPLETED.value,
            )
            .order_by(Tournament.start_date.asc())
            .limit(8)
            .all()
        )
        members_count = ClubMember.query.filter_by(club_id=cid, status="Approved").count()
        pending_members_count = ClubMember.query.filter_by(club_id=cid, status="Pending").count()
        pending_res_count = ClubTableReservation.query.filter_by(club_id=cid, status="Pending").count()
        recent_members = (
            ClubMember.query.filter_by(club_id=cid)
            .order_by(ClubMember.created_at.desc())
            .limit(6)
            .all()
        )

        clubs_payload.append({
            "id": club.id,
            "name": club.name,
            "slug": club.slug,
            "role_label": "Owner" if role.get("is_owner") else ("Keymaster" if role.get("is_keymaster") else role.get("role_title", "Staff")),
            "members_count": members_count,
            "pending_members_count": pending_members_count,
            "pending_reservations_count": pending_res_count,
            "scheduled_games": [
                {
                    "id": g.id,
                    "system": g.system,
                    "format_type": g.format_type,
                    "status": g.status,
                    "start_time": g.start_time.isoformat() if g.start_time else None,
                    "players": [
                        gp.user.display_name
                        for gp in (g.participations or [])
                        if gp.user
                    ],
                }
                for g in scheduled_games
            ],
            "upcoming_events": [
                {
                    "id": ev.id,
                    "title": ev.title,
                    "start_time": ev.start_time.isoformat() if ev.start_time else None,
                    "attendees_count": ev.attendees.count() if hasattr(ev.attendees, "count") else len(ev.attendees or []),
                }
                for ev in upcoming_events
            ],
            "upcoming_tournaments": [
                {
                    "id": tr.id,
                    "name": tr.name,
                    "system": tr.system,
                    "status": tr.status,
                    "start_date": tr.start_date.isoformat() if tr.start_date else None,
                    "participants_count": TournamentParticipant.query.filter_by(tournament_id=tr.id).count(),
                    "max_players": tr.max_players,
                }
                for tr in upcoming_tournaments
            ],
            "recent_members": [
                {
                    "id": cm.id,
                    "display_name": cm.user.display_name if cm.user else "Player",
                    "status": cm.status,
                    "created_at": cm.created_at.isoformat() if cm.created_at else None,
                }
                for cm in recent_members
            ],
        })

    # ------------------------------------------------------------------
    # 3. EMPLOYEE / SHIFTS TAB
    # ------------------------------------------------------------------
    employments = ClubEmployee.query.filter_by(user_id=user.id).all()
    emp_ids = [e.id for e in employments]
    upcoming_shifts = (
        ClubEmployeeShift.query.filter(
            ClubEmployeeShift.employee_id.in_(emp_ids),
            ClubEmployeeShift.end_time >= now,
        )
        .order_by(ClubEmployeeShift.start_time.asc())
        .limit(15)
        .all()
        if emp_ids
        else []
    )
    # Current week hours (Monday 00:00 -> next Monday 00:00)
    week_start = (now - timedelta(days=now.weekday())).replace(hour=0, minute=0, second=0, microsecond=0)
    week_end = week_start + timedelta(days=7)
    week_shifts = (
        ClubEmployeeShift.query.filter(
            ClubEmployeeShift.employee_id.in_(emp_ids),
            ClubEmployeeShift.start_time >= week_start,
            ClubEmployeeShift.start_time < week_end,
        ).all()
        if emp_ids
        else []
    )
    hours_this_week = round(
        sum(
            max(0.0, (s.end_time - s.start_time).total_seconds() / 3600.0)
            for s in week_shifts
            if s.start_time and s.end_time
        ),
        1,
    )
    shifts_payload = {
        "employments": [
            {
                "club_id": e.club_id,
                "club_name": (_get_club(e.club_id).name if _get_club(e.club_id) else "Store"),
                "role_title": e.role_title,
                "weekly_hours": e.weekly_hours,
            }
            for e in employments
        ],
        "hours_this_week": hours_this_week,
        "upcoming_shifts": [
            {
                "id": s.id,
                "club_id": s.club_id,
                "club_name": (_get_club(s.club_id).name if _get_club(s.club_id) else "Store"),
                "start_time": s.start_time.isoformat() if s.start_time else None,
                "end_time": s.end_time.isoformat() if s.end_time else None,
                "note": s.note,
                "duration_hours": round(
                    max(0.0, (s.end_time - s.start_time).total_seconds() / 3600.0), 1
                )
                if s.start_time and s.end_time
                else 0.0,
            }
            for s in upcoming_shifts
        ],
    }

    # ------------------------------------------------------------------
    # 4. JUDGE TAB
    # ------------------------------------------------------------------
    judge_roles = TournamentJudge.query.filter_by(user_id=user.id).all()
    judge_tournaments_payload = []
    judge_matches_payload = []
    for jr in judge_roles:
        tr = db.session.get(Tournament, jr.tournament_id)
        if not tr or tr.status == TournamentStatus.COMPLETED.value:
            continue
        club = _get_club(tr.club_id)
        all_matches = TournamentMatch.query.filter_by(tournament_id=tr.id).all()
        open_matches = [m for m in all_matches if m.status != MatchStatus.COMPLETED.value]
        disputed_matches = [m for m in all_matches if m.status == "Disputed"]
        judge_tournaments_payload.append({
            "id": tr.id,
            "name": tr.name,
            "system": tr.system,
            "club_name": club.name if club else None,
            "status": tr.status,
            "role_label": jr.role_label,
            "start_date": tr.start_date.isoformat() if tr.start_date else None,
            "open_matches_count": len(open_matches),
            "disputed_matches_count": len(disputed_matches),
        })
        for m in open_matches[:8]:
            p1 = db.session.get(User, m.player1_id) if m.player1_id else None
            p2 = db.session.get(User, m.player2_id) if m.player2_id else None
            judge_matches_payload.append({
                "id": m.id,
                "tournament_id": tr.id,
                "tournament_name": tr.name,
                "round_number": m.round_number,
                "player1_name": p1.display_name if p1 else "TBD",
                "player2_name": p2.display_name if p2 else "BYE",
                "status": m.status,
                "hand_in_by": m.hand_in_by.isoformat() if getattr(m, "hand_in_by", None) else None,
            })

    # ------------------------------------------------------------------
    # 5. DM TAB
    # ------------------------------------------------------------------
    dm_campaigns = (
        Campaign.query.filter(
            Campaign.dm_id == user.id,
            Campaign.status != CampaignStatus.COMPLETED.value,
        )
        .order_by(Campaign.created_at.desc())
        .all()
    )
    dm_campaigns_payload = []
    for camp in dm_campaigns:
        club = _get_club(camp.club_id)
        next_sess = (
            CampaignSession.query.filter(
                CampaignSession.campaign_id == camp.id,
                CampaignSession.status != CampaignStatus.COMPLETED.value,
            )
            .order_by(CampaignSession.scheduled_at.asc().nullslast())
            .first()
        )
        dm_campaigns_payload.append({
            "id": camp.id,
            "title": camp.name,
            "system": camp.system,
            "category": camp.category,
            "club_name": club.name if club else None,
            "status": camp.status,
            "participants_count": CampaignParticipant.query.filter_by(campaign_id=camp.id).count(),
            "max_players": camp.max_players,
            "current_chapter": camp.current_chapter,
            "total_chapters": camp.total_chapters,
            "next_session_title": next_sess.title if next_sess else None,
            "next_session_at": (
                next_sess.scheduled_at.isoformat()
                if next_sess and next_sess.scheduled_at
                else None
            ),
        })

    return jsonify({
        "roles": {
            "is_club_manager": len(clubs_payload) > 0,
            "is_employee": len(employments) > 0,
            "is_judge": len(judge_tournaments_payload) > 0,
            "is_dm": len(dm_campaigns_payload) > 0,
        },
        "player": {
            "elos": elos_payload,
            "upcoming_games": player_games_payload,
            "upcoming_tournaments": player_tournaments_payload,
            "campaigns": player_campaigns_payload,
        },
        "clubs": clubs_payload,
        "shifts": shifts_payload,
        "judge": {
            "tournaments": judge_tournaments_payload,
            "action_matches": judge_matches_payload,
        },
        "dm": {
            "campaigns": dm_campaigns_payload,
        },
    }), 200


@account_bp.route("/api/leaderboards", methods=["GET"])
def get_global_leaderboards():
    """Returns global per-system ELO leaderboards and the current user's standing."""
    viewer_id = get_optional_jwt_user_id()
    requested_system = (request.args.get("system") or "").strip()
    try:
        limit = max(5, min(100, int(request.args.get("limit", 50))))
    except ValueError:
        limit = 50

    system_rows = (
        db.session.query(
            UserSystemElo.system,
            func.count(UserSystemElo.id).label("players_count"),
        )
        .group_by(UserSystemElo.system)
        .order_by(func.count(UserSystemElo.id).desc(), UserSystemElo.system.asc())
        .all()
    )
    systems = [
        {"name": row.system, "players_count": int(row.players_count)}
        for row in system_rows
        if row.system
    ]

    if not systems:
        return jsonify({
            "systems": [],
            "selected_system": None,
            "entries": [],
            "my_entry": None,
        }), 200

    system_names = [s["name"] for s in systems]
    selected_system = (
        requested_system
        if requested_system in system_names
        else system_names[0]
    )

    top_rows = (
        db.session.query(UserSystemElo, User)
        .join(User, User.id == UserSystemElo.user_id)
        .filter(UserSystemElo.system == selected_system)
        .order_by(
            UserSystemElo.elo.desc(),
            UserSystemElo.matches_played.desc(),
            User.display_name.asc(),
        )
        .limit(limit)
        .all()
    )

    entries = []
    my_entry = None
    for idx, (elo_row, u) in enumerate(top_rows, start=1):
        is_me = bool(viewer_id and str(u.id) == str(viewer_id))
        item = {
            "rank": idx,
            "user_id": u.id,
            "display_name": u.display_name,
            "avatar_url": u.avatar_url,
            "elo": elo_row.elo,
            "matches_played": elo_row.matches_played,
            "is_me": is_me,
        }
        entries.append(item)
        if is_me:
            my_entry = item

    if viewer_id and my_entry is None:
        own_row = UserSystemElo.query.filter_by(
            user_id=viewer_id, system=selected_system
        ).first()
        if own_row:
            own_user = db.session.get(User, viewer_id)
            higher = UserSystemElo.query.filter(
                UserSystemElo.system == selected_system,
                UserSystemElo.elo > own_row.elo,
            ).count()
            my_entry = {
                "rank": higher + 1,
                "user_id": viewer_id,
                "display_name": own_user.display_name if own_user else "You",
                "avatar_url": own_user.avatar_url if own_user else None,
                "elo": own_row.elo,
                "matches_played": own_row.matches_played,
                "is_me": True,
            }

    return jsonify({
        "systems": systems,
        "selected_system": selected_system,
        "entries": entries,
        "my_entry": my_entry,
    }), 200
