"""Photo uploads for posts and places.

The browser sends the image as base64 (no extra packages needed). We check the real file type
from its first bytes (not the file name), cap the size, and store it under backend/uploads/
with a random name. The returned URL (/uploads/<name>) is saved on the post or place.
"""
import base64
import binascii
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.deps import current_user

router = APIRouter(prefix="/api", tags=["uploads"])

UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads"
MAX_BYTES = 5 * 1024 * 1024  # 5 MB
UPLOAD_URL_PATTERN = r"^/uploads/[a-f0-9]{32}\.(jpg|png|webp|gif)$"
SIGNATURES = {b"\xff\xd8\xff": "jpg", b"\x89PNG\r\n\x1a\n": "png", b"GIF87a": "gif", b"GIF89a": "gif"}


def detect_type(blob: bytes) -> str | None:
    if blob[:4] == b"RIFF" and blob[8:12] == b"WEBP":
        return "webp"
    return next((ext for sig, ext in SIGNATURES.items() if blob.startswith(sig)), None)


class UploadIn(BaseModel):
    data: str = Field(max_length=7_500_000, description="Image as a data URL or plain base64")


@router.post("/uploads", status_code=201)
def upload_image(body: UploadIn, user: dict = Depends(current_user)):
    try:
        blob = base64.b64decode(body.data.split(",", 1)[-1], validate=True)
    except (binascii.Error, ValueError):
        raise HTTPException(422, "That file could not be read")
    if len(blob) > MAX_BYTES:
        raise HTTPException(413, "Photo is too large (max 5 MB)")
    ext = detect_type(blob)
    if not ext:
        raise HTTPException(415, "Only JPG, PNG, WebP or GIF photos are allowed")
    UPLOAD_DIR.mkdir(exist_ok=True)
    name = f"{uuid.uuid4().hex}.{ext}"
    (UPLOAD_DIR / name).write_bytes(blob)
    return {"url": f"/uploads/{name}"}
