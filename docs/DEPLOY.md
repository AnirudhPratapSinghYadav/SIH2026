# Smriti — deploy guide (Render + Vercel + Android APK)

Teammate product map (problem statement → what we built): [`JUDGE_AND_TEAM.md`](JUDGE_AND_TEAM.md).

Target topology:

| Piece | Host | Config file |
|---|---|---|
| FastAPI API + Postgres | Render (Blueprint) | `render.yaml` (repo root) |
| Caregiver dashboard (Vite SPA) | Vercel project #1 | `apps/caregiver-dashboard/vercel.json` |
| Elderly PWA (Vite + service worker) | Vercel project #2 | `apps/elderly-app/vercel.json` |
| Android APK of the elderly PWA | Trusted Web Activity (Bubblewrap) or PWABuilder | `apps/elderly-app/android/twa-manifest.json`, `apps/elderly-app/public/.well-known/assetlinks.json` |

Pick the Vercel project names **before** you start — they become the public URLs and go into
CORS and the APK. The defaults used everywhere below:

```
https://smriti-elderly.vercel.app        (elderly PWA)
https://smriti-caregiver.vercel.app      (caregiver dashboard)
https://smriti-api.onrender.com          (API; Render may append a suffix, e.g. smriti-api-xxxx)
```

If Vercel/Render gives you different hostnames, substitute them everywhere they appear.

---

## 1. API + Postgres on Render (≈10 min)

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

## 2. Caregiver dashboard on Vercel (≈5 min)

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

## 3. Elderly PWA on Vercel (≈5 min)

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
`manifest.webmanifest` are `no-cache`, `Service-Worker-Allowed: /`, `.well-known/assetlinks.json`
is served as JSON, hashed `/assets/*` are immutable.

Verify after deploy:
```
https://smriti-elderly.vercel.app/manifest.webmanifest      (id "/", orientation portrait, maskable icons)
https://smriti-elderly.vercel.app/sw.js                     (200, application/javascript)
https://smriti-elderly.vercel.app/.well-known/assetlinks.json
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

## 6. Android APK

Both routes wrap the **public HTTPS** elderly URL in a Trusted Web Activity (TWA). The APK is a
thin Android shell; the app itself is the Vercel deployment, so a redeploy updates the "app"
without a new APK. Until Digital Asset Links are verified (step 6.3) Android shows a slim
browser bar at the top — the app still works.

### 6.1 Route A — Bubblewrap (already prepared on this laptop)

What exists locally (all on `D:` because `C:` is full):

| Item | Location |
|---|---|
| Bubblewrap CLI 1.25.0 | `D:\tools\bubblewrap\node_modules\@bubblewrap\cli\bin\bubblewrap.js` |
| Bubblewrap config (reuses JDK 17 + SDK) | `%USERPROFILE%\.bubblewrap\config.json` → `{"jdkPath":"D:\\jdk17","androidSdkPath":"D:\\Android\\Sdk"}` |
| JDK 17 (Temurin) | `C:\Program Files\Eclipse Adoptium\jdk-17.0.17.10-hotspot`; `D:\jdk17` is a junction to it (Bubblewrap breaks on the space in "Program Files" when it shells out to `apksigner`) |
| Android SDK (build-tools 34/36.0/36.1, platforms 30–36) | `D:\Android\Sdk` (`bin` is a junction to `cmdline-tools\latest\bin` so Bubblewrap's SDK check passes) |
| Gradle home (8.11.1 + AGP 8.9.1 cached) | `D:\.gradle` (`GRADLE_USER_HOME`) |
| TWA project + signing keystore | `D:\smriti-twa\` (`twa-manifest.json`, `smriti-elderly.keystore`, alias `smriti`, password `SmritiKey2026`) |
| Tracked copy of the TWA manifest | `apps/elderly-app/android/twa-manifest.json` |
| Built APK | `D:\smriti-twa\app-release-signed.apk` → copied to `apps/elderly-app/android/smriti-elderly-1.0.0.apk` |

The APK is built for `host: smriti-elderly.vercel.app`, package `in.smriti.elderly`.
**If your Vercel hostname differs**, rebuild (≈2 min, no downloads):

```powershell
cd D:\smriti-twa
# edit twa-manifest.json → "host": "<your>.vercel.app"; keep iconUrl reachable
#   (either the deployed https://<your>.vercel.app/icons/icon-512.png, or run
#    `npx vite preview --port 4173` in apps/elderly-app and use http://localhost:4173/icons/...)
$env:GRADLE_USER_HOME = "D:\.gradle"; $env:TEMP = "D:\Temp"; $env:TMP = "D:\Temp"
$env:BUBBLEWRAP_KEYSTORE_PASSWORD = "SmritiKey2026"; $env:BUBBLEWRAP_KEY_PASSWORD = "SmritiKey2026"
node D:\tools\bubblewrap\node_modules\@bubblewrap\cli\bin\bubblewrap.js update --skipVersionUpgrade
node D:\tools\bubblewrap\node_modules\@bubblewrap\cli\bin\bubblewrap.js build --skipPwaValidation
```

Install on a phone (USB debugging on):

```powershell
D:\Android\Sdk\platform-tools\adb.exe install -r D:\smriti-twa\app-release-signed.apk
```
or copy the APK to the phone (WhatsApp/Drive/USB) and open it → allow "install unknown apps".

### 6.2 Route B — PWABuilder (no local toolchain, needs the Vercel URL live)

1. Open <https://www.pwabuilder.com> → paste `https://smriti-elderly.vercel.app` → **Start**.
   The manifest already has everything PWABuilder scores: `id`, `name`, `short_name`,
   `start_url`, `scope`, `display: standalone`, `orientation: portrait`, `background_color`,
   `theme_color`, 192/512 `any` + `maskable` PNG icons, `description`, `categories`.
