"""Community posts: the Reddit-style part of LocalLoop (posts, votes, comments)."""
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from app.db import LAT_LNG, USER_POINT, execute, fetch_all, fetch_one
from app.deps import Location, current_user, current_user_optional
from app.routers.uploads import UPLOAD_URL_PATTERN

router = APIRouter(prefix="/api/posts", tags=["community"])

POST_CATEGORIES = ("discussion", "event", "collab", "issue", "recommendation", "marketplace", "campus")

POST_COLUMNS = f"""
    p.id, p.title, p.body, p.category, p.image_url, p.created_at, p.place_id,
    {LAT_LNG.format(col='p.location')},
    u.id AS author_id, u.name AS author, u.username AS author_username, u.role AS author_role, pl.name AS place_name, pl.image_url AS place_image,
    ST_Distance(p.location, {USER_POINT}) AS distance_m,
    coalesce((SELECT sum(v.value) FROM votes v WHERE v.post_id = p.id), 0)::int AS score,
    (SELECT count(*) FROM comments c WHERE c.post_id = p.id) AS comment_count,
    coalesce((SELECT v.value FROM votes v WHERE v.post_id = p.id AND v.user_id = %(uid)s), 0) AS my_vote
"""

# "Hot" = score that decays with age (same idea as Reddit / Hacker News):
#   hot = (score + 1) / (hours_since_posted + 2) ^ 1.5
HOT = "(coalesce((SELECT sum(v.value) FROM votes v WHERE v.post_id = p.id), 0) + 1) / power(extract(epoch FROM now() - p.created_at) / 3600 + 2, 1.5)"
# "best" = hot, but nearer posts get a boost (a hyperlocal twist on Reddit's Best)
BEST = f"{HOT} / (1 + ST_Distance(p.location, {USER_POINT}) / 1000.0)"
SORTS = {"best": f"{BEST} DESC", "hot": f"{HOT} DESC", "new": "p.created_at DESC", "top": "score DESC, p.created_at DESC", "near": "distance_m ASC"}


@router.get("")
def list_posts(
    loc: Location = Depends(),
    category: Literal[POST_CATEGORIES] | None = None,
    q: str | None = None,
    sort: Literal["best", "hot", "new", "top", "near"] = "best",
    feed: Literal["all", "home"] = "all",
    author: str | None = None,
    limit: int = Query(30, ge=1, le=100),
    user: dict | None = Depends(current_user_optional),
):
    params = {**loc.params(), "category": category, "q": f"%{q.strip()}%" if q else None,
              "uid": user["id"] if user else None, "limit": limit,
              "author": author, "home": feed == "home" and user is not None}
    posts = fetch_all(
        f"""SELECT {POST_COLUMNS}
            FROM posts p JOIN users u ON u.id = p.author_id LEFT JOIN places pl ON pl.id = p.place_id
            WHERE ST_DWithin(p.location, {USER_POINT}, %(radius)s)
              AND (%(category)s::text IS NULL OR p.category = %(category)s)
              AND (%(q)s::text IS NULL OR p.title ILIKE %(q)s OR p.body ILIKE %(q)s)
              AND (%(author)s::text IS NULL OR u.username = %(author)s)
              AND (%(home)s = false OR NOT EXISTS (SELECT 1 FROM community_members m WHERE m.user_id = %(uid)s)
                   OR p.category IN (SELECT m.community FROM community_members m WHERE m.user_id = %(uid)s))
            ORDER BY {SORTS[sort]} LIMIT %(limit)s""",
        params,
    )
    return {"count": len(posts), "sort": sort, "posts": posts}


@router.get("/{post_id}")
def get_post(post_id: int, loc: Location = Depends(), user: dict | None = Depends(current_user_optional)):
    params = {**loc.params(), "id": post_id, "uid": user["id"] if user else None}
    post = fetch_one(
        f"""SELECT {POST_COLUMNS} FROM posts p JOIN users u ON u.id = p.author_id
            LEFT JOIN places pl ON pl.id = p.place_id WHERE p.id = %(id)s""",
        params,
    )
    if not post:
        raise HTTPException(404, "Post not found")
    # Flat list; the frontend nests replies using parent_id.
    post["comments"] = fetch_all(
        """SELECT c.id, c.parent_id, c.body, c.created_at, u.name AS author, u.username AS author_username,
                  (u.id = %(op)s) AS is_op,
                  coalesce((SELECT sum(value) FROM comment_votes v WHERE v.comment_id = c.id), 0)::int AS score,
                  coalesce((SELECT value FROM comment_votes v WHERE v.comment_id = c.id AND v.user_id = %(uid)s), 0) AS my_vote
           FROM comments c JOIN users u ON u.id = c.author_id
           WHERE c.post_id = %(id)s ORDER BY score DESC, c.created_at""",
        {"id": post_id, "uid": params["uid"], "op": post["author_id"]},
    )
    return post


