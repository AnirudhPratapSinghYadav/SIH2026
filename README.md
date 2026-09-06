# Smriti

Smriti is the SIH26003 cognitive companion for older adults living with dementia or MCI in Assam and the wider North-East: an Assamese-first elderly PWA for games, reminders, and family memories, plus a caregiver dashboard that shares one FastAPI and Postgres backend.

Hackathon-ready work lives on **`sih-hackathon-ready`**. Clone from Anirudh’s remote (not Rehan `origin`):

```bash
git clone https://github.com/AnirudhPratapSinghYadav/SIH2026.git
cd SIH2026
git checkout sih-hackathon-ready
```

[![CI](https://github.com/AnirudhPratapSinghYadav/SIH2026/actions/workflows/ci.yml/badge.svg?branch=sih-hackathon-ready)](https://github.com/AnirudhPratapSinghYadav/SIH2026/actions/workflows/ci.yml)

## Architecture

```mermaid
flowchart LR
  subgraph device [Elderly device]
    PWA[Elderly PWA]
    Dexie[Dexie IndexedDB and outbox]
    PWA --- Dexie
  end
  subgraph vercel [Vercel]
    Dash[Caregiver dashboard]
  end
  subgraph render [Render]
    API[FastAPI]
    DB[(Postgres)]
    API --- DB
  end
  PWA <-->|HTTPS /api/v1| API
  Dash <-->|HTTPS /api/v1| API
  API -.->|optional Assamese TTS| Bhashini[Bhashini]
```

The elderly app keeps game sessions and reminder acknowledgements in Dexie and flushes them through an outbox when the network is back. Bhashini is optional: without keys the PWA falls back to browser Web Speech.

## What runs where

| Piece | Host | Root / config |
|-------|------|----------------|
| Elderly PWA | Vercel | `apps/elderly-app` (`vercel.json`) |
| Caregiver dashboard | Vercel (second project) | `apps/caregiver-dashboard` (`vercel.json`) |
| FastAPI + Postgres | Render Blueprint | `render.yaml` |

There is no APK in this repo. Family and judges install the elderly app from its HTTPS URL (Add to Home Screen). Step-by-step hosting is in [`docs/DEPLOY.md`](docs/DEPLOY.md). Product map for the team and judges: [`docs/JUDGE_AND_TEAM.md`](docs/JUDGE_AND_TEAM.md).

## Demo credentials

Seeded on API boot (`scripts/seed_judge_demo.py`).

| App | Login |
|-----|-------|
| Caregiver | `demo@smriti.local` or `9876543210` / `SmritiJudge2026` |
| Elderly | phone `9123456789` / PIN `2468` |

## Local run

Toolchain: Node 20, Python 3.11. Postgres via Docker.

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

Set `VITE_API_URL=http://localhost:8000/api/v1` in both frontend `.env` files. Caregiver also needs `VITE_ELDERLY_APP_URL=http://localhost:5173`. Public Story Mode (no login): caregiver `/story`.

## Offline vs online

After a first online visit and login, the PWA shell, all seven games, last-pulled reminders, and already-cached family photos work without a network. Finish or quit writes Dexie `sessions` plus an outbox `game_session`; **Done** on a reminder writes a local row plus outbox `reminder_ack`. English Web Speech TTS can run offline if the browser already has voices.

These need a network: first login (`POST /auth/user/login`), caregiver creating a reminder, uploading a family photo, pulling new reminders/photos (`GET /sync/status`), flushing the outbox (`POST /sync/batch`), Assamese TTS via Bhashini (unless that clip is already in the Cache API), and STT (Chrome Web Speech Recognition, English only).

Limits: there is no service-worker Background Sync handler; reminder banners need the PWA tab (or SW registration) alive; closed-app OS alarms are not guaranteed. This description is from Dexie, outbox, `syncCycle`, and unit tests — not a live airplane-mode device recording.

## Repo layout

```
apps/backend/              FastAPI API :8000
apps/elderly-app/          Elderly PWA :5173
apps/caregiver-dashboard/  Caregiver UI :5174
packages/content-packs/    Assamese / English cultural JSON
docs/DEPLOY.md             Render + Vercel click guide
docs/JUDGE_AND_TEAM.md     Problem statement mapped to running code
scripts/seed_judge_demo.py Judge demo accounts and sample data
```

## CI

GitHub Actions on `main` and `sih-hackathon-ready`: backend ruff / black / pytest, then elderly and dashboard vitest, `tsc --noEmit`, and production build.

Push product work to **`anirudh`** → https://github.com/AnirudhPratapSinghYadav/SIH2026.git. Do not push to Rehan `origin` unless a teammate asks.
