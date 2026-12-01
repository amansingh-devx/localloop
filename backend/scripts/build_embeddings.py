"""Compute Sentence-BERT embeddings for every place (needed for semantic search).

Run from the backend folder, after  pip install -r requirements-ml.txt :
    python -m scripts.build_embeddings
"""
from app import semantic
from app.db import execute, fetch_all

if not semantic.ENABLED:
    raise SystemExit("sentence-transformers is not installed: pip install -r requirements-ml.txt")

places = fetch_all("SELECT id, name, category, description, tags FROM places ORDER BY id")
print(f"Embedding {len(places)} places with {semantic.MODEL_NAME} ...")
vectors = semantic.embed([semantic.place_text(p) for p in places])
for place, vec in zip(places, vectors):
    execute("UPDATE places SET embedding = %s WHERE id = %s", (vec, place["id"]))
print("Done. Semantic search is ready.")
