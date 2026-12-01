"""Keeps the local database in step with the code.

On server start we check that the tables match what this version of the code expects.
If they don't (an older version of LocalLoop created them, or the database is empty), we run
database/schema.sql and database/seed.sql automatically, so nobody has to run psql by hand.
WARNING: that resets the demo data. Set AUTO_DB_SETUP=off in backend/.env to turn this off.
"""
import os
from pathlib import Path

from app.db import get_connection

DATABASE_DIR = Path(__file__).resolve().parents[2] / "database"
# Each check is something only the latest schema has. Add one whenever schema.sql changes.
REQUIRED = [
    ("table", "comment_votes"),
    ("table", "community_members"),
    ("column", "users.username"),
    ("column", "posts.image_url"),
    ("column", "places.embedding"),
]


def schema_is_current(conn) -> bool:
    for kind, name in REQUIRED:
        if kind == "table":
            ok = conn.execute("SELECT to_regclass(%s) IS NOT NULL AS ok", (f"public.{name}",)).fetchone()["ok"]
        else:
            table, column = name.split(".")
            ok = conn.execute("""SELECT EXISTS (SELECT 1 FROM information_schema.columns
                                 WHERE table_name = %s AND column_name = %s) AS ok""", (table, column)).fetchone()["ok"]
        if not ok:
            return False
    return True


def ensure_database():
    if os.getenv("AUTO_DB_SETUP", "on").lower() == "off":
        return
    try:
        with get_connection() as conn:   # one transaction: if anything fails, nothing is changed
            if schema_is_current(conn):
                return
            print("LocalLoop: database is out of date, creating tables and loading demo data...")
            for name in ("schema.sql", "seed.sql"):
                conn.execute((DATABASE_DIR / name).read_text())   # no parameters, so the SQL runs as written
        print("LocalLoop: database ready.")
    except Exception as err:  # keep the server running and say what to do
        print(f"LocalLoop: automatic database setup failed: {err}\n"
              "  Run manually from the repo root: psql localloop -f database/schema.sql && psql localloop -f database/seed.sql")
