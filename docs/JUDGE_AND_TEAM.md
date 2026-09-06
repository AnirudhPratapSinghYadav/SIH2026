# Smriti — what we built, where it lives, how to demo

**Problem statement:** SIH26003 (PDF in [`SIH-2026-problem-statement.pdf`](SIH-2026-problem-statement.pdf)).  
**Deploy steps:** [`DEPLOY.md`](DEPLOY.md).  
**Living engineering notes:** [`SMRITI_MASTER.md`](SMRITI_MASTER.md).

This file is for teammates and judges. It maps the PDF to running code. No marketing.

---

## 1. Why this problem

An elderly person in rural Assam (or a nearby NER state) is living with dementia or MCI. Adult children often work in Guwahati, Delhi, or another city. The PDF asks for a **cognitive companion**: games across memory / attention / executive / language / calculation / visuospatial domains, **Assamese-first** voice and culture, **reminders**, a **caregiver dashboard**, and **offline** use on cheap Android.

What that looks like in a real house:

- Grandmother opens Smriti on a phone. She sees today's reminder (“evening medicine”), plays Gamosa Pairs, looks at a family photo from the tea garden.
- Her son in another city opens the dashboard, adds a weekly water reminder, uploads a new photo. When she is online, the phone pulls it. When she marks the reminder done or finishes a game, the dashboard updates.

We are **not** a diagnostic tool. Scores are personal baselines, not a dementia test.

---

## 2. What we built (three pieces)

| Piece | What it is | Local | Prod target |
|---|---|---|---|
| Elderly PWA | React 18 + Vite + Workbox + Dexie. Splash (name + hook + Dadu, CSS wash, no hill photo) → PIN → home, 7 games, reminders, family + cultural memories, Assamese/English, companion voice | http://127.0.0.1:5173 | **Vercel** project, root `apps/elderly-app` (HTTPS + same-origin SW; not Render) |
| Caregiver dashboard | React + Vite + Recharts. Login, overview, reminders (12-hour picker + daily/weekly), memories upload, progress charts, Story Mode `/story` | http://127.0.0.1:5174 | Vercel project, root `apps/caregiver-dashboard` |
| API | FastAPI + Alembic + Postgres. JWT roles (elderly / caregiver), RBAC, reminders + ack roll-forward, memories + `/uploads`, `/sync/batch` + `/sync/status`, game sessions, Bhashini TTS proxy | http://127.0.0.1:8000 | Render Blueprint `render.yaml` |

**Why this stack, not the PDF’s React Native + SQLite + RL:**

- **PWA + Dexie** — install as PWA (Add to Home Screen) on a cheap Android without Play review; IndexedDB survives airplane mode; one codebase for judges (URL) and family (home screen).
- **FastAPI + Postgres** — typed API, Alembic migrations, JWT + role checks, one source of truth for caregiver and elderly.
- **Rule-based 3-up/2-down staircase** — adaptive difficulty the team can explain in 30 seconds. No RL model, no fake “AI diagnosis”.
- **Bhashini only for Assamese TTS** — when `BHASHINI_API_KEY` + `BHASHINI_TTS_SERVICE_ID` are set. Otherwise Web Speech (often `bn-IN` / `hi-IN` / `en-IN`). STT is English-only; Assamese UI hides the mic and tells the user to tap.

React Native, geofencing, clinician portal, and decline-prediction ML are **not** in this MVP.

---

## 3. PDF requirement → running feature

