# LocalLoop
Hyperlocal community & discovery platform — BMSIT&M CSE Mini Project (BCS506), 2026-27.

**Team:** Aman Kumar Singh, Devang Goel, Pranjal Thakur, Sathya Shivani

**Guide:** Dr. Madhusudhan M.V

LocalLoop brings nearby places, offers, events and community posts into one location-aware app:
discover what's within walking distance, talk to your neighbourhood Reddit-style, and help local
businesses reach people around them.

## Features
| Feature | How it works |
|---|---|
| Radius search | PostGIS `ST_DWithin` on a `GEOGRAPHY` column with a GIST spatial index (500 m – 25 km slider) |
| Smart search | Natural-language queries (`quiet cafe under ₹300`): price parsing + PostgreSQL full-text ranking, plus optional Sentence-BERT semantic matching |
| Ranking | Every result is scored on relevance, proximity and popularity (`backend/app/ranking.py`); the card shows *why* you're seeing it |
| Recommendations | Content-based filtering on interests, saves and views + popularity, so brand-new users still get useful suggestions (cold start) |
| Community (LoopSquare) | Reddit-style feed for your area: joinable local communities (`l/BMSITCampus`, `l/LocalIssues`, ...), u/usernames, posts pinned to places, photo posts, up/down votes, threaded comments with votes, Best (hot + nearby boost) / Hot / New / Top / Closest sorting |
| Events & offers | Upcoming events near you; businesses publish offers people can claim |
| Owner dashboard | Real analytics from tracked views, saves, direction taps, calls and offer claims; CSV export |
| Map & location | Browser GPS + Leaflet/OpenStreetMap map of everything in your radius |
| Accounts | Sign up as explorer or business owner; PBKDF2 password hashing + JWT login tokens |

## Stack
- **Frontend:** HTML, CSS, JavaScript (no framework), Leaflet maps
- **Backend:** Python + FastAPI
- **Database:** PostgreSQL + PostGIS
- **NLP (optional):** Sentence Transformers (`all-MiniLM-L6-v2`)

## Run it locally (macOS)
Needs Python 3.11+ and [Postgres.app](https://postgresapp.com) (includes PostGIS), running.

```bash
# 1. Database (from the repo root)
createdb localloop                        # first time only
psql localloop -f database/schema.sql     # creates the tables (wipes existing data)
psql localloop -f database/seed.sql       # demo data around BMSIT

# 2. Backend
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env                      # then put your Mac username in DATABASE_URL
uvicorn app.main:app --reload
```
The server checks the database on start-up: if the tables are missing or from an older version, it runs `database/schema.sql` and `database/seed.sql` by itself (turn this off with `AUTO_DB_SETUP=off` in `backend/.env`).

Open **http://127.0.0.1:8000** for the app and **http://127.0.0.1:8000/docs** for the interactive API docs.

**Demo accounts** (password `password123`): explorer `aman@localloop.dev`, business owner `owner@localloop.dev`.

### Optional: semantic (NLP) search
```bash
pip install -r requirements-ml.txt        # downloads PyTorch, takes a few minutes
python -m scripts.build_embeddings        # embeds every place once
```
Restart uvicorn. `/api/health` shows `"semantic_search": true`, and a search like *"somewhere calm to read"* now finds the study library even though the words don't match.

## Project structure
| Path | What's inside |
|---|---|
| `frontend/pages/` | App screens: community (LoopSquare feed), places (discover + map + saved), place, business, auth |
| `frontend/js/` | `api.js` (API/session/location/upload helpers), `shell.js` (top bar, sidebar, radius) + one script per screen |
| `frontend/css/` | `feed.css` (LoopSquare layout and theme) + `localloop.css` (shared components) |
| `backend/app/main.py` | FastAPI app; also serves the frontend |
| `backend/app/routers/` | API endpoints: auth, places, posts, events, business, discover |
| `backend/app/ranking.py` | Search & ranking engine |
| `backend/app/semantic.py` | Sentence-BERT semantic matching |
| `backend/app/security.py` | Password hashing and JWT tokens |
| `backend/app/routers/uploads.py` | Photo uploads (type-checked, max 5 MB, stored in `backend/uploads/`) |
| `database/schema.sql` | Tables, constraints and spatial indexes |
| `database/seed.sql` | Demo users, places, posts, events, offers and analytics |

## API overview
| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/signup`, `/api/auth/login` | Create account / log in (returns a JWT) |
| GET | `/api/places?lat&lng&radius&q&category` | Radius search with ranking |
| GET | `/api/places/{id}` | Details, offers, events, posts, similar places nearby |
| POST | `/api/places/{id}/save`, `/api/places/{id}/track` | Save a place; record directions/call/offer taps |
| GET/POST | `/api/posts`, `/api/posts/{id}` | Community feed (hot/new/top/near) and threads |
| POST | `/api/posts/{id}/vote`, `/api/posts/{id}/comments` | Vote and comment |
| GET/POST | `/api/events` | Upcoming events nearby / create one |
| GET | `/api/recommendations` | Personalised (or cold-start) suggestions |
| GET | `/api/business/places/{id}/analytics` | Owner analytics |
| POST | `/api/places`, `/api/business/places/{id}/offers` | List a place, publish offers |

## Demo data
`database/seed.sql` holds real places around BMSIT&M and Avalahalli (campus blocks and hangouts, eateries, PGs, apartments, markets, parks, print shops) plus campus-guide posts in `l/BMSITCampus`. BMSIT's location is exact; most local shop and PG pins are approximate (the file explains how to correct them). "The Chai & Code Cafe" is the only fictional listing, used to demo the owner dashboard. Add your own photos in `frontend/images/places/`.

The first clickable prototype (Stitch) was made by Sathya Shivani; the current UI is the LoopSquare design.

## Deploying (free): Render + Neon

1. Neon: create a project, then copy the connection string from **Connect** (it starts with `postgresql://`).
2. Render: **New → Blueprint**, pick this repo, paste the Neon string as `DATABASE_URL`, then click **Deploy**.
3. On first start the app creates the tables and demo data by itself. The first visit after a quiet spell takes ~30-50 s (free plan).

Note: on the free plan, photos uploaded through the app are lost when the service restarts. Put permanent photos in `frontend/images/places/`.
