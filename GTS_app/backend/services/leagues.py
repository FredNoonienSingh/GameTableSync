"""Club & Store seasonal leagues: pickup game aggregation, ELO impact, weighted scoring & winner achievements."""

from __future__ import annotations

import math
from datetime import datetime, timedelta
from typing import Any

from extensions import db
from models import (
    Club,
    Game,
    GameFormat,
    GamePlayer,
    GameStatus,
    League,
    LeagueGame,
    LeagueParticipant,
    LeagueStatus,
    User,
    UserAchievement,
)


def compute_league_score(
    *,
    wins: int,
    draws: int,
    losses: int,
    games_played: int,
    min_games_for_full_weight: int = 5,
) -> float:
    """
    Activity-weighted league score accounting for both win rate AND volume of games played.
    Prevents 1-0 players from camping #1 over active players while still rewarding strong win rates.
    """
    if games_played <= 0:
        return 0.0
    k = max(1, int(min_games_for_full_weight or 5))
    adjusted_perf = 100.0 * ((wins + 0.5 * draws) / (games_played + k))
    volume_points = (wins * 3.0) + (draws * 1.0) + (games_played * 0.5)
    return round(adjusted_perf + volume_points, 2)


def _league_matches_system(league: League, game_system: str | None) -> bool:
    lsys = (league.system or "").strip().lower()
    if not lsys or lsys in ("all", "*", "alle"):
        return True
    gsys = (game_system or "").strip().lower()
    return bool(gsys and lsys == gsys)


def _league_is_running_at(league: League, when: datetime) -> bool:
    if league.status != LeagueStatus.ACTIVE.value:
        return False
    if league.starts_at and when < league.starts_at:
        return False
    if league.ends_at and when > league.ends_at:
        return False
    return True


def _ensure_participant(league_id: str, user_id: str) -> LeagueParticipant:
    existing = LeagueParticipant.query.filter_by(league_id=league_id, user_id=user_id).first()
    if existing:
        return existing
    row = LeagueParticipant(league_id=league_id, user_id=user_id)
    db.session.add(row)
    db.session.flush()
    return row


def _ensure_league_game_link(league_id: str, game_id: str, reason: str) -> LeagueGame:
    existing = LeagueGame.query.filter_by(league_id=league_id, game_id=game_id).first()
    if existing:
        return existing
    link = LeagueGame(league_id=league_id, game_id=game_id, linked_reason=reason)
    db.session.add(link)
    db.session.flush()
    return link


def sync_game_league_associations(game: Game) -> list[League]:
    """
    Associates a pickup game with eligible running leagues:
    1) If game.club_id is set: links to all running matching leagues of that club
       (auto-enrolling participants if auto_enroll_club_games is enabled, else requiring all players enrolled).
    2) Otherwise (game.club_id is None — e.g. virtual games on clubs that disallow virtual club association
       or standalone pickup games): links to ALL running matching leagues across the platform
       whose participant roster includes ALL players in the match.
    """
    participants = game.participations.all()
    participant_ids = {str(p.user_id) for p in participants if p.user_id}
    if len(participant_ids) < 2:
        return []

    ref_time = game.start_time or datetime.utcnow()
    linked_leagues: list[League] = []

    if game.club_id:
        club_leagues = League.query.filter_by(
            club_id=game.club_id, status=LeagueStatus.ACTIVE.value
        ).all()
        for league in club_leagues:
            if not _league_is_running_at(league, ref_time):
                continue
            if not _league_matches_system(league, game.system):
                continue

            if league.auto_enroll_club_games:
                for uid in participant_ids:
                    _ensure_participant(league.id, uid)
                _ensure_league_game_link(league.id, game.id, "club_match")
                linked_leagues.append(league)
            else:
                enrolled_ids = {
                    str(r.user_id)
                    for r in LeagueParticipant.query.filter_by(league_id=league.id)
                    .with_entities(LeagueParticipant.user_id)
                    .all()
                }
                if participant_ids.issubset(enrolled_ids):
                    _ensure_league_game_link(league.id, game.id, "club_match")
                    linked_leagues.append(league)
    else:
        active_leagues = League.query.filter_by(status=LeagueStatus.ACTIVE.value).all()
        for league in active_leagues:
            if not _league_is_running_at(league, ref_time):
                continue
            if not _league_matches_system(league, game.system):
                continue

            enrolled_ids = {
                str(r.user_id)
                for r in LeagueParticipant.query.filter_by(league_id=league.id)
                .with_entities(LeagueParticipant.user_id)
                .all()
            }
            if participant_ids.issubset(enrolled_ids):
                _ensure_league_game_link(league.id, game.id, "player_overlap")
                linked_leagues.append(league)

    return linked_leagues


