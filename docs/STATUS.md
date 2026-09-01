# Project status & roadmap — 2026-09-01

## Current status (merged build)

| Component | State |
|-----------|--------|
| **Backend API** | FastAPI on :8000 — auth, 7 games, sync, reminders, memories, analytics |
| **Elderly PWA** | :5173 — offline Dexie, inbound pull, 7 games, large-text UX |
| **Caregiver dashboard** | :5174 — Srujana enhanced UI + live 30s refresh + mobile nav |
| **Auth** | Phone normalize, JWT, demo seed resets passwords each run |
| **Bisync** | Outbound outbox + inbound pull + sessionStorage live cache on caregiver |
| **Docs** | SMRITI_MASTER, GAP_MATRIX, JUDGE_DEMO_SCRIPT, BHASHINI_SETUP |
| **CI** | pytest + vitest + build on push |

**Repos:**

- **Anirudh (canonical):** `https://github.com/AnirudhPratapSinghYadav/SIH2026.git` — branch `main`
- **Team (Rehan):** `https://github.com/Rehan-2024/smriti-.git` — branch `feature/sih2026-final-build` + `main`

---

## What shipped in this sprint

1. Merged `origin/srujana-dashboard` (Overview timeline, Progress charts, Routine Manager, Memories grid).
2. Live sync layer (`useCaregiverLiveRefresh`, `liveCache`, `LiveSyncBadge`).
3. Auth fixes (`phone.py`, no fake caregiver offline login, login API URL hint).
4. Elderly bisync (inbound pull, game quit logging, idle nudge on games).
5. Missed reminder grace (30 min) on caregiver.
6. Memories upload requires person name for face recall.
7. Judge seed idempotent with credential reset.

---

## Future work (post-push priorities)

### P0 — Before final judging

- [ ] Run `JUDGE_DEMO_SCRIPT.md` end-to-end twice on one laptop + one phone.
- [ ] Deploy API (Render/Railway) + frontends (Vercel/Netlify) with env vars.
- [ ] Add memory photo `<img>` previews on caregiver Memories grid.
- [ ] Fill one row in `docs/playtest/PLAYTEST.md` after elder session.

### P1 — Polish

- [ ] Bhashini keys on hosted backend (`BHASHINI_SETUP.md`).
- [ ] Browser push notifications for missed reminders (caregiver).
- [ ] Code-split Recharts bundle (dashboard chunk >500kb warning).

### P2 — Post-SIH

- [ ] Supabase prod Postgres + RLS review.
- [ ] DPDP legal review of consent copy.
- [ ] More Assamese cultural assets in content pack.
- [ ] WebSocket or SSE for instant sync (replace 30s poll).

---

## Quick health check

```powershell
curl http://localhost:8000/health
python scripts/seed_judge_demo.py
# Caregiver login test: 9876543210 / SmritiJudge2026
```

If login hangs: `netstat -ano | findstr :8000` → kill stuck PID → restart uvicorn.
