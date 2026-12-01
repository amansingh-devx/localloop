"""Database access helpers (PostgreSQL + PostGIS via psycopg 3)."""
import os

import psycopg
from dotenv import load_dotenv
from psycopg.rows import dict_row

load_dotenv()  # reads backend/.env into environment variables
DATABASE_URL = os.getenv("DATABASE_URL")


def get_connection():
    """Open a new connection. Rows come back as dicts: {"id": 1, "name": ...}."""
    return psycopg.connect(DATABASE_URL, row_factory=dict_row)


def fetch_all(sql: str, params=None) -> list[dict]:
    with get_connection() as conn:
        return conn.execute(sql, params).fetchall()


def fetch_one(sql: str, params=None) -> dict | None:
    with get_connection() as conn:
        return conn.execute(sql, params).fetchone()


def execute(sql: str, params=None) -> dict | None:
    """Run an INSERT/UPDATE/DELETE. Returns the first row if the SQL has RETURNING."""
    with get_connection() as conn:  # the `with` block commits on success, rolls back on error
        cur = conn.execute(sql, params)
        return cur.fetchone() if cur.description else None


# Reusable SQL snippets ---------------------------------------------------------
# A point from the user's coordinates. PostGIS order is (longitude, latitude).
USER_POINT = "ST_SetSRID(ST_MakePoint(%(lng)s, %(lat)s), 4326)::geography"
# Read a stored location back as plain numbers for the frontend / map.
LAT_LNG = "ST_Y({col}::geometry) AS lat, ST_X({col}::geometry) AS lng"
