"""Sign up, log in, and 'who am I'."""
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
import re
import secrets
from pydantic import BaseModel, Field

from app.db import execute, fetch_one
from app.deps import current_user
from app.security import create_token, hash_password, verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])

INTERESTS = ("cafe", "food", "sports", "outdoors", "shopping", "study", "services", "stay", "campus")


class SignupIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: str = Field(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    password: str = Field(min_length=6, max_length=128)
    username: str | None = Field(None, pattern=r"^[a-zA-Z0-9_]{3,20}$")
    role: Literal["explorer", "business"] = "explorer"
    interests: list[Literal[INTERESTS]] = []


class LoginIn(BaseModel):
    email: str
    password: str


def _session(user: dict) -> dict:
    return {"token": create_token(user["id"], user["role"]),
            "user": {k: user[k] for k in ("id", "name", "username", "email", "role", "interests")}}


@router.post("/signup", status_code=201)
def signup(body: SignupIn):
    email = body.email.lower().strip()
    if fetch_one("SELECT 1 FROM users WHERE email = %s", (email,)):
        raise HTTPException(409, "An account with this email already exists")
    if body.username:
        username = body.username.lower()
        if fetch_one("SELECT 1 FROM users WHERE username = %s", (username,)):
            raise HTTPException(409, "That username is taken")
    else:  # e.g. "Priya Nair" -> priya_nair_4821
        username = (re.sub(r"[^a-z0-9]+", "_", body.name.lower()).strip("_")[:14] or "user") + f"_{secrets.randbelow(9000) + 1000}"
    user = execute(
        """INSERT INTO users (name, username, email, password_hash, role, interests)
           VALUES (%s, %s, %s, %s, %s, %s) RETURNING id, name, username, email, role, interests""",
        (body.name.strip(), username, email, hash_password(body.password), body.role, list(body.interests)),
    )
    return _session(user)


@router.post("/login")
def login(body: LoginIn):
    user = fetch_one("SELECT * FROM users WHERE email = %s", (body.email.lower().strip(),))
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(401, "Wrong email or password")
    return _session(user)


@router.get("/me")
def me(user: dict = Depends(current_user)):
    return user