| PDF req | Status | Where to look |
|---|---|---|
| (a) Cognitive games — 6 domains | **Done** | Memory Match, Tea Leaf Picking, Sequencing, Picture Naming, Market Bargain, Way Home. Routes under `/games/*` |
| Face / name recall | **Done** | `/games/face-recall` uses caregiver-tagged family photos; demo faces if none uploaded |
| (b) Adaptive difficulty | **Done** | `apps/elderly-app/src/lib/adaptive.ts` + backend staircase. 3-up / 2-down, levels 1–5 |
| (c) Multilingual + voice | **Partial** | `en.json` / `as.json` key-parity. TTS: Bhashini proxy or Web Speech. STT: English only |
| (d) Cultural / regional | **Partial** | Assamese copy, Bihu / gamosa / tea / NER cultural pack. Family photos are the personal layer |
| (e) Reminders | **Done locally** | Caregiver creates (once / daily / weekly). Elderly sees + acks. In-page notifications if Settings permission granted. **Closed-app OS notifications are not guaranteed** |
| (f) Caregiver dashboard | **Done locally** | Live API, charts, reminder picker, memory upload, `/story` |
| (g) Offline | **Partial** | See §5. Games + reminder ack via Dexie outbox. Login / create reminder / photo upload need network. No SW `sync` handler |
| (h) Elderly-friendly UI | **Mostly** | ~56px targets, max 4 choices, large-text setting, 360px shell. Maze grid is capped to the viewport |
| RL / decline ML | **Not started** | Correctly deferred |
| Geofencing / clinician portal | **Not started** | Post-MVP |

---

## 4. How sync works (example)

1. Caregiver on 5174 creates “Evening medicine”, daily, 8:00 PM. `POST /reminders` writes Postgres `reminders`.
2. Elderly app is online. `runSyncCycle()` (on `online`, interval, and after login) does **push then pull**:
   - `POST /sync/batch` flushes Dexie `outbox` (pending game sessions + reminder acks). Failed items use exponential backoff: 30s, 1m, 2m … cap 1h.
   - `GET /sync/status?since=<watermark>` returns reminders and memories newer than the cursor. Cursor is `localStorage` key `smriti.sync.nextSince:<userId>` and only advances after Dexie write succeeds.
3. Elderly Reminders screen shows the new row (account-scoped Dexie `reminders`).
4. She taps **Done**. Local row is marked done; an `outbox` item `kind: reminder_ack` is queued; if online, `/sync/batch` calls acknowledge.
5. Backend `acknowledge_reminder`: sets `last_acknowledged_at`. If `recurrence_rule` is `daily` or `weekly`, `scheduled_time` rolls to the next slot after *now* (missed days are skipped). `once` stays put.
6. Dashboard refresh reads the same row: status “done”, next occurrence tomorrow 8:00 PM.

Game sessions: finish or quit → Dexie `sessions` + outbox `game_session` → `POST /sync/batch` or `/game-sessions` → Postgres `game_sessions` → dashboard Progress.

Auth is scoped: every Dexie read/write checks the active `userId`. Switching accounts does not leak the previous outbox.

---

## 5. What works offline / what needs network

Checked against Dexie (`smriti_elderly`), outbox kinds `game_session` + `reminder_ack`, `runSyncCycle()` (push then pull; no-ops when `!navigator.onLine`), reminder ack paths, caregiver create/upload fetch, TTS/STT clients, and elderly unit tests (`gameSessionSave` offline queue, reminder ack isolation). This pass also hit a local API: `GET /health` 200, elderly demo login returned a JWT, `GET /voice/status` 200 (`bhashini_assamese_tts` true — keys present locally; Assamese audio was **not** listened to). **Not** a live airplane-mode phone demo.

| Works without network (after a first online visit / login) | Needs network |
|---|---|
| Open the installed / cached PWA shell (Workbox precache: shell, game PNGs, cultural fallback photo) | **First elderly login** — `POST /auth/user/login`. A paired device can reuse a stored JWT if that fetch throws |
| Play games. Finish or quit → Dexie `sessions` + outbox `game_session` (tested offline: no `fetch`) | Flush outbox — `POST /sync/batch` (or per-item `/game-sessions`, `/reminders/:id/acknowledge`) |
| See last-pulled reminders. Tap **Done** → local `done` + outbox `reminder_ack` | **Create a reminder** — caregiver dashboard only, `POST /reminders` |
| Cultural memories shipped in the content pack | **Upload a family photo** — caregiver `FormData` POST + files on the API `/uploads` host |
| Family photos already in Dexie / Workbox `smriti-family-photos-v2` (`CacheFirst` on `/uploads/`) | Pull new reminders and photo metadata — `GET /sync/status?since=` |
| English Web Speech TTS (local browser voices when the engine has them) | **Assamese TTS** — Bhashini proxy unless that exact clip is already in the Cache API (`tts.smriti.local/clip/…`) |
| | **STT** (Home tap-to-speak) — Chrome `webkitSpeechRecognition`, `en-IN` only; typical cloud ASR needs Chrome + network |