def apply_pickup_game_elo(game: Game) -> list[dict[str, Any]]:
    """
    Applies system ELO updates once for a completed, scored pickup game (1v1 or 2v2).
    """
    if getattr(game, "elo_processed", False):
        return []

    parts = [p for p in game.participations.all() if p.user is not None]
    if len(parts) < 2 or any(p.score is None for p in parts):
        return []

    changes: list[dict[str, Any]] = []
    system = game.system or "Warhammer 40k"

    # 1v1 standard match
    if len(parts) == 2:
        p1, p2 = parts[0], parts[1]
        old1 = p1.user.get_elo_for_system(system)
        old2 = p2.user.get_elo_for_system(system)
        new1, new2 = User.update_system_elos(p1.user, p2.user, system, int(p1.score), int(p2.score))
        changes.append({"user_id": p1.user_id, "old_elo": old1, "new_elo": new1, "delta": new1 - old1})
        changes.append({"user_id": p2.user_id, "old_elo": old2, "new_elo": new2, "delta": new2 - old2})
        game.elo_processed = True
        return changes

    # 2v2 / Team match
    teams: dict[str, list[GamePlayer]] = {}
    for idx, p in enumerate(parts):
        t_key = p.team or (f"Team {1 if idx % 2 == 0 else 2}")
        teams.setdefault(t_key, []).append(p)

    if len(teams) == 2:
        t_keys = list(teams.keys())
        team_a = teams[t_keys[0]]
        team_b = teams[t_keys[1]]
        score_a = sum(int(p.score or 0) for p in team_a)
        score_b = sum(int(p.score or 0) for p in team_b)
        avg_a = sum(p.user.get_elo_for_system(system) for p in team_a) / max(1, len(team_a))
        avg_b = sum(p.user.get_elo_for_system(system) for p in team_b) / max(1, len(team_b))

        s_a = 1.0 if score_a > score_b else (0.0 if score_a < score_b else 0.5)
        s_b = 1.0 - s_a
        e_a = 1.0 / (1.0 + math.pow(10.0, (avg_b - avg_a) / 400.0))
        e_b = 1.0 - e_a

        for p in team_a:
            entry = p.user.get_or_create_system_elo(system)
            old_r = entry.elo
            k_val = 40 if entry.matches_played < 10 else 32
            delta = round(k_val * (s_a - e_a))
            entry.elo = max(100, old_r + delta)
            entry.matches_played += 1
            changes.append({"user_id": p.user_id, "old_elo": old_r, "new_elo": entry.elo, "delta": entry.elo - old_r})

        for p in team_b:
            entry = p.user.get_or_create_system_elo(system)
            old_r = entry.elo
            k_val = 40 if entry.matches_played < 10 else 32
            delta = round(k_val * (s_b - e_b))
            entry.elo = max(100, old_r + delta)
            entry.matches_played += 1
            changes.append({"user_id": p.user_id, "old_elo": old_r, "new_elo": entry.elo, "delta": entry.elo - old_r})

        game.elo_processed = True
        return changes

    return []


def _extract_game_outcomes(game: Game) -> list[tuple[str, str, int, int]]:
    """
    Returns [(user_id, 'win'|'draw'|'loss', points_for, points_against), ...] for a completed scored game.
    """
    parts = [p for p in game.participations.all() if p.user_id and p.score is not None]
    if len(parts) < 2:
        return []

    if len(parts) == 2:
        p1, p2 = parts[0], parts[1]
        s1, s2 = int(p1.score), int(p2.score)
        if s1 > s2:
            return [(p1.user_id, "win", s1, s2), (p2.user_id, "loss", s2, s1)]
        if s2 > s1:
            return [(p1.user_id, "loss", s1, s2), (p2.user_id, "win", s2, s1)]
        return [(p1.user_id, "draw", s1, s2), (p2.user_id, "draw", s2, s1)]

    # 2v2 / Team or FFA
    if game.format_type == GameFormat.TWO_VS_TWO.value:
        teams: dict[str, list[GamePlayer]] = {}
        for idx, p in enumerate(parts):
            t_key = p.team or (f"Team {1 if idx % 2 == 0 else 2}")
            teams.setdefault(t_key, []).append(p)
        if len(teams) == 2:
            t_keys = list(teams.keys())
            ta, tb = teams[t_keys[0]], teams[t_keys[1]]
            sa = sum(int(p.score or 0) for p in ta)
            sb = sum(int(p.score or 0) for p in tb)
            out_a = "win" if sa > sb else ("loss" if sa < sb else "draw")
            out_b = "win" if sb > sa else ("loss" if sb < sa else "draw")
            res = [(p.user_id, out_a, sa, sb) for p in ta]
            res.extend((p.user_id, out_b, sb, sa) for p in tb)
            return res

    max_score = max(int(p.score) for p in parts)
    winners = [p for p in parts if int(p.score) == max_score]
    avg_other = sum(int(p.score) for p in parts) / len(parts)
    results = []
    for p in parts:
        sc = int(p.score)
        if sc == max_score:
            outcome = "draw" if len(winners) > 1 else "win"
        else:
            outcome = "loss"
        results.append((p.user_id, outcome, sc, round(avg_other)))
    return results


