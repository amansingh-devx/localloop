"""Search & ranking engine.

Every result gets a score between 0 and 1 built from three signals:
    relevance  - how well it matches the query (keyword rank, or Sentence-BERT similarity)
    proximity  - closer is better (1.0 at your location, 0.0 at the edge of the radius)
    popularity - saves + recent activity, log-scaled so one viral place doesn't dominate
"""
import math
import re

# Weights used when the user typed a query vs. just browsing.
WEIGHTS_SEARCH = {"relevance": 0.55, "proximity": 0.30, "popularity": 0.15}
WEIGHTS_BROWSE = {"relevance": 0.00, "proximity": 0.65, "popularity": 0.35}

PRICE_PATTERN = re.compile(r"(?:under|below|less than|within|upto|up to)\s*(?:rs\.?|₹|inr)?\s*(\d+)", re.I)


def parse_query(q: str | None) -> tuple[str, int | None]:
    """Pull a price limit out of natural language: 'quiet cafe under ₹300' -> ('quiet cafe', 300)."""
    if not q:
        return "", None
    max_price = None
    m = PRICE_PATTERN.search(q)
    if m:
        max_price = int(m.group(1))
        q = PRICE_PATTERN.sub(" ", q)
    return " ".join(q.split()), max_price


def to_tsquery(text: str) -> str | None:
    """'quiet cafe' -> 'quiet:* | cafe:*'  (OR of words, prefix match) for PostgreSQL full-text search."""
    words = re.findall(r"[a-z0-9]+", text.lower())
    return " | ".join(f"{w}:*" for w in words) or None


def proximity(distance_m: float, radius_m: float) -> float:
    return max(0.0, 1.0 - distance_m / max(radius_m, 1))


def popularity(saves: int, activity: int, max_raw: float) -> float:
    raw = math.log1p(saves * 3 + activity)
    return raw / max_raw if max_raw else 0.0


def rank(items: list[dict], radius_m: float, has_query: bool) -> list[dict]:
    """Adds `score` and `score_parts` to each item and sorts best-first."""
    weights = WEIGHTS_SEARCH if has_query else WEIGHTS_BROWSE
    max_raw = max((math.log1p(i.get("saves", 0) * 3 + i.get("activity", 0)) for i in items), default=0)
    for item in items:
        parts = {
            "relevance": round(item.get("relevance", 0.0), 3),
            "proximity": round(proximity(item["distance_m"], radius_m), 3),
            "popularity": round(popularity(item.get("saves", 0), item.get("activity", 0), max_raw), 3),
        }
        item["score_parts"] = parts
        item["score"] = round(sum(weights[k] * v for k, v in parts.items()), 4)
    return sorted(items, key=lambda i: i["score"], reverse=True)