**Also needs network:** caregiver login, dashboard charts/progress, Story Mode is static but live stats are not.

**Honest limits (do not claim):** no service-worker `sync` event handler; reminder banners need the PWA page (or its SW registration) alive; not a closed-app alarm clock; no Web Push subscription.

**Back online:** `useOfflineSync` runs `runSyncCycle()` on `online`, focus, visibility, a 60s interval, and after login — flush outbox, then incremental pull. Failed outbox items back off 30s, 1m, 2m … cap 1h.

---

## 6. Where every piece of data lives

### Dexie (`smriti_elderly` — `apps/elderly-app/src/db/dexie.ts`)

| Table | Contents |
|---|---|
| `sessions` | Game telemetry, `userId`-scoped |
| `reminders` | Pulled reminders + local ack flag |
| `memoryItems` | Family photo metadata cache |
| `outbox` | `game_session` and `reminder_ack` pending writes + `attempts` / `nextAttemptAt` |
| `paired` | Offline re-login metadata |

### `localStorage` / `sessionStorage`

| Key | Purpose |
|---|---|
| `smriti.access` | JWT (both stores) |
| `smriti.userId` | Active elderly id |
| `smriti.paired` | “has logged in on this device” |
| `smriti.deviceId` | Stable device id for `/sync/batch` |
| `smriti.language` | `en` \| `as` |
| `smriti.textSize` | comfortable \| large |
| `smriti.voice` / `smriti.voiceRate` | companion TTS toggle + speed |
| `smriti.sync.nextSince:<userId>` | Incremental pull cursor |
| `smriti.splash` (session) | Splash already shown this tab |
| `smriti.lastResult` / `smriti.lastGame*` (session) | Result screen |
| `smriti.spoke.<id>` | Speak-once-per-session |
| `smriti.lastGame` | Last game path |
| `smriti.reminders` | **Legacy only** — migrated into Dexie, do not write new data here |

### Postgres (Render / local Docker)

| Table | Role |
|---|---|
| `users` | Elderly profile + PIN hash |
| `caregivers` | Caregiver email/phone + password hash |
| `caregiver_user_links` | Pairing / RBAC |
| `refresh_tokens` | Refresh JWT |
| `reminders` | Schedule, `recurrence_rule`, `last_acknowledged_at` |
| `memory_items` | Photo metadata + `/uploads/...` path |
| `games` | Catalog (7 types) |
| `game_sessions` | Telemetry; idempotent on `client_generated_id` |
| `sync_events` | Batch audit |
| `alerts`, `performance_metrics` | **Schema only — no live API.** Do not demo these |

### Disk / cache

| Place | What |
|---|---|
| `UPLOAD_DIR` (local `apps/backend/uploads/`, Render ephemeral or `/var/data/uploads`) | Family JPEGs |
| Workbox cache `smriti-family-photos-v2` | Pulled `/uploads/` images |
| Cache API (`tts.smriti.local/clip/…`) | Bhashini audio clips so Assamese TTS is not re-fetched every screen |

---

## 7. Recurrence, adaptive games, RBAC

**Recurrence.** Caregiver picker: once / daily / weekly. Values stored as `once|daily|weekly`. Ack of daily/weekly calls `next_occurrence()` (whole days, skip missed slots). Caregiver PATCH of `scheduled_time` clears `last_acknowledged_at` (re-arm).

**Adaptive games.** Each game reads last sessions, applies 3-up/2-down, then changes mechanics (more pairs, more distractors, larger maze, two-step market sums). Quit snapshots still write a session with `completed_or_quit=quit` so the dashboard is honest.

