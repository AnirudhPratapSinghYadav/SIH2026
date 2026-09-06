# Smriti — deploy guide (Render + Vercel + PWA)

Teammate product map (problem statement → what we built): [`JUDGE_AND_TEAM.md`](JUDGE_AND_TEAM.md).

## 3-act host flow (do this in order)

You host Vercel + Render yourselves. There is **no APK in this repo** and none is built here.

| Act | What | Where | When |
|---|---|---|---|
| **A** | FastAPI + Postgres | Render Blueprint (`render.yaml`) | First |
| **B** | Two Vite apps | Two Vercel projects (elderly + dashboard) | After the API URL exists |
| **C** | Install the elderly app | PWA **Add to Home Screen** on the elderly HTTPS URL | After elderly Vercel is live |
| **D** | Play Store TWA APK | bubblewrap / PWABuilder pointing at that HTTPS URL | **Later** — only after the elderly Vercel URL is known |

**Act D is later.** The APK is a Trusted Web Activity wrapper around the hosted elderly PWA. It does **not** embed FastAPI, does **not** ship `android/`, and cannot be built until `https://<elderly>.vercel.app` exists.

Details for each act are below.

---

## Host the elderly app on Vercel? **Yes.**

**Yes — put the elderly PWA on Vercel**, and the caregiver dashboard on a **second** Vercel project. Render is for **FastAPI + Postgres only**.

Why:

- The elderly app is a **static Vite PWA**. It needs **HTTPS** and the **same origin** for the service worker (`sw.js` + `manifest.webmanifest`). Vercel gives that out of the box.
- A PWA service worker cannot reliably control a site if you mix origins or serve the SPA from a Python host that is also the API.
- Render free web is the right place for **uvicorn + Alembic + Postgres + `/uploads`**, not for two Vite apps.
- Two Vercel projects keep elderly (`apps/elderly-app`) and dashboard (`apps/caregiver-dashboard`) on separate HTTPS origins so CORS on Render is a simple two-item list.

**Topology: two Vercel projects + one Render API.** Do not host the elderly app on Render.

Target topology:

| Piece | Host | Config file |
|---|---|---|
| FastAPI API + Postgres | Render (Blueprint) | `render.yaml` (repo root) |
| Caregiver dashboard (Vite SPA) | Vercel project #1 | `apps/caregiver-dashboard/vercel.json` |
| Elderly PWA (Vite + service worker) | Vercel project #2 | `apps/elderly-app/vercel.json` |

Pick the Vercel project names **before** you start — they become the public URLs and go into
CORS. The defaults used everywhere below:

```
https://smriti-elderly.vercel.app        (elderly PWA)
https://smriti-caregiver.vercel.app      (caregiver dashboard)
https://smriti-api.onrender.com          (API; Render may append a suffix, e.g. smriti-api-xxxx)
```

If Vercel/Render gives you different hostnames, substitute them everywhere they appear.

---

## 1. Act A — API + Postgres on Render (≈10 min)

1. Push the repo to GitHub (`main`).
2. Render dashboard → **New → Blueprint** → select the repo → Render reads `render.yaml`
   and shows one web service (`smriti-api`) and one Postgres (`smriti-db`).
3. Blueprint prompts for the `sync: false` env vars:
   - `ALLOWED_ORIGINS` — comma-separated, **no trailing slashes**. Put a placeholder now
     and update after step 2/3, or enter the final values if you already know them:
     `https://smriti-elderly.vercel.app,https://smriti-caregiver.vercel.app`
   - `BHASHINI_API_KEY`, `BHASHINI_TTS_SERVICE_ID` — optional (leave blank → Web Speech fallback).
   `JWT_SECRET_KEY` is auto-generated (`generateValue: true`), `DATABASE_URL` is wired from the
   database (`fromDatabase`), `ENV=production`, `DEBUG=false`, `PYTHON_VERSION=3.12.10`.
4. **Apply**. First deploy takes ~3–5 min. The start command runs, in order:
   `alembic upgrade head` → `python ../../scripts/seed_judge_demo.py` (idempotent judge accounts,
   reminders, 14 demo sessions, demo family photo) → `uvicorn`.
   Health check path: `/health`.
