"""Optional Bhashini ULCA TTS proxy for Assamese speech."""

from __future__ import annotations

import base64
import logging
from collections import OrderedDict

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)

BHASHINI_PIPELINE_URL = "https://dhruva-api.bhashini.gov.in/services/inference/pipeline"
BHASHINI_TIMEOUT_S = 12.0
_CLIP_CACHE_MAX = 64
_clip_cache: OrderedDict[str, bytes] = OrderedDict()


def bhashini_configured() -> bool:
    return bool(settings.bhashini_api_key and settings.bhashini_tts_service_id)


def clear_tts_cache() -> None:
    _clip_cache.clear()


def _cache_get(text: str) -> bytes | None:
    cached = _clip_cache.get(text)
    if cached is None:
        return None
    _clip_cache.move_to_end(text)
    return cached


def _cache_put(text: str, audio: bytes) -> None:
    _clip_cache[text] = audio
    _clip_cache.move_to_end(text)
    while len(_clip_cache) > _CLIP_CACHE_MAX:
        _clip_cache.popitem(last=False)


async def synthesize_assamese(text: str) -> bytes | None:
    """Return WAV/MP3 bytes for Assamese text, or None if unavailable."""
    cleaned = text.strip()
    if not cleaned or not bhashini_configured():
        return None
    cached = _cache_get(cleaned)
    if cached is not None:
        return cached

    payload = {
        "pipelineTasks": [
            {
                "taskType": "tts",
                "config": {
                    "language": {"sourceLanguage": "as"},
                    "serviceId": settings.bhashini_tts_service_id,
                    "gender": settings.bhashini_tts_gender,
                    "samplingRate": 22050,
                },
            }
        ],
        "inputData": {"input": [{"source": cleaned}]},
    }
    headers = {
        "Authorization": settings.bhashini_api_key,
        "Content-Type": "application/json",
        "Accept": "*/*",
    }

    try:
        async with httpx.AsyncClient(timeout=BHASHINI_TIMEOUT_S) as client:
            response = await client.post(
                BHASHINI_PIPELINE_URL, json=payload, headers=headers
            )
            if response.status_code != 200:
                logger.warning("Bhashini TTS HTTP %s", response.status_code)
                return None
            body = response.json()
            pipeline = body.get("pipelineResponse") or []
            if not pipeline:
                return None
            audio_block = pipeline[0].get("audio") or []
            if not audio_block:
                return None
            encoded = audio_block[0].get("audioContent")
            if not encoded:
                return None
            audio = base64.b64decode(encoded)
            if audio:
                _cache_put(cleaned, audio)
            return audio
    except Exception as exc:  # noqa: BLE001 — network errors fall back to Web Speech
        logger.warning("Bhashini TTS failed: %s", exc)
        return None
