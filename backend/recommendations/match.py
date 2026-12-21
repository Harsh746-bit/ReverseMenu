"""Deterministic scoring. Only return a match band to callers, never another student's cap."""

import re


def tokens(value):
    return set(re.findall(r"\w+", value.casefold()))


def safe(profile, title, items):
    forbidden = [s.strip().casefold() for s in profile.restrictions.split(",") if s.strip()]
    text = " ".join([title, *items]).casefold()
    return not any(term in text for term in forbidden)


def score(a, b, cap, other):
    if a.point_id != b.point_id or a.diet != b.diet or a.campus_id != b.campus_id:
        return 0
    overlap = (min(a.end, b.end) - max(a.start, b.start)).total_seconds()
    if overlap <= 0:
        return 0

    def words(d):
        return tokens(d.title + " " + " ".join(i["item_name"] for i in d.components))

    x, y = words(a), words(b)
    food = len(x & y) / max(1, len(x | y))
    if not food:
        return 0
    time = overlap / (max(a.end, b.end) - min(a.start, b.start)).total_seconds()
    budget = min(cap, other) / max(cap, other)
    return 0.35 * food + 0.25 * time + 0.20 * budget + 0.20


def parse(text):
    s = text.strip().lower()
    amount = re.search(r"(?:under|below|up to|budget|₹|rs\.?)\s*₹?\s*(\d{1,5})", s)
    clock = re.search(r"\b(1[0-2]|[1-9])(?::([0-5]\d))?\s*(am|pm)\b", s)
    for m in (amount, clock):
        if m:
            s = s.replace(m[0], "")
    s = re.sub(
        r"\b(i want|i need|give me|please|for|by|at|around|tonight|today|dinner|lunch|breakfast)\b", " ", s
    )
    items = []
    for part in re.split(r",|\+|\band\b|\bwith\b", s):
        m = re.match(r"^(?:(\d+)\s+)?(.+)$", part.strip(" .!?"))
        if m:
            items.append(
                dict(item_name=m[2].strip().title(), quantity_per_meal=min(int(m[1] or 1), 50), unit="pcs")
            )
    return dict(
        title=" + ".join(i["item_name"] for i in items)[:100],
        components=items[:12],
        cap=int(amount[1]) * 100 if amount else None,
        hour=(int(clock[1]) % 12 + 12 * (clock[3] == "pm")) if clock else None,
        minute=int(clock[2] or 0) if clock else 0,
    )
