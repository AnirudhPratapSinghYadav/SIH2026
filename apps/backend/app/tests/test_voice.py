import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services import bhashini_tts

client = TestClient(app)


@pytest.fixture
def unconfigured(monkeypatch: pytest.MonkeyPatch) -> None:
    """Force the 'no Bhashini keys' state regardless of the developer's .env."""
    monkeypatch.setattr(bhashini_tts.settings, "bhashini_api_key", "")
    monkeypatch.setattr(bhashini_tts.settings, "bhashini_tts_service_id", "")


@pytest.fixture
def configured(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(bhashini_tts.settings, "bhashini_api_key", "test-key")
    monkeypatch.setattr(
        bhashini_tts.settings, "bhashini_tts_service_id", "test-service"
    )


def test_voice_status_reports_unconfigured(unconfigured: None) -> None:
    response = client.get("/api/v1/voice/status")
    assert response.status_code == 200
    body = response.json()
    assert body["bhashini_assamese_tts"] is False


def test_voice_status_reports_configured(configured: None) -> None:
    response = client.get("/api/v1/voice/status")
    assert response.status_code == 200
    assert response.json()["bhashini_assamese_tts"] is True


def test_assamese_tts_unconfigured_returns_503(unconfigured: None) -> None:
    response = client.post(
        "/api/v1/voice/assamese-tts",
        json={"text": "নমস্কাৰ"},
    )
    assert response.status_code == 503
    assert response.json()["error"]["code"] == "TTS_UNAVAILABLE"


def test_assamese_tts_rejects_empty_text() -> None:
    response = client.post("/api/v1/voice/assamese-tts", json={"text": ""})
    assert response.status_code == 422


def test_tts_memory_cache_roundtrip() -> None:
    bhashini_tts.clear_tts_cache()
    bhashini_tts._cache_put("নমস্কাৰ", b"WAVDATA")  # noqa: SLF001
    assert bhashini_tts._cache_get("নমস্কাৰ") == b"WAVDATA"  # noqa: SLF001


def test_assamese_tts_sets_cache_headers(
    configured: None, monkeypatch: pytest.MonkeyPatch
) -> None:
    async def fake_synth(_text: str) -> bytes:
        return b"RIFF....WAV"

    monkeypatch.setattr(bhashini_tts, "synthesize_assamese", fake_synth)
    response = client.post("/api/v1/voice/assamese-tts", json={"text": "নমস্কাৰ"})
    assert response.status_code == 200
    assert response.headers.get("cache-control") == "public, max-age=86400"
    assert response.headers.get("x-tts-provider") == "bhashini"