5. Verify:
   ```
   https://smriti-api.onrender.com/health        → {"status":"ok","service":"smriti-api"}
   https://smriti-api.onrender.com/docs          → Swagger UI
   https://smriti-api.onrender.com/api/v1/voice/status   → bhashini_assamese_tts true/false
   ```
6. Copy the service URL. The frontends need `<url>/api/v1`.

Notes
- `postgres://` URLs from Render are normalised to `postgresql://` in `app/core/config.py`.
- Free web services have an **ephemeral disk**: caregiver-uploaded photos vanish on
  redeploy/restart. The demo photo is re-created on every boot by the seed. To persist uploads,
  set `plan: starter` and un-comment the `disk:` block in `render.yaml`, then set
  `UPLOAD_DIR=/var/data/uploads`.
- Free instances sleep after 15 min idle; the first request takes ~30–60 s. Open `/health`
  from your phone before walking up to the judges.

### Re-running the demo seed manually

The seed runs on every boot, so this is only needed if you wiped data. From your laptop,
using Render's **External** connection string (Database → Connect → External):

```powershell
cd apps\backend
$env:DATABASE_URL = "postgres://smriti:<password>@<host>.singapore-postgres.render.com/smriti"
.\.venv\Scripts\python.exe ..\..\scripts\seed_judge_demo.py
```

