# Smriti

Cognitive games, reminders, and family memories for elderly people living with dementia or MCI in Assam (**SIH26003**).

**PWA, not an APK.** Judges and family install the elderly app from an HTTPS URL (Add to Home Screen). The splash is CSS-only — app name, one hook line, Dadu companion — no hill photo.

**Built by Anirudh P.S Yadav** — teammates: start at [`docs/JUDGE_AND_TEAM.md`](docs/JUDGE_AND_TEAM.md).

[![CI](https://github.com/AnirudhPratapSinghYadav/SIH2026/actions/workflows/ci.yml/badge.svg?branch=sih-hackathon-ready)](https://github.com/AnirudhPratapSinghYadav/SIH2026/actions/workflows/ci.yml)

## Clone

Hackathon-ready work lives on **`sih-hackathon-ready`** (Anirudh remote, not Rehan `origin`).

```bash
git clone https://github.com/AnirudhPratapSinghYadav/SIH2026.git
cd SIH2026
git checkout sih-hackathon-ready
```

## Quick start

Toolchain: **Node 20**, **Python 3.11**.

```bash
docker compose up -d postgres
cd apps/backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
alembic upgrade head
python ../../scripts/seed_judge_demo.py
uvicorn app.main:app --reload --port 8000
```

```bash
cd apps/elderly-app && npm ci && npm run dev          # :5173
cd apps/caregiver-dashboard && npm ci && npm run dev  # :5174
```

Set `VITE_API_URL=http://localhost:8000/api/v1` in elderly/caregiver `.env`.  
Caregiver only: `VITE_ELDERLY_APP_URL=http://localhost:5173` (Story Mode CTA).

**Public story (no login):** caregiver app [`/story`](http://localhost:5174/story).

## Demo credentials

| App | Login |
|-----|-------|
| Caregiver (:5174) | `demo@smriti.local` or `9876543210` / `SmritiJudge2026` |
| Elderly (:5173) | phone `9123456789` / PIN `2468` |

## What works offline / what needs network

Verified from Dexie + outbox + `syncCycle` + unit tests (`gameSessionSave` offline queue, reminder ack isolation). This pass also hit a local API: `GET /health` 200, elderly `POST /auth/user/login` with the demo PIN returned a token, `GET /voice/status` 200 (`bhashini_assamese_tts` true — keys present locally; Assamese audio was **not** listened to). **Not** a live airplane-mode device demo.

| Works without network (after a first online visit / login) | Needs network |
|---|---|
| Open the PWA shell (Workbox precache) | **First login** (`POST /auth/user/login`) |
| Play all 7 games; finish/quit writes Dexie `sessions` + outbox `game_session` | **Create a reminder** (caregiver `POST /reminders` only) |
| See last-pulled reminders; tap **Done** → local row + outbox `reminder_ack` | **Upload a family photo** (caregiver `POST` + `/uploads`) |
| Browse cultural memories bundled in the app | Pull new reminders/photos (`GET /sync/status`) and flush the outbox (`POST /sync/batch`) |
| See family photos already in Dexie / Workbox `CacheFirst` on `/uploads/` | New photos after a caregiver upload |
| English Web Speech TTS (browser voices) | **Assamese TTS**: Bhashini proxy, unless that clip is already in the Cache API |
| Re-open a **paired** device if a JWT is still stored (login fetch fails → reuse token) | **STT** (tap-to-speak): Chrome Web Speech Recognition, English-only, cloud ASR — needs Chrome + network |

Honest limits: no service-worker Background Sync handler; reminder banners need the PWA tab (or SW registration) alive; closed-app OS alarms are **not** guaranteed.

## Documentation

| Doc | What it is |
|-----|------------|
| [`docs/JUDGE_AND_TEAM.md`](docs/JUDGE_AND_TEAM.md) | Teammate / problem-statement map — **start here** |
| [`docs/DEPLOY.md`](docs/DEPLOY.md) | Click guide: **2× Vercel** (elderly PWA + dashboard) + **1× Render** (FastAPI + Postgres) |
| [`docs/SMRITI_MASTER.md`](docs/SMRITI_MASTER.md) | Longer engineering notes |
| [`docs/SIH-2026-problem-statement.pdf`](docs/SIH-2026-problem-statement.pdf) | Official PDF |

## Repo layout

```
apps/backend/              FastAPI API :8000
apps/elderly-app/          Elderly PWA :5173
apps/caregiver-dashboard/  Caregiver UI :5174
packages/content-packs/    Assamese/English cultural JSON
docs/JUDGE_AND_TEAM.md     Teammate + judge map
docs/DEPLOY.md             Vercel + Render click guide
scripts/seed_judge_demo.py Judge demo data
```

## CI

GitHub Actions on `main` and `sih-hackathon-ready`: backend ruff/black/pytest + elderly/dashboard vitest + tsc + build.

Push product work to **Anirudh** `anirudh` → https://github.com/AnirudhPratapSinghYadav/SIH2026.git  
Do **not** push to Rehan `origin` unless a teammate asks.
