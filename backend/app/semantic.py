"""NLP semantic matching with Sentence-BERT (optional).

If `sentence-transformers` is installed (pip install -r requirements-ml.txt), search compares the
*meaning* of the query with each place's description, so "quiet place to study" can match a cafe
whose text never uses those exact words. Without it, search falls back to keyword ranking only.
Set SEMANTIC_SEARCH=off in backend/.env to disable it even when installed.
"""
import math
import os

MODEL_NAME = "all-MiniLM-L6-v2"  # small, fast, 384-dimensional sentence embeddings
_model = None

try:
    from sentence_transformers import SentenceTransformer  # noqa: F401

    ENABLED = os.getenv("SEMANTIC_SEARCH", "on").lower() != "off"
except ImportError:
    ENABLED = False


def _get_model():
    global _model
    if _model is None:
        from sentence_transformers import SentenceTransformer

        _model = SentenceTransformer(MODEL_NAME)
    return _model


def place_text(place: dict) -> str:
    """The text we embed for a place: what it is, what it offers, its tags."""
    tags = " ".join(t.replace("-", " ") for t in (place.get("tags") or []))
    return f"{place['name']}. {place['category']}. {place.get('description') or ''} {tags}".strip()


def embed(texts: list[str]) -> list[list[float]]:
    vectors = _get_model().encode(texts, normalize_embeddings=True)
    return [v.tolist() for v in vectors]


def cosine(a: list[float], b: list[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    return dot / (na * nb) if na and nb else 0.0
