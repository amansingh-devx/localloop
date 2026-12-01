"""Recommendations (cold-start friendly) and neighbourhood stats."""
from collections import Counter

from fastapi import APIRouter, Depends, Query

from app import ranking
from app.db import USER_POINT, fetch_all, fetch_one
from app.deps import Location, current_user_optional
from app.routers.places import PLACE_COLUMNS

router = APIRouter(prefix="/api", tags=["discover"])

LABELS = {"cafe": "cafes", "food": "food spots", "sports": "sports", "outdoors": "outdoor spots",
          "shopping": "shopping", "study": "study spots", "services": "local services",
          "stay": "PGs & flats", "campus": "campus spots"}


def _taste_profile(user: dict | None) -> tuple[Counter, Counter]:
    """What does this user like? Category and tag weights from interests, saves and views."""
    cats, tags = Counter(), Counter()
    if not user:
        return cats, tags
    for c in user.get("interests") or []:
        cats[c] += 2                                   # explicit interests picked at sign-up
    for r in fetch_all(
        """SELECT p.category, p.tags, 'save' AS kind FROM saved_places s JOIN places p ON p.id = s.place_id WHERE s.user_id = %(u)s
           UNION ALL
           SELECT p.category, p.tags, 'view' FROM place_interactions i JOIN places p ON p.id = i.place_id
           WHERE i.user_id = %(u)s AND i.action = 'view' AND i.created_at > now() - interval '30 days'""",
        {"u": user["id"]},
    ):
        w = 3 if r["kind"] == "save" else 1           # a save says more than a view
        cats[r["category"]] += w
        for t in r["tags"]:
            tags[t] += w
    return cats, tags


@router.get("/recommendations")
def recommendations(
    loc: Location = Depends(),
    limit: int = Query(6, ge=1, le=20),
    user: dict | None = Depends(current_user_optional),
):
    """Content-based filtering + popularity + proximity.

    New users with no history (the cold-start problem) get popular nearby places,
    blended with the interests they chose at sign-up.
    """
    cats, tags = _taste_profile(user)
    params = {**loc.params(), "uid": user["id"] if user else None}
    rows = fetch_all(
        f"""SELECT {PLACE_COLUMNS} FROM places p
            WHERE ST_DWithin(p.location, {USER_POINT}, %(radius)s)
              AND NOT EXISTS (SELECT 1 FROM saved_places s WHERE s.place_id = p.id AND s.user_id = %(uid)s)""",
        params,
    )
    max_cat, max_tag = max(cats.values(), default=0), max(tags.values(), default=0)
    for r in rows:
        cat_score = cats[r["category"]] / max_cat if max_cat else 0
        tag_score = (sum(tags[t] for t in r["tags"]) / (max_tag * max(len(r["tags"]), 1))) if max_tag else 0
        r["relevance"] = 0.7 * cat_score + 0.3 * min(tag_score, 1)
    ranked = ranking.rank(rows, loc.radius, has_query=bool(cats))
    for r in ranked:
        r["reason"] = (f"Because you like {LABELS[r['category']]}" if cats[r["category"]]
                       else "Popular near you" if r["score_parts"]["popularity"] > 0.5 else "Close to you")
    return {"personalised": bool(cats), "places": ranked[:limit]}


@router.get("/stats")
def neighbourhood_stats(loc: Location = Depends()):
    """Small numbers for the home screen header."""
    p = loc.params()
    return fetch_one(
        f"""SELECT (SELECT count(*) FROM places WHERE ST_DWithin(location, {USER_POINT}, %(radius)s)) AS places,
                   (SELECT count(*) FROM posts WHERE ST_DWithin(location, {USER_POINT}, %(radius)s)
                                                  AND created_at > now() - interval '7 days') AS posts_this_week,
                   (SELECT count(*) FROM events WHERE ST_DWithin(location, {USER_POINT}, %(radius)s)
                                                   AND starts_at > now()) AS upcoming_events,
                   (SELECT count(DISTINCT user_id) FROM place_interactions
                     WHERE created_at > now() - interval '7 days' AND user_id IS NOT NULL) AS active_users""",
        p,
    )
