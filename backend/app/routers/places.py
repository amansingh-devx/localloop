"""Places: radius search, details, saving, interaction tracking, creating listings."""
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from app import ranking, semantic
from app.db import LAT_LNG, USER_POINT, execute, fetch_all, fetch_one
from app.deps import Location, business_user, current_user, current_user_optional
from app.routers.uploads import UPLOAD_URL_PATTERN

router = APIRouter(prefix="/api", tags=["places"])

CATEGORIES = ("cafe", "food", "sports", "outdoors", "shopping", "study", "services", "stay", "campus")

PLACE_COLUMNS = f"""
    p.id, p.name, p.category, p.description, p.address, p.avg_price, p.tags,
    p.phone, p.opening_hours, p.image_url, p.owner_id, {LAT_LNG.format(col='p.location')},
    ST_Distance(p.location, {USER_POINT}) AS distance_m,
    (SELECT count(*) FROM saved_places s WHERE s.place_id = p.id) AS saves,
    (SELECT count(*) FROM place_interactions i
      WHERE i.place_id = p.id AND i.created_at > now() - interval '30 days') AS activity,
    (SELECT count(*) FROM offers o
      WHERE o.place_id = p.id AND (o.valid_until IS NULL OR o.valid_until >= CURRENT_DATE)) AS active_offers
"""

# Text used for keyword (full-text) search over a place
PLACE_DOCUMENT = "to_tsvector('english', p.name || ' ' || coalesce(p.description, '') || ' ' || p.category || ' ' || array_to_string(p.tags, ' '))"


@router.get("/places")
def search_places(
    loc: Location = Depends(),
    q: str | None = Query(None, description="Free text, e.g. 'quiet cafe under ₹300'"),
    category: Literal[CATEGORIES] | None = None,
    limit: int = Query(30, ge=1, le=100),
    user: dict | None = Depends(current_user_optional),
):
    """Geospatial search: everything within `radius` metres, filtered and ranked."""
    text, max_price = ranking.parse_query(q)
    tsq = ranking.to_tsquery(text)
    use_semantic = bool(text) and semantic.ENABLED
    params = {**loc.params(), "category": category, "max_price": max_price, "tsq": tsq,
              "uid": user["id"] if user else None}

    rows = fetch_all(
        f"""
        SELECT {PLACE_COLUMNS},
               CASE WHEN %(tsq)s::text IS NULL THEN 0
                    ELSE ts_rank({PLACE_DOCUMENT}, to_tsquery('english', %(tsq)s)) END AS keyword_rank,
               EXISTS (SELECT 1 FROM saved_places s WHERE s.place_id = p.id AND s.user_id = %(uid)s) AS saved
               {", p.embedding" if use_semantic else ""}
        FROM places p
        WHERE ST_DWithin(p.location, {USER_POINT}, %(radius)s)          -- the radius filter (uses the GIST index)
          AND (%(category)s::text IS NULL OR p.category = %(category)s)
          AND (%(max_price)s::int IS NULL OR p.avg_price IS NULL OR p.avg_price <= %(max_price)s)
        """,
        params,
    )

    if text:
        max_kw = max((r["keyword_rank"] for r in rows), default=0) or 1
        query_vec = semantic.embed([text])[0] if use_semantic else None
        matched = []
        for r in rows:
            kw = r["keyword_rank"] / max_kw
            sem = semantic.cosine(query_vec, r["embedding"]) if query_vec and r.get("embedding") else 0.0
            r["relevance"] = max(kw, sem) if use_semantic else kw
            r["match"] = "semantic" if sem > kw else "keyword"
            if kw > 0 or sem >= 0.35 or text.lower() in r["name"].lower():
                matched.append(r)
        rows = matched

    for r in rows:
        r.pop("embedding", None)
        r.pop("keyword_rank", None)
    ranked = ranking.rank(rows, loc.radius, has_query=bool(text))[:limit]
    return {"count": len(ranked), "radius": loc.radius, "query": text, "max_price": max_price,
            "semantic": use_semantic, "places": ranked}


