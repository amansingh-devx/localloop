"""Local communities (l/...): what they are, who joined, how active they are near you."""
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException

from app.db import USER_POINT, execute, fetch_all
from app.deps import Location, current_user, current_user_optional

router = APIRouter(prefix="/api/communities", tags=["community"])

# key = the posts.category value
COMMUNITIES = {
    "discussion": {"name": "AskNearby", "icon": "help", "about": "Questions and answers from people around you: where, what, how much, is it open?",
                   "rules": ["Ask about the neighbourhood", "Answer from experience", "No personal details"]},
    "campus": {"name": "BMSITCampus", "icon": "school", "about": "Campus guide for BMSIT&M students: blocks, canteens, hangouts, clubs and survival tips.",
               "rules": ["Keep it about campus life", "No sharing of exam papers", "Be kind to juniors"]},
    "event": {"name": "Events", "icon": "event", "about": "Meetups, tournaments, fests, clean-ups and club events happening nearby.",
              "rules": ["Add date, time and place", "Free or paid? Say it", "No spam promotions"]},
    "collab": {"name": "BuddyUp", "icon": "group_add", "about": "Find teammates, sports partners, study groups and hackathon squads.",
               "rules": ["Say what you need clearly", "Meet in public places", "Update when the slot is filled"]},
    "issue": {"name": "LocalIssues", "icon": "report", "about": "Streetlights, water, garbage, roads, safety: civic problems around you.",
              "rules": ["Facts, not rumours", "Add the exact spot", "No blaming individuals"]},
    "recommendation": {"name": "Reviews", "icon": "reviews", "about": "Honest reviews of local food, PGs, shops and services.",
                       "rules": ["Real experiences only", "Mention price and date", "No paid reviews"]},
    "marketplace": {"name": "Marketplace", "icon": "sell", "about": "Buy, sell, rent and give away things to people nearby.",
                    "rules": ["Price in the title", "Meet on campus or in public", "No prohibited items"]},
}
Key = Literal[tuple(COMMUNITIES)]


@router.get("")
def list_communities(loc: Location = Depends(), user: dict | None = Depends(current_user_optional)):
    stats = {r["community"]: r for r in fetch_all(
        f"""SELECT c.community,
                   (SELECT count(*) FROM community_members m WHERE m.community = c.community) AS members,
                   (SELECT count(*) FROM posts p WHERE p.category = c.community AND p.created_at > now() - interval '7 days'
                      AND ST_DWithin(p.location, {USER_POINT}, %(radius)s)) AS posts_this_week,
                   EXISTS (SELECT 1 FROM community_members m WHERE m.community = c.community AND m.user_id = %(uid)s) AS joined
            FROM unnest(%(keys)s::text[]) AS c(community)""",
        {**loc.params(), "uid": user["id"] if user else None, "keys": list(COMMUNITIES)})}
    return [{"key": k, **v, **{f: stats[k][f] for f in ("members", "posts_this_week", "joined")}} for k, v in COMMUNITIES.items()]


@router.post("/{key}/join")
def toggle_join(key: Key, user: dict = Depends(current_user)):
    if key not in COMMUNITIES:
        raise HTTPException(404, "No such community")
    left = execute("DELETE FROM community_members WHERE user_id = %s AND community = %s RETURNING user_id", (user["id"], key))
    if not left:
        execute("INSERT INTO community_members (user_id, community) VALUES (%s, %s)", (user["id"], key))
    members = fetch_all("SELECT count(*) AS n FROM community_members WHERE community = %s", (key,))[0]["n"]
    return {"joined": not left, "members": members}