2. **Package for stores → Android** → options:
   - Package ID: `in.smriti.elderly`
   - App name: `Smriti`, Launcher name: `Smriti`
   - Version `1.0.0` / code `1`; Display: standalone; Fallback: Custom Tabs; Notifications: on
   - Signing key: **Create new** (download and keep the zip — you need it for updates)
3. **Download** → zip contains `Smriti.apk` (signed), `Smriti.aab`, `signing.keystore`,
   `signing-key-info.txt`, and `assetlinks.json`.
4. Install with `adb install -r Smriti.apk` or sideload.

### 6.3 Digital Asset Links (removes the browser bar)

`apps/elderly-app/public/.well-known/assetlinks.json` is **already filled in** for the
Bubblewrap APK above (package `in.smriti.elderly`, keystore `D:\smriti-twa\smriti-elderly.keystore`):

```
F7:F7:15:2C:C4:FF:2B:D6:14:28:16:81:89:B6:84:6C:34:34:5C:44:86:A2:EF:FA:F6:91:44:FF:87:4A:18:70
```

Nothing to do for Route A except deploy the elderly app so the file is served. Verify with
`https://smriti-elderly.vercel.app/.well-known/assetlinks.json`; the URL bar disappears on the
next APK launch (Android verifies on first start). Validator:
<https://developers.google.com/digital-asset-links/tools/generator>.

If you instead ship a **PWABuilder** APK (Route B) — or re-sign with a different keystore —
replace the fingerprint:

- PWABuilder: copy it from the downloaded `assetlinks.json` / `signing-key-info.txt`.
- Any keystore:
  ```powershell
  D:\jdk17\bin\keytool.exe -list -v -keystore <file>.keystore -alias <alias> -storepass <pw> | Select-String SHA256
  ```
  Multiple fingerprints may be listed in the `sha256_cert_fingerprints` array, so you can keep
  both the Bubblewrap and PWABuilder keys valid at once.

---

## 7. Smoke test (run on the real URLs before the demo)

- [ ] `GET /health` on Render → `ok`; `/docs` loads.
- [ ] Caregiver dashboard: login `demo@smriti.local` / `SmritiJudge2026` → Overview shows the linked patient and 14 sessions in the chart.
- [ ] Dashboard → Memories: the seeded "Family at the tea garden" photo renders (image URL is on the **Render** origin, not vercel.app).
- [ ] Dashboard → Reminders: create a **daily** reminder for a few minutes from now.
- [ ] Elderly PWA (phone/APK): login `9123456789` / PIN `2468` → Reminders shows the new one → **Mark done**.
- [ ] Dashboard → Reminders: it shows *done* and the next occurrence rolled to **tomorrow**.
- [ ] Elderly PWA: play one game (e.g. Memory Match) to the end.
- [ ] Dashboard → Progress: the new session appears (accuracy/duration).
- [ ] Elderly PWA: Settings → voice status matches Bhashini keys (Assamese active only if keys set on Render).
- [ ] Airplane mode on the phone: elderly app still opens, cached photo and games work; sync catches up when back online.
- [ ] Chrome on Android → ⋮ → "Install app" works (manifest + SW valid), or the APK launches full-screen.

## 8. Troubleshooting

| Symptom | Fix |
|---|---|
| Browser console: `CORS … Disallowed CORS origin` | Add the exact frontend origin (scheme + host, no slash) to `ALLOWED_ORIGINS` on Render. |
| API 500 on first boot, logs mention `postgres://` | Should not happen (normalised in config); confirm `DATABASE_URL` came from `fromDatabase`. |
| `JWT_SECRET_KEY must be at least 32 characters` on boot | `ENV=production` requires a strong secret; keep `generateValue: true` or set ≥32 random chars. |
| Memories page shows broken images | `VITE_API_URL` must end in `/api/v1`; images resolve to `<API origin>/uploads/...`. |
| Elderly app shows old UI after deploy | Service worker is `autoUpdate`; hard-refresh or reopen; `sw.js` is `no-cache` on Vercel. |
| APK opens with an address bar | Asset links not verified — step 6.3. |
| APK shows "site can't be reached" | The `host` baked into the APK isn't live yet; deploy the elderly PWA first (or rebuild with the right host). |
| Render free instance is slow to respond | Cold start; hit `/health` a minute before the demo. |
