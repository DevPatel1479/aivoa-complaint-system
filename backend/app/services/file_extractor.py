"""
Lightweight document text extraction.
PDF/DOCX via local libraries; images via Groq vision (free-tier friendly).
"""

from io import BytesIO
import base64
import logging

import pdfplumber
from docx import Document
from fastapi import HTTPException, UploadFile

logger = logging.getLogger(__name__)

MAX_RAW_CHARS = 12_000
IMAGE_EXTENSIONS = (".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp")

# Try in order — first one your Groq org can access wins.
# Check https://console.groq.com/docs/models for models you actually have.
VISION_MODEL_CANDIDATES = [
    "qwen/qwen3.6-27b",
    "meta-llama/llama-4-maverick-17b-128e-instruct",
    "meta-llama/llama-4-scout-17b-16e-instruct",
    "llama-3.2-11b-vision-preview",
]


def _truncate(text: str) -> str:
    text = (text or "").strip()
    if len(text) <= MAX_RAW_CHARS:
        return text
    return text[:MAX_RAW_CHARS] + "\n\n[... truncated for AI processing ...]"


def _looks_binary(content: bytes) -> bool:
    if not content:
        return False
    sample = content[:2048]
    non_text = sum(1 for b in sample if b < 9 or (13 < b < 32) or b == 127)
    return (non_text / max(len(sample), 1)) > 0.30


async def extract_text_from_upload(file: UploadFile) -> str:
    content = await file.read()
    filename = (file.filename or "").lower()

    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    if filename.endswith(".pdf"):
        try:
            with pdfplumber.open(BytesIO(content)) as pdf:
                pages = [page.extract_text() or "" for page in pdf.pages]
            text = "\n".join(pages).strip()
        except Exception as exc:
            raise HTTPException(
                status_code=400, detail=f"Could not read PDF: {exc}"
            ) from exc
        if not text:
            raise HTTPException(
                status_code=400,
                detail="No extractable text in PDF. Paste the text instead.",
            )
        return _truncate(text)

    if filename.endswith(".docx"):
        try:
            document = Document(BytesIO(content))
            text = "\n".join(p.text for p in document.paragraphs).strip()
        except Exception as exc:
            raise HTTPException(
                status_code=400, detail=f"Could not read DOCX: {exc}"
            ) from exc
        if not text:
            raise HTTPException(status_code=400, detail="DOCX has no text content.")
        return _truncate(text)

    if filename.endswith(IMAGE_EXTENSIONS):
        try:
            text = _groq_vision_extract(content, filename)
        except HTTPException:
            raise
        except Exception as exc:
            logger.exception("Groq vision extract failed")
            raise HTTPException(
                status_code=400,
                detail=f"Could not read image via AI vision: {exc}",
            ) from exc

        if not text or len(text.strip()) < 10:
            raise HTTPException(
                status_code=400,
                detail="AI vision found little text. Paste the complaint text instead.",
            )
        return _truncate(text)

    if _looks_binary(content):
        raise HTTPException(
            status_code=400,
            detail=(
                f"Unsupported file type '{file.filename}'. "
                "Use PDF, DOCX, PNG/JPG, or paste text."
            ),
        )

    text = content.decode("utf-8", errors="ignore").strip()
    if not text:
        raise HTTPException(status_code=400, detail="File contained no readable text.")
    return _truncate(text)


def _groq_vision_extract(content: bytes, filename: str) -> str:
    from groq import Groq
    from app.core.config import settings

    max_bytes = 4 * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=400,
            detail="Image too large (max 4 MB). Compress it or paste the text.",
        )

    if filename.endswith((".jpg", ".jpeg")):
        mime = "image/jpeg"
    elif filename.endswith(".webp"):
        mime = "image/webp"
    elif filename.endswith(".gif"):
        mime = "image/gif"
    else:
        mime = "image/png"

    b64 = base64.b64encode(content).decode("ascii")
    data_url = f"data:{mime};base64,{b64}"

    # Prefer env override, then try candidates
    preferred = getattr(settings, "groq_model_vision", None)
    models = []
    if preferred:
        models.append(preferred)
    for m in VISION_MODEL_CANDIDATES:
        if m not in models:
            models.append(m)

    client = Groq(api_key=settings.groq_api_key)
    messages = [
        {
            "role": "user",
            "content": [
                {
                    "type": "text",
                    "text": (
                        "Extract ALL readable text from this pharmaceutical "
                        "complaint document image exactly as written. "
                        "Preserve product names, batch numbers, dates, quantities. "
                        "Return plain text only. Do not summarize."
                    ),
                },
                {"type": "image_url", "image_url": {"url": data_url}},
            ],
        }
    ]

    last_error = None
    for model_id in models:
        try:
            response = client.chat.completions.create(
                model=model_id,
                messages=messages,
                temperature=0.0,
                max_tokens=2048,
            )
            text = (response.choices[0].message.content or "").strip()
            logger.info("Vision OCR succeeded with model %s (%s chars)", model_id, len(text))
            return text
        except Exception as exc:
            last_error = exc
            msg = str(exc).lower()
            # Try next model on not-found / no access
            if "model_not_found" in msg or "does not exist" in msg or "404" in msg:
                logger.warning("Vision model unavailable: %s — %s", model_id, exc)
                continue
            # Other errors (rate limit, etc.) — stop
            raise

    raise HTTPException(
        status_code=400,
        detail=(
            "No vision model available on your Groq account. "
            "Open https://console.groq.com/docs/models , pick a vision-capable "
            "model, set GROQ_MODEL_VISION in .env, or paste the complaint text instead. "
            f"Last error: {last_error}"
        ),
    )