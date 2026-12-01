"""Local events near the user."""
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from app.db import LAT_LNG, USER_POINT, execute, fetch_all
from app.deps import Location, current_user

router = APIRouter(prefix="/api/events", tags=["events"])


@router.get("")
def upcoming_events(loc: Location = Depends(), limit: int = Query(20, ge=1, le=100)):
    """Events that haven't ended yet, within the radius, soonest first."""
    return fetch_all(
        f"""SELECT e.id, e.title, e.description, e.starts_at, e.ends_at, e.place_id,
                   pl.name AS place_name, u.name AS organizer, {LAT_LNG.format(col='e.location')},
                   ST_Distance(e.location, {USER_POINT}) AS distance_m
            FROM events e LEFT JOIN places pl ON pl.id = e.place_id LEFT JOIN users u ON u.id = e.organizer_id
            WHERE coalesce(e.ends_at, e.starts_at + interval '2 hours') > now()
              AND ST_DWithin(e.location, {USER_POINT}, %(radius)s)
            ORDER BY e.starts_at LIMIT %(limit)s""",
        {**loc.params(), "limit": limit},
    )


class EventIn(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str | None = Field(None, max_length=2000)
    starts_at: datetime
    ends_at: datetime | None = None
    place_id: int | None = None
    lat: float | None = Field(None, ge=-90, le=90)
    lng: float | None = Field(None, ge=-180, le=180)


@router.post("", status_code=201)
def create_event(body: EventIn, user: dict = Depends(current_user)):
    if body.place_id is None and (body.lat is None or body.lng is None):
        raise HTTPException(422, "Give a place_id or lat/lng")
    if body.ends_at and body.ends_at <= body.starts_at:
        raise HTTPException(422, "The event must end after it starts")
    row = execute(
        """INSERT INTO events (organizer_id, place_id, title, description, starts_at, ends_at, location)
           VALUES (%(uid)s, %(place_id)s, %(title)s, %(description)s, %(starts_at)s, %(ends_at)s,
                   coalesce((SELECT location FROM places WHERE id = %(place_id)s),
                            ST_SetSRID(ST_MakePoint(%(lng)s, %(lat)s), 4326)::geography))
           RETURNING id""",
        {**body.model_dump(), "uid": user["id"]},
    )
    return {"id": row["id"]}
