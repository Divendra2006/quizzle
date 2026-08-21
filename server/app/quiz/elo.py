def expected_score(rating_a: int, rating_b: int) -> float:
    return 1.0 / (1.0 + 10 ** ((rating_b - rating_a) / 400))


def k_factor(matches_played: int) -> int:
    if matches_played < 30:
        return 32
    if matches_played < 100:
        return 24
    return 16


def apply_elo(
    rating_a: int,
    rating_b: int,
    score_a: float,
    k_a: int,
    k_b: int,
) -> tuple[int, int]:
    """score_a is 1.0 (a won), 0.5 (draw), or 0.0 (a lost)."""
    expected_a = expected_score(rating_a, rating_b)
    expected_b = 1.0 - expected_a
    score_b = 1.0 - score_a

    new_a = round(rating_a + k_a * (score_a - expected_a))
    new_b = round(rating_b + k_b * (score_b - expected_b))
    return new_a, new_b
