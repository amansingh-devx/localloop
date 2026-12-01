"""LocalLoop API.

Run from the backend folder:   uvicorn app.main:app --reload
Then open:  http://127.0.0.1:8000        (the app)
            http://127.0.0.1:8000/docs   (interactive API docs)
"""
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import RedirectResponse
from fastapi.staticfiles import StaticFiles

from app import semantic
from app.setup_db import ensure_database
from app.db import fetch_one
from app.routers import auth, business, communities, discover, events, places, posts, uploads

@asynccontextmanager
async def lifespan(app: FastAPI):
    ensure_database()   # creates / updates the tables automatically when the code changes
    yield


app = FastAPI(title="LocalLoop API", description="Hyperlocal community & discovery platform", lifespan=lifespan)

app.include_router(auth.router)
app.include_router(places.router)
app.include_router(posts.router)
app.include_router(events.router)
app.include_router(business.router)
app.include_router(discover.router)
app.include_router(uploads.router)
app.include_router(communities.router)


@app.get("/api/health", tags=["system"])
def health():
    """Checks that the API can reach PostgreSQL and PostGIS."""
    row = fetch_one("SELECT version() AS db, postgis_version() AS postgis")
    return {"status": "ok", "database": row["db"], "postgis": row["postgis"],
            "semantic_search": semantic.ENABLED}


@app.middleware("http")
async def no_stale_frontend(request: Request, call_next):
    """Tell the browser to re-check frontend files on every load, so edits show up immediately."""
    response = await call_next(request)
    if not request.url.path.startswith("/api"):
        response.headers["Cache-Control"] = "no-cache"
    return response


# Old prototype pages (and the site root) always land on the current screens,
# even if a browser remembered an old address.
OLD_PAGES = {"welcome": "community", "choose-role": "community", "home": "places",
             "place-details": "place", "owner-dashboard": "business", "lake-status": "places"}


@app.get("/", include_in_schema=False)
def root():
    return RedirectResponse("/pages/community.html")


def _redirect_to(target: str):
    def handler(request: Request):
        query = f"?{request.url.query}" if request.url.query else ""
        return RedirectResponse(f"/pages/{target}.html{query}")
    return handler


for _old, _new in OLD_PAGES.items():
    app.add_api_route(f"/pages/{_old}.html", _redirect_to(_new), include_in_schema=False)


# Serve the frontend from the same server, so the pages can call /api/... directly.
# Mounted last: every /api route above takes priority.
FRONTEND = Path(__file__).resolve().parents[2] / "frontend"
uploads.UPLOAD_DIR.mkdir(exist_ok=True)
app.mount("/uploads", StaticFiles(directory=uploads.UPLOAD_DIR), name="uploads")  # user photos
app.mount("/", StaticFiles(directory=FRONTEND, html=True), name="frontend")