class PostIn(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    body: str | None = Field(None, max_length=5000)
    category: Literal[POST_CATEGORIES] = "discussion"
    image_url: str | None = Field(None, pattern=UPLOAD_URL_PATTERN)
    place_id: int | None = None
    lat: float | None = Field(None, ge=-90, le=90)
    lng: float | None = Field(None, ge=-180, le=180)


@router.post("", status_code=201)
def create_post(body: PostIn, user: dict = Depends(current_user)):
    """A post is pinned to a place's location, or to where the user is."""
    if body.place_id is None and (body.lat is None or body.lng is None):
        raise HTTPException(422, "Give a place_id or your lat/lng")
    row = execute(
        """INSERT INTO posts (author_id, place_id, title, body, category, image_url, location)
           VALUES (%(uid)s, %(place_id)s, %(title)s, %(body)s, %(category)s, %(image_url)s,
                   coalesce((SELECT location FROM places WHERE id = %(place_id)s),
                            ST_SetSRID(ST_MakePoint(%(lng)s, %(lat)s), 4326)::geography))
           RETURNING id""",
        {**body.model_dump(), "uid": user["id"]},
    )
    return {"id": row["id"]}


class VoteIn(BaseModel):
    value: Literal[-1, 0, 1]  # 0 removes your vote


@router.post("/{post_id}/vote")
def vote(post_id: int, body: VoteIn, user: dict = Depends(current_user)):
    if not fetch_one("SELECT 1 FROM posts WHERE id = %s", (post_id,)):
        raise HTTPException(404, "Post not found")
    if body.value == 0:
        execute("DELETE FROM votes WHERE user_id = %s AND post_id = %s", (user["id"], post_id))
    else:
        # UPSERT: the (user_id, post_id) primary key means voting again changes your vote
        execute(
            """INSERT INTO votes (user_id, post_id, value) VALUES (%s, %s, %s)
               ON CONFLICT (user_id, post_id) DO UPDATE SET value = EXCLUDED.value, created_at = now()""",
            (user["id"], post_id, body.value),
        )
    score = fetch_one("SELECT coalesce(sum(value), 0)::int AS score FROM votes WHERE post_id = %s", (post_id,))
    return {"score": score["score"], "my_vote": body.value}


class CommentIn(BaseModel):
    body: str = Field(min_length=1, max_length=2000)
    parent_id: int | None = None


@router.post("/{post_id}/comments", status_code=201)
def add_comment(post_id: int, body: CommentIn, user: dict = Depends(current_user)):
    if not fetch_one("SELECT 1 FROM posts WHERE id = %s", (post_id,)):
        raise HTTPException(404, "Post not found")
    if body.parent_id and not fetch_one("SELECT 1 FROM comments WHERE id = %s AND post_id = %s",
                                        (body.parent_id, post_id)):
        raise HTTPException(422, "Reply target is not on this post")
    row = execute(
        "INSERT INTO comments (post_id, author_id, parent_id, body) VALUES (%s, %s, %s, %s) RETURNING id",
        (post_id, user["id"], body.parent_id, body.body),
    )
    return {"id": row["id"]}


@router.post("/comments/{comment_id}/vote")
def vote_comment(comment_id: int, body: VoteIn, user: dict = Depends(current_user)):
    if not fetch_one("SELECT 1 FROM comments WHERE id = %s", (comment_id,)):
        raise HTTPException(404, "Comment not found")
    if body.value == 0:
        execute("DELETE FROM comment_votes WHERE user_id = %s AND comment_id = %s", (user["id"], comment_id))
    else:
        execute("""INSERT INTO comment_votes (user_id, comment_id, value) VALUES (%s, %s, %s)
                   ON CONFLICT (user_id, comment_id) DO UPDATE SET value = EXCLUDED.value""", (user["id"], comment_id, body.value))
    score = fetch_one("SELECT coalesce(sum(value), 0)::int AS score FROM comment_votes WHERE comment_id = %s", (comment_id,))
    return {"score": score["score"], "my_vote": body.value}
