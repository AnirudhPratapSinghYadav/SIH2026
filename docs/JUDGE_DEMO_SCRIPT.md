# Judge demo script — 10 minutes

**Prerequisites:** Postgres up, seed run, backend :8000, elderly :5173, caregiver :5174.

```bash
docker compose up -d postgres
cd apps/backend && alembic upgrade head
python ../../scripts/seed_judge_demo.py
uvicorn app.main:app --reload --port 8000
# separate terminals: npm run dev in elderly-app and caregiver-dashboard
```

| Role | Login |
|------|-------|
| Caregiver | `9876543210` or `demo@smriti.local` / `SmritiJudge2026` |
| Elderly | `9123456789` / PIN `2468` |

---

## Beat 1 — Story hook (1 min)

Open caregiver **Story Mode** at `/` (no login). Walk through: problem → two-app design → PDF checklist.

## Beat 2 — Caregiver dashboard (2 min)

1. Sign in caregiver.
2. **Overview:** today's timeline, at-a-glance stats, live sync badge (green pulse).
3. **Progress:** weekly accuracy chart + expand a session row (duration, hints, errors).

## Beat 3 — Create content on caregiver side (2 min)

1. **Memories:** upload family photo — title + **person name** (e.g. Priya) + DPDP consent.
2. **Reminders:** add daily medicine reminder for today.

## Beat 4 — Elderly app (3 min)

1. Sign in elderly PIN on phone or narrow browser.
2. Show large text, Assamese toggle if time.
3. Play **Face Recall** — photo from caregiver should appear.
4. Mark reminder **done** on Reminders screen.

## Beat 5 — Bisync proof (1 min)

Return to caregiver **Overview** or **Reminders** — within ~30s (or tap Refresh):

- Session appears in timeline / Progress.
- Reminder moves out of "Missed" if acknowledged on time.

## Beat 6 — Offline honesty (1 min)

Optional: toggle airplane mode on elderly, play one game, reconnect — sync bar shows flush.  
Say: "Dexie outbox; not magic — we queue and push when online."

## Closing line

> "Smriti is an offline-first cognitive companion for Assamese elders — seven games, family photos, caregiver sync — with honest limits: we don't diagnose, and Assamese voice improves with Bhashini keys."

---

## If something breaks

| Symptom | Fix |
|---------|-----|
| Login fails | Re-run seed; restart backend (clears rate limit) |
| "Cannot reach API" | Kill stuck process on :8000; restart uvicorn |
| Demo data not live | Check green Live badge; confirm `VITE_API_URL` |
| Face recall empty | Upload photo with person name on caregiver first |