(Or from Render's Shell tab on paid plans: `python ../../scripts/seed_judge_demo.py`.)

---

## 2. Act B — Caregiver dashboard on Vercel (≈5 min)

Vercel → **Add New → Project** → import the GitHub repo.

| Setting | Value |
|---|---|
| Project name | `smriti-caregiver` |
| Framework preset | Vite |
| **Root Directory** | `apps/caregiver-dashboard` |
| Build command | `npm run build` (from `vercel.json`) |
| Output directory | `dist` (from `vercel.json`) |
| Install command | `npm ci` |
| Node.js version | 20.x |

Environment variables (Production + Preview):

```
VITE_API_URL=https://smriti-api.onrender.com/api/v1
VITE_ELDERLY_APP_URL=https://smriti-elderly.vercel.app
```

Deploy. `vercel.json` already contains the SPA rewrite (`/(.*) → /index.html`), immutable
caching for `/assets/*`, and `no-cache` for `index.html`.

## 3. Act B — Elderly PWA on Vercel (≈5 min)

Same flow, second project:

| Setting | Value |
|---|---|
| Project name | `smriti-elderly` |
| Framework preset | Vite |
| **Root Directory** | `apps/elderly-app` |
| Build command | `npm run build` (runs `tsc`, `vite build`, then `verify:pwa`) |
| Output directory | `dist` |
| Node.js version | 20.x |

Environment variables:

```
VITE_API_URL=https://smriti-api.onrender.com/api/v1
VITE_DEFAULT_LANGUAGE=as
```

`vercel.json` adds the SPA rewrite plus PWA-specific headers: `sw.js` and
`manifest.webmanifest` are `no-cache`, `Service-Worker-Allowed: /`, hashed `/assets/*`
are immutable. There is **no APK** and no Digital Asset Links / TWA file.

Verify after deploy:
```
https://smriti-elderly.vercel.app/manifest.webmanifest      (id "/", orientation portrait, maskable icons)
https://smriti-elderly.vercel.app/sw.js                     (200, application/javascript)
```
Chrome DevTools → Application → Manifest should show "Installable" with no errors.

## 4. Close the CORS loop on Render

Render → `smriti-api` → **Environment** → `ALLOWED_ORIGINS`:

```
https://smriti-elderly.vercel.app,https://smriti-caregiver.vercel.app
```

Save → Render redeploys (~2 min). Add Vercel preview URLs too if you demo from a preview
deployment. A browser error like *"CORS … Disallowed CORS origin"* means this list is wrong.

## 5. Demo data

Already seeded at boot (step 1). Credentials:

| App | Login |
|---|---|
| Caregiver dashboard | `demo@smriti.local` or `9876543210` / `SmritiJudge2026` |
| Elderly app | phone `9123456789` / PIN `2468` |

---

## 6. Act C — Install as PWA (Add to Home Screen)

There is **no APK in this step**. Judges and family install the elderly app from the live HTTPS URL.

After `https://smriti-elderly.vercel.app` is live:

1. **Android / Chrome** — open the elderly URL → ⋮ → **Add to Home screen** / **Install app** → confirm.
2. **iPhone / Safari** — open the elderly URL → Share → **Add to Home Screen**.

The installable manifest already has `id`, `name`, `short_name`, `start_url`, `scope`,
`display: standalone`, portrait orientation, colours, and 192/512 `any` + `maskable` icons.
`vercel.json` serves `sw.js` and `manifest.webmanifest` with `no-cache`. A Vercel redeploy
updates the installed PWA on the next visit (service worker `autoUpdate`).

---

## 6b. Act D (later) — Play Store TWA APK

Do this **only after** the elderly Vercel URL is known and HTTPS.

1. Confirm `https://smriti-elderly.vercel.app` (or your real hostname) opens, `manifest.webmanifest` and `sw.js` return 200, and Chrome shows the app as installable.
2. Build a Trusted Web Activity with **bubblewrap** or **PWABuilder**, pointing at that HTTPS URL as `start_url` / launch URL.
3. The APK is a thin Chrome wrapper. It does **not** embed FastAPI, Postgres, or the Render API. The phone still talks to Render over HTTPS.
4. Do **not** recreate `android/` in this repo until that URL is final. Digital Asset Links (`/.well-known/assetlinks.json`) go on the **elderly Vercel origin**, not on Render.

---

## 7. Smoke test (run on the real URLs before the demo)

- [ ] `GET /health` on Render → `ok`; `/docs` loads.
- [ ] Caregiver dashboard: login `demo@smriti.local` / `SmritiJudge2026` → Overview shows the linked patient and 14 sessions in the chart.
- [ ] Dashboard → Memories: the seeded "Family at the tea garden" photo renders (image URL is on the **Render** origin, not vercel.app).
- [ ] Dashboard → Reminders: create a **daily** reminder for a few minutes from now.
- [ ] Elderly PWA (phone, Add to Home Screen): login `9123456789` / PIN `2468` → Reminders shows the new one → **Mark done**.
- [ ] Dashboard → Reminders: it shows *done* and the next occurrence rolled to **tomorrow**.
- [ ] Elderly PWA: play one game (e.g. Memory Match) to the end.
- [ ] Dashboard → Progress: the new session appears (accuracy/duration).
- [ ] Elderly PWA: Settings → voice status matches Bhashini keys (Assamese active only if keys set on Render).
- [ ] Airplane mode on the phone: elderly app still opens, cached photo and games work; sync catches up when back online.
- [ ] Chrome on Android → ⋮ → **Add to Home screen** / **Install app** works (manifest + SW valid).

## 8. Troubleshooting

| Symptom | Fix |
|---|---|
| Browser console: `CORS … Disallowed CORS origin` | Add the exact frontend origin (scheme + host, no slash) to `ALLOWED_ORIGINS` on Render. |
| API 500 on first boot, logs mention `postgres://` | Should not happen (normalised in config); confirm `DATABASE_URL` came from `fromDatabase`. |
| `JWT_SECRET_KEY must be at least 32 characters` on boot | `ENV=production` requires a strong secret; keep `generateValue: true` or set ≥32 random chars. |
| Memories page shows broken images | `VITE_API_URL` must end in `/api/v1`; images resolve to `<API origin>/uploads/...`. |
| Elderly app shows old UI after deploy | Service worker is `autoUpdate`; hard-refresh or reopen; `sw.js` is `no-cache` on Vercel. |
| Install app is missing on Android | Open the live HTTPS elderly URL in Chrome (not an in-app browser); confirm `manifest.webmanifest` and `sw.js` return 200. |
| Render free instance is slow to respond | Cold start; hit `/health` a minute before the demo. |
