"""Business owner dashboard: my places, real analytics, offers."""
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from app.db import LAT_LNG, execute, fetch_all, fetch_one
from app.deps import business_user
from app.routers.uploads import UPLOAD_URL_PATTERN

router = APIRouter(prefix="/api/business", tags=["business"])

ACTIONS = ("view", "save", "directions", "call", "offer_claim")


def _own_place(place_id: int, user: dict) -> dict:
    place = fetch_one(f"SELECT id, name, category, owner_id, {LAT_LNG.format(col='location')} FROM places WHERE id = %s",
                      (place_id,))
    if not place:
        raise HTTPException(404, "Place not found")
    if place["owner_id"] != user["id"]:
        raise HTTPException(403, "You don't own this place")
    return place


@router.get("/places")
def my_places(user: dict = Depends(business_user)):
    return fetch_all(
        f"""SELECT p.id, p.name, p.category, p.address, p.avg_price, p.tags, p.description, p.opening_hours, p.image_url,
                   {LAT_LNG.format(col='p.location')}
            FROM places p WHERE p.owner_id = %s ORDER BY p.created_at""",
        (user["id"],),
    )


@router.get("/places/{place_id}/analytics")
def analytics(place_id: int, days: int = Query(7, ge=1, le=90), user: dict = Depends(business_user)):
    """Counts each action in the last `days` days, compared with the period before it."""
    place = _own_place(place_id, user)
    totals = fetch_all(
        """SELECT action,
                  count(*) FILTER (WHERE created_at > now() - make_interval(days => %(d)s)) AS current,
                  count(*) FILTER (WHERE created_at <= now() - make_interval(days => %(d)s)
                                     AND created_at > now() - make_interval(days => 2 * %(d)s)) AS previous
           FROM place_interactions WHERE place_id = %(id)s GROUP BY action""",
        {"id": place_id, "d": days},
    )
    by_action = {a: {"current": 0, "previous": 0, "change_pct": None} for a in ACTIONS}
    for t in totals:
        prev = t["previous"]
        change = round((t["current"] - prev) * 100 / prev) if prev else None
        by_action[t["action"]] = {"current": t["current"], "previous": prev, "change_pct": change}

    daily = fetch_all(
        """SELECT d::date AS day,
                  (SELECT count(*) FROM place_interactions i
                    WHERE i.place_id = %(id)s AND i.action = 'view' AND i.created_at::date = d::date) AS views
           FROM generate_series(CURRENT_DATE - (%(d)s - 1), CURRENT_DATE, interval '1 day') AS d""",
        {"id": place_id, "d": days},
    )
    hours = fetch_all(
        """SELECT extract(hour FROM created_at)::int AS hour, count(*) AS n FROM place_interactions
           WHERE place_id = %(id)s AND created_at > now() - make_interval(days => %(d)s)
           GROUP BY 1 ORDER BY 1""",
        {"id": place_id, "d": days},
    )
    saves_total = fetch_one("SELECT count(*) AS n FROM saved_places WHERE place_id = %s", (place_id,))["n"]
    offers = fetch_all(
        """SELECT id, title, description, valid_from, valid_until,
                  (valid_until IS NULL OR valid_until >= CURRENT_DATE) AS active
           FROM offers WHERE place_id = %s ORDER BY created_at DESC""",
        (place_id,),
    )
    return {"place": place, "days": days, "actions": by_action, "daily_views": daily,
            "hourly": hours, "saved_by": saves_total, "offers": offers}


class OfferIn(BaseModel):
    title: str = Field(min_length=3, max_length=120)
    description: str | None = Field(None, max_length=500)
    valid_until: date | None = None


@router.post("/places/{place_id}/offers", status_code=201)
def create_offer(place_id: int, body: OfferIn, user: dict = Depends(business_user)):
    _own_place(place_id, user)
    row = execute(
        "INSERT INTO offers (place_id, title, description, valid_until) VALUES (%s, %s, %s, %s) RETURNING id",
        (place_id, body.title, body.description, body.valid_until),
    )
    return {"id": row["id"]}


@router.delete("/offers/{offer_id}")
def delete_offer(offer_id: int, user: dict = Depends(business_user)):
    offer = fetch_one("SELECT place_id FROM offers WHERE id = %s", (offer_id,))
    if not offer:
        raise HTTPException(404, "Offer not found")
    _own_place(offer["place_id"], user)
    execute("DELETE FROM offers WHERE id = %s", (offer_id,))
    return {"deleted": True}


class PlaceUpdate(BaseModel):
    description: str | None = Field(None, max_length=1000)
    opening_hours: str | None = None
    avg_price: int | None = Field(None, ge=0)
    image_url: str | None = Field(None, pattern=UPLOAD_URL_PATTERN)


@router.patch("/places/{place_id}")
def update_place(place_id: int, body: PlaceUpdate, user: dict = Depends(business_user)):
    """Owners update their listing: photo, description, hours, price. Only fields sent are changed."""
    _own_place(place_id, user)
    changes = body.model_dump(exclude_unset=True)
    if changes:
        sets = ", ".join(f"{col} = %({col})s" for col in changes)   # column names come from the model, not the user
        execute(f"UPDATE places SET {sets} WHERE id = %(id)s", {**changes, "id": place_id})
    return {"updated": list(changes)}