def recalculate_league_standings(league: League) -> list[dict[str, Any]]:
    """Recalculates all participant stats & activity-weighted league_score from linked completed games."""
    participants = {str(p.user_id): p for p in league.participants.all()}
    for p in participants.values():
        p.games_played = 0
        p.wins = 0
        p.draws = 0
        p.losses = 0
        p.points_scored = 0
        p.points_conceded = 0
        p.league_score = 0.0

    links = league.league_games.all()
    for link in links:
        game = link.game
        if not game or game.status != GameStatus.COMPLETED.value:
            continue
        outcomes = _extract_game_outcomes(game)
        for uid, outcome, pts_for, pts_against in outcomes:
            row = participants.get(str(uid))
            if not row:
                row = _ensure_participant(league.id, str(uid))
                participants[str(uid)] = row
            row.games_played += 1
            if outcome == "win":
                row.wins += 1
            elif outcome == "draw":
                row.draws += 1
            else:
                row.losses += 1
            row.points_scored += pts_for
            row.points_conceded += pts_against

    ranked_rows: list[tuple[LeagueParticipant, int]] = []
    elo_system = None if (league.system or "").strip().lower() in ("all", "*", "alle") else league.system

    for row in participants.values():
        row.league_score = compute_league_score(
            wins=row.wins,
            draws=row.draws,
            losses=row.losses,
            games_played=row.games_played,
            min_games_for_full_weight=league.min_games_for_full_weight,
        )
        cur_elo = (
            row.user.get_elo_for_system(elo_system)
            if (row.user and elo_system)
            else 1500
        )
        ranked_rows.append((row, cur_elo))

    ranked_rows.sort(
        key=lambda pair: (
            pair[0].league_score,
            pair[0].wins,
            pair[0].games_played,
            pair[0].points_scored - pair[0].points_conceded,
            pair[1],
            -(pair[0].joined_at.timestamp() if pair[0].joined_at else 0),
        ),
        reverse=True,
    )

    standings: list[dict[str, Any]] = []
    for idx, (row, cur_elo) in enumerate(ranked_rows, start=1):
        if league.status == LeagueStatus.COMPLETED.value:
            row.final_rank = idx
        u = row.user
        win_rate = (
            round(((row.wins + 0.5 * row.draws) / row.games_played) * 100.0, 1)
            if row.games_played > 0
            else 0.0
        )
        standings.append({
            "rank": idx,
            "user_id": row.user_id,
            "display_name": u.display_name if u else "Unknown",
            "games_played": row.games_played,
            "wins": row.wins,
            "draws": row.draws,
            "losses": row.losses,
            "win_rate": win_rate,
            "points_scored": row.points_scored,
            "points_conceded": row.points_conceded,
            "score_diff": row.points_scored - row.points_conceded,
            "league_score": row.league_score,
            "elo": cur_elo,
            "is_winner": bool(league.winner_user_id and str(league.winner_user_id) == str(row.user_id)),
        })

    return standings


def finalize_league(league: League) -> dict[str, Any]:
    """Closes a league season, freezes final ranks, and awards a permanent champion achievement."""
    now = datetime.utcnow()
    league.status = LeagueStatus.COMPLETED.value
    league.finalized_at = league.finalized_at or now
    standings = recalculate_league_standings(league)

    eligible = [s for s in standings if s["games_played"] > 0]
    winner_entry = eligible[0] if eligible else None
    achievement = None

    if winner_entry:
        league.winner_user_id = winner_entry["user_id"]
        existing_ach = UserAchievement.query.filter_by(
            user_id=winner_entry["user_id"],
            code="league_champion",
            league_id=league.id,
        ).first()
        if not existing_ach:
            club_name = league.club.name if league.club else "GameTableSync"
            ach = UserAchievement(
                user_id=winner_entry["user_id"],
                code="league_champion",
                title=f"{league.name} — Champion",
                description=(
                    f"{club_name} • {league.system} • "
                    f"{winner_entry['wins']}W/{winner_entry['draws']}D/{winner_entry['losses']}L "
                    f"({winner_entry['games_played']} Spiele · Score {winner_entry['league_score']})"
                ),
                tier="gold",
                icon="crown",
                club_id=league.club_id,
                league_id=league.id,
                meta={
                    "league_name": league.name,
                    "club_name": club_name,
                    "system": league.system,
                    "wins": winner_entry["wins"],
                    "draws": winner_entry["draws"],
                    "losses": winner_entry["losses"],
                    "games_played": winner_entry["games_played"],
                    "league_score": winner_entry["league_score"],
                    "ends_at": league.ends_at.isoformat() if league.ends_at else None,
                },
                awarded_at=now,
            )
            db.session.add(ach)
            db.session.flush()
            achievement = ach
        else:
            achievement = existing_ach

    db.session.commit()
    return {
        "league_id": league.id,
        "status": league.status,
        "winner": winner_entry,
        "achievement_id": achievement.id if achievement else None,
        "standings": standings,
    }


