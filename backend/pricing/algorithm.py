"""Pure allocation. Rows arrive in immutable, server-issued priority order."""

from dataclasses import dataclass


@dataclass(frozen=True)
class Allocation:
    ids: frozenset[int]
    meals: int
    price: int | None
    threshold: int | None
    next_price: int | None
    needed: int | None


def allocate(tiers, capacity, rows):
    previous, last_price = 0, None
    if not tiers:
        raise ValueError("At least one tier is required.")
    for qty, price in tiers:
        if not (previous < qty <= capacity and price > 0 and (last_price is None or price < last_price)):
            raise ValueError("Check tier quantities, capacity and decreasing prices.")
        previous, last_price = qty, price

    goal = (None, None, None)
    for threshold, price in reversed(tiers):
        selected, meals = set(), 0
        for row in rows:
            if row.max_unit_price_paise >= price and 0 < row.quantity <= capacity - meals:
                selected.add(row.id)
                meals += row.quantity
        if meals >= threshold:
            return Allocation(frozenset(selected), meals, price, *goal)
        goal = threshold, price, threshold - meals
    return Allocation(frozenset(), 0, None, *goal)
