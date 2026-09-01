# Bhashini voice setup (optional — Tier 3)

Smriti works without Bhashini using **Web Speech API**. For better Assamese TTS at demo time, configure backend keys.

## Backend env (`apps/backend/.env`)

```env
BHASHINI_API_KEY=your_ulca_api_key
BHASHINI_TTS_SERVICE_ID=your_tts_service_id
BHASHINI_TTS_GENDER=female
```

Restart uvicorn after changing env.

## Without keys

- UI copy and Web Speech TTS still run.
- Assamese may fall back to Bengali/Hindi/English browser voices — **say this honestly to judges**.
- See `apps/elderly-app/src/voice/bhashiniTts.ts` for integration point.

## Verify

1. Set keys and restart backend.
2. Elderly app → Settings or game with voice companion.
3. Toggle language Assamese; listen for improved TTS (network required).
