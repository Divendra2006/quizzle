from app.quiz.elo import apply_elo, expected_score, k_factor


def test_expected_score_equal_ratings_is_half():
    assert expected_score(1200, 1200) == 0.5


def test_expected_score_higher_rating_favored():
    assert expected_score(1400, 1200) > 0.5
    assert expected_score(1200, 1400) < 0.5


def test_k_factor_tiers():
    assert k_factor(0) == 32
    assert k_factor(29) == 32
    assert k_factor(30) == 24
    assert k_factor(99) == 24
    assert k_factor(100) == 16


def test_apply_elo_symmetry_equal_ratings_equal_k():
    new_a, new_b = apply_elo(1200, 1200, 1.0, 32, 32)
    assert new_a - 1200 == 1200 - new_b
    assert new_a > 1200
    assert new_b < 1200


def test_apply_elo_draw_between_equals_no_drift():
    new_a, new_b = apply_elo(1200, 1200, 0.5, 32, 32)
    assert new_a == 1200
    assert new_b == 1200


def test_apply_elo_upset_gains_more_than_expected_win():
    underdog_new, _ = apply_elo(1000, 1400, 1.0, 32, 32)
    favorite_new, _ = apply_elo(1400, 1000, 1.0, 32, 32)

    underdog_gain = underdog_new - 1000
    favorite_gain = favorite_new - 1400
    assert underdog_gain > favorite_gain
