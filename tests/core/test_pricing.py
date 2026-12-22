from types import SimpleNamespace
import pytest
from backend.pricing.algorithm import allocate

TIERS = [(10, 10900), (20, 9900), (30, 8900), (40, 8400), (50, 7900)]


def row(i, cap=11000, qty=1):
    return SimpleNamespace(id=i, max_unit_price_paise=cap, quantity=qty)


@pytest.mark.parametrize("count,price", [(9, None), *TIERS, (60, 7900), (61, 7900)])
def test_boundaries(count, price):
    result = allocate(TIERS, 60, [row(i) for i in range(count)])
    assert result.price == price
    assert result.meals == (min(count, 60) if price else 0)
    assert 60 not in result.ids


@pytest.mark.parametrize("tiers", [[], [(0, 1)], [(1, 0)], [(2, 2), (2, 1)], [(1, 2), (2, 3)], [(61, 1)]])
def test_terms(tiers):
    with pytest.raises(ValueError):
        allocate(tiers, 60, [])


def test_reversible_unlock_and_priority():
    rows = [row(i, 8400 if i < 43 else 8000) for i in range(50)]
    before = allocate(TIERS, 60, rows[:-1])
    assert (before.meals, before.price, before.needed) == (43, 8400, 1)
    assert allocate(TIERS, 60, rows).price == 7900
    assert allocate(TIERS, 60, rows[:-1]) == before
    assert allocate(TIERS, 60, [row(1, 7899, 60)]).price is None
    result = allocate(TIERS, 60, [row(1, 9000, 59), row(2, 9000, 2), row(3)])
    assert result.ids == {1, 3}