**RBAC.** Elderly JWT can only ack own reminders and post own sessions. Caregiver JWT can only mutate linked patients (`verify_user_access`). Cross-user replay of `client_generated_id` is rejected.

---

## 8. Demo credentials and 10-minute flow

Seed (idempotent, also runs on Render boot): `python scripts/seed_judge_demo.py`

| App | Login |
|---|---|
| Caregiver | `demo@smriti.local` or `9876543210` / `SmritiJudge2026` |
| Elderly | phone `9123456789` / PIN `2468` |

**10 minutes**

1. Dashboard login → Overview (linked patient, seeded sessions).
2. Memories: “Family at the tea garden” image must load from the **API** host, not vercel.app.
3. Reminders → add **daily**, a few minutes from now (1–12 + AM/PM picker).
4. Elderly login → Home shows next reminder → Reminders → **Done**.
5. Dashboard refresh: row is done; next time is tomorrow.
6. Elderly: play Memory Match or Market Bargain to the end.
7. Dashboard Progress: new session appears.
8. Settings: Assamese + large text + voice. Bhashini line only if keys are set.
9. Optional: airplane mode, open a game, come back online — outbox drains.
10. `/story` on the dashboard (no login) for the narrative.

---

## 9. Deploy (pointer)

Full click-path: [`DEPLOY.md`](DEPLOY.md).

Teammates must set:

**Render `smriti-api`**

```
ENV=production
DEBUG=false
DATABASE_URL          (from smriti-db, postgres:// is normalised to postgresql://)
JWT_SECRET_KEY        (generateValue — do not paste a short secret)
ALLOWED_ORIGINS=https://<elderly>.vercel.app,https://<caregiver>.vercel.app
UPLOAD_DIR=uploads    (or /var/data/uploads if you enable the disk)
BHASHINI_API_KEY=     (optional)
BHASHINI_TTS_SERVICE_ID=
```

**Vercel elderly** (`apps/elderly-app`)

```
VITE_API_URL=https://<api>.onrender.com/api/v1
VITE_DEFAULT_LANGUAGE=as
```

**Vercel caregiver** (`apps/caregiver-dashboard`)

```
VITE_API_URL=https://<api>.onrender.com/api/v1
VITE_ELDERLY_APP_URL=https://<elderly>.vercel.app
```

Then paste the two Vercel origins into Render `ALLOWED_ORIGINS` (no trailing slash).

---

## 10. Install as PWA (Add to Home Screen)

There is **no APK**. The elderly app is a Progressive Web App only.

After the elderly Vercel URL is live:

1. **Android / Chrome** — open `https://<elderly>.vercel.app` → ⋮ → **Add to Home screen** / **Install app**.
2. **iPhone / Safari** — open the same URL → Share → **Add to Home Screen**.

Manifest already has `id`, `name`, `start_url`, `display: standalone`, `orientation: portrait`, 192/512 `any` + `maskable` icons. `vercel.json` serves `sw.js` and the manifest with `no-cache`.

---

## 11. Honest gaps (do not claim these)

- Public Render + Vercel URLs are **configured, not verified in this pass**. First request to a sleeping free Render instance takes 30–60s.
- Free Render web has **no persistent disk**; uploaded photos die on restart. Seed photo is rewritten on boot.
- Bhashini Assamese audio on a deployed host is **unverified** until keys are set and a teammate hears it.
- Reminder alerts need the PWA page (or its SW registration) alive. Not a closed-app alarm clock.
- `alerts` / `performance_metrics` tables have no API.
- Assamese `as.json` has not had a community speaker review.
- No DPDP legal review. No 60-person elder playtest.

---

## 12. Local ports and git

| Service | Port |
|---|---|
| Elderly Vite | 5173 |
| Caregiver Vite | 5174 |
| FastAPI | 8000 |
| Postgres (Docker `smriti-postgres`) | host **5433** → container 5432 |

Git: product work is pushed to **Anirudh’s** remote `anirudh` → https://github.com/AnirudhPratapSinghYadav/SIH2026.git  
Do **not** push to `origin` (`Rehan-2024/smriti-`) unless a teammate explicitly asks.
