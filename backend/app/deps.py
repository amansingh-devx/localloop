"""FastAPI dependencies: who is calling, and where are they?"""
from fastapi import Depends, HTTPException, Query
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.db import fetch_one
from app.security import decode_token

# Default location when the browser does not share GPS: BMSIT&M main gate, Avalahalli
DEFAULT_LAT = 13.1336
DEFAULT_LNG = 77.5688

bearer = HTTPBearer(auto_error=False)


def current_user_optional(creds: HTTPAuthorizationCredentials | None = Depends(bearer)) -> dict | None:
    if not creds:
        return None
    payload = decode_token(creds.credentials)
    if not payload:
        return None
    return fetch_one(
        "SELECT id, name, username, email, role, interests FROM users WHERE id = %s", (int(payload["sub"]),)
    )


def current_user(user: dict | None = Depends(current_user_optional)) -> dict:
    if not user:
        raise HTTPException(status_code=401, detail="Please log in first")
    return user


def business_user(user: dict = Depends(current_user)) -> dict:
    if user["role"] != "business":
        raise HTTPException(status_code=403, detail="Only business accounts can do this")
    return user


class Location:
    """Common ?lat=&lng=&radius= query parameters (radius in metres)."""

    def __init__(
        self,
        lat: float = Query(DEFAULT_LAT, ge=-90, le=90),
        lng: float = Query(DEFAULT_LNG, ge=-180, le=180),
        radius: int = Query(2500, ge=100, le=50000, description="Search radius in metres"),
    ):
        self.lat, self.lng, self.radius = lat, lng, radius

    def params(self) -> dict:
        return {"lat": self.lat, "lng": self.lng, "radius": self.radius}