@router.get("/places/{place_id}")
def place_details(place_id: int, loc: Location = Depends(), user: dict | None = Depends(current_user_optional)):
    params = {**loc.params(), "id": place_id, "uid": user["id"] if user else None}
    place = fetch_one(
        f"""SELECT {PLACE_COLUMNS},
                   EXISTS (SELECT 1 FROM saved_places s WHERE s.place_id = p.id AND s.user_id = %(uid)s) AS saved,
                   u.name AS owner_name
            FROM places p LEFT JOIN users u ON u.id = p.owner_id WHERE p.id = %(id)s""",
        params,
    )
    if not place:
        raise HTTPException(404, "Place not found")

    place["offers"] = fetch_all(
        """SELECT id, title, description, valid_until FROM offers
           WHERE place_id = %s AND (valid_until IS NULL OR valid_until >= CURRENT_DATE)
           ORDER BY created_at DESC""",
        (place_id,),
    )
    place["events"] = fetch_all(
        "SELECT id, title, description, starts_at, ends_at FROM events WHERE place_id = %s AND starts_at > now() ORDER BY starts_at",
        (place_id,),
    )
    place["posts"] = fetch_all(
        """SELECT p.id, p.title, p.category, p.created_at, u.name AS author,
                  coalesce((SELECT sum(value) FROM votes v WHERE v.post_id = p.id), 0) AS score
           FROM posts p JOIN users u ON u.id = p.author_id WHERE p.place_id = %s
           ORDER BY p.created_at DESC LIMIT 5""",
        (place_id,),
    )
    place["nearby"] = fetch_all(
        f"""SELECT p.id, p.name, p.category, p.avg_price,
                   ST_Distance(p.location, (SELECT location FROM places WHERE id = %(id)s)) AS distance_m
            FROM places p
            WHERE p.id <> %(id)s AND p.category = %(cat)s
              AND ST_DWithin(p.location, (SELECT location FROM places WHERE id = %(id)s), 5000)
            ORDER BY distance_m LIMIT 3""",
        {"id": place_id, "cat": place["category"]},
    )
    # Every detail view is recorded: this powers the owner's analytics and recommendations.
    execute("INSERT INTO place_interactions (place_id, user_id, action) VALUES (%s, %s, 'view')",
            (place_id, params["uid"]))
    return place


@router.post("/places/{place_id}/save")
def toggle_save(place_id: int, user: dict = Depends(current_user)):
    removed = execute("DELETE FROM saved_places WHERE user_id = %s AND place_id = %s RETURNING place_id",
                      (user["id"], place_id))
    if removed:
        return {"saved": False}
    if not fetch_one("SELECT 1 FROM places WHERE id = %s", (place_id,)):
        raise HTTPException(404, "Place not found")
    execute("INSERT INTO saved_places (user_id, place_id) VALUES (%s, %s)", (user["id"], place_id))
    execute("INSERT INTO place_interactions (place_id, user_id, action) VALUES (%s, %s, 'save')",
            (place_id, user["id"]))
    return {"saved": True}


class TrackIn(BaseModel):
    action: Literal["directions", "call", "offer_claim"]


@router.post("/places/{place_id}/track")
def track(place_id: int, body: TrackIn, user: dict | None = Depends(current_user_optional)):
    """Records taps like 'Directions' or 'Claim offer' for the owner dashboard."""
    execute("INSERT INTO place_interactions (place_id, user_id, action) VALUES (%s, %s, %s)",
            (place_id, user["id"] if user else None, body.action))
    return {"ok": True}


class PhotoIn(BaseModel):
    image_url: str = Field(pattern=UPLOAD_URL_PATTERN)


@router.post("/places/{place_id}/photo")
def set_photo(place_id: int, body: PhotoIn, user: dict = Depends(current_user)):
    """Any logged-in local can add a real photo (uploaded via /api/uploads) to a place."""
    row = execute("UPDATE places SET image_url = %s WHERE id = %s RETURNING id", (body.image_url, place_id))
    if not row:
        raise HTTPException(404, "Place not found")
    return {"image_url": body.image_url}


@router.get("/me/saved")
def my_saved(loc: Location = Depends(), user: dict = Depends(current_user)):
    return fetch_all(
        f"""SELECT {PLACE_COLUMNS}, true AS saved FROM places p
            JOIN saved_places s ON s.place_id = p.id AND s.user_id = %(uid)s
            ORDER BY s.created_at DESC""",
        {**loc.params(), "uid": user["id"]},
    )


class PlaceIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    category: Literal[CATEGORIES]
    description: str | None = Field(None, max_length=1000)
    address: str | None = None
    lat: float = Field(ge=-90, le=90)
    lng: float = Field(ge=-180, le=180)
    avg_price: int | None = Field(None, ge=0)
    tags: list[str] = []
    phone: str | None = None
    opening_hours: str | None = None
    image_url: str | None = Field(None, pattern=UPLOAD_URL_PATTERN)


@router.post("/places", status_code=201)
def create_place(body: PlaceIn, user: dict = Depends(business_user)):
    """A business owner lists their place."""
    data = body.model_dump()
    data["tags"] = [t.strip().lower().replace(" ", "-") for t in data["tags"] if t.strip()]
    embedding = semantic.embed([semantic.place_text(data)])[0] if semantic.ENABLED else None
    row = execute(
        """INSERT INTO places (owner_id, name, category, description, address, location,
                               avg_price, tags, phone, opening_hours, image_url, embedding)
           VALUES (%(owner)s, %(name)s, %(category)s, %(description)s, %(address)s,
                   ST_SetSRID(ST_MakePoint(%(lng)s, %(lat)s), 4326)::geography,
                   %(avg_price)s, %(tags)s, %(phone)s, %(opening_hours)s, %(image_url)s, %(embedding)s)
           RETURNING id""",
        {**data, "owner": user["id"], "embedding": embedding},
    )
    return {"id": row["id"]}