def process_expired_leagues() -> int:
    """Transitions Upcoming->Active when starts_at is reached, and auto-finalizes expired Active leagues."""
    now = datetime.utcnow()
    changed = 0

    upcoming = League.query.filter(
        League.status == LeagueStatus.UPCOMING.value,
        League.starts_at <= now,
    ).all()
    for lg in upcoming:
        lg.status = LeagueStatus.ACTIVE.value
        changed += 1
    if changed:
        db.session.commit()

    expired = League.query.filter(
        League.status == LeagueStatus.ACTIVE.value,
        League.ends_at <= now,
    ).all()
    for lg in expired:
        finalize_league(lg)
        changed += 1

    return changed


def serialize_league(
    league: League,
    *,
    viewer_user_id: str | None = None,
    include_standings: bool = True,
    include_recent_games: bool = False,
) -> dict[str, Any]:
    now = datetime.utcnow()
    standings = recalculate_league_standings(league) if include_standings else []

    total_seconds = max(1.0, (league.ends_at - league.starts_at).total_seconds()) if (league.starts_at and league.ends_at) else 1.0
    elapsed_seconds = max(0.0, (now - league.starts_at).total_seconds()) if league.starts_at else 0.0
    progress_percent = min(100, max(0, round((elapsed_seconds / total_seconds) * 100)))
    days_remaining = (
        max(0, math.ceil((league.ends_at - now).total_seconds() / 86400.0))
        if (league.ends_at and league.status != LeagueStatus.COMPLETED.value)
        else 0
    )

    is_enrolled = False
    if viewer_user_id:
        is_enrolled = bool(
            LeagueParticipant.query.filter_by(league_id=league.id, user_id=viewer_user_id).first()
        )

    completed_games_count = (
        LeagueGame.query.join(Game, LeagueGame.game_id == Game.id)
        .filter(LeagueGame.league_id == league.id, Game.status == GameStatus.COMPLETED.value)
        .count()
    )

    payload: dict[str, Any] = {
        "id": league.id,
        "club_id": league.club_id,
        "club_name": league.club.name if league.club else None,
        "club_slug": league.club.slug if league.club else None,
        "name": league.name,
        "system": league.system,
        "description": league.description,
        "status": league.status,
        "season_months": league.season_months,
        "starts_at": league.starts_at.isoformat() if league.starts_at else None,
        "ends_at": league.ends_at.isoformat() if league.ends_at else None,
        "min_games_for_full_weight": league.min_games_for_full_weight,
        "auto_enroll_club_games": bool(league.auto_enroll_club_games),
        "progress_percent": progress_percent,
        "days_remaining": days_remaining,
        "participants_count": league.participants.count(),
        "games_count": completed_games_count,
        "is_enrolled": is_enrolled,
        "winner_user_id": league.winner_user_id,
        "winner_name": league.winner.display_name if league.winner else None,
        "finalized_at": league.finalized_at.isoformat() if league.finalized_at else None,
        "standings": standings,
    }

    if include_recent_games:
        links = (
            LeagueGame.query.join(Game, LeagueGame.game_id == Game.id)
            .filter(LeagueGame.league_id == league.id)
            .order_by(Game.start_time.desc())
            .limit(20)
            .all()
        )
        recent = []
        for lk in links:
            g = lk.game
            if not g:
                continue
            recent.append({
                "id": g.id,
                "system": g.system,
                "status": g.status,
                "is_virtual": bool(g.is_virtual),
                "linked_reason": lk.linked_reason,
                "start_time": g.start_time.isoformat() if g.start_time else None,
                "players": [
                    {
                        "user_id": p.user_id,
                        "display_name": p.user.display_name if p.user else "Unknown",
                        "score": p.score,
                        "team": p.team,
                    }
                    for p in g.participations.all()
                ],
            })
        payload["recent_games"] = recent

    return payload
