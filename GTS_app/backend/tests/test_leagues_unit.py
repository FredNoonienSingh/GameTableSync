"""Unit tests for seasonal league scoring invariants."""

from services.leagues import compute_league_score


def test_zero_games_scores_zero():
    assert compute_league_score(wins=0, draws=0, losses=0, games_played=0) == 0.0


def test_active_strong_player_beats_one_game_camper():
    one_and_done = compute_league_score(wins=1, draws=0, losses=0, games_played=1)
    active_contender = compute_league_score(wins=6, draws=0, losses=1, games_played=7)
    assert active_contender > one_and_done


def test_wins_beat_draws_beat_losses_at_equal_volume():
    all_wins = compute_league_score(wins=5, draws=0, losses=0, games_played=5)
    all_draws = compute_league_score(wins=0, draws=5, losses=0, games_played=5)
    all_losses = compute_league_score(wins=0, draws=0, losses=5, games_played=5)
    assert all_wins > all_draws > all_losses > 0.0
