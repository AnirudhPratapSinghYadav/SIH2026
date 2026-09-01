# Smriti Gap Matrix — honest status (2026-09-01)

Cross-check against SIH26003 PDF, codebase, and judge demo path.  
**Legend:** ✅ Done · ⚠️ Partial · ❌ Not started

| # | Requirement | Status | Evidence | Gap / next step |
|---|-------------|--------|----------|-----------------|
| 1 | 6 cognitive game domains | ✅ | Memory match, attention, sequencing, naming, arithmetic, path maze | — |
| 2 | Face / family recall | ✅ | `face_recall` + caregiver photo upload + `peopleTagged` | Memory grid thumbnails optional polish |
| 3 | Adaptive difficulty | ✅ | `lib/adaptive.ts` + backend staircase | — |
| 4 | Assamese + English UI | ✅ | `i18n/en.json`, `i18n/as.json` | — |
| 5 | Voice (TTS/STT) | ⚠️ | Web Speech + optional Bhashini | Assamese TTS quality; needs Bhashini keys |
| 6 | Cultural content pack | ✅ | `culturalPack.ts` + backend seed | More Assamese assets post-SIH |
| 7 | Reminders (caregiver → elderly) | ✅ | API + Dexie + daily/weekly recurrence + ack sync | Push notifications when app closed |
| 8 | Caregiver dashboard | ✅ | Srujana UI merged + 30s live refresh + mobile nav | Photo previews in Memories grid |
| 9 | Live bisync (sessions, reminders, photos) | ✅ | Outbox + inbound pull + liveCache | WebSocket optional |
| 10 | Offline-first elderly PWA | ⚠️ | Dexie + SW + outbox + photo blob cache | Rehearse full airplane demo |
| 11 | Elder-friendly UX | ✅ | Large text default, 56px targets, idle nudge | Formal elder playtest log |
| 12 | Auth (caregiver + elderly) | ✅ | JWT + phone normalize + seed reset | Rate-limit: restart backend if locked |
| 13 | Analytics / baseline | ✅ | 7d trends, session history, expandable rows | — |
| 14 | DPDP consent on photo upload | ✅ | Checkbox on Memories upload | Legal review post-SIH |
| 15 | Production deploy | ❌ | Docker + CI exist | Render/Vercel + Supabase + env secrets |
| 16 | Bhashini production voice | ❌ | Stub + docs | `BHASHINI_SETUP.md` |
| 17 | Clinical / diagnostic claims | ✅ N/A | Copy says "not a diagnosis" everywhere | Keep honest |

## Score summary

| Area | /10 |
|------|-----|
| Local judge demo (seed + both apps) | **8.5–9** |
| Elderly UX | **8.5** |
| Caregiver dashboard | **9** |
| Auth reliability | **8.5** |
| Voice (without Bhashini keys) | **5** |
| Production readiness | **5** |
| **Overall product** | **8.5** |

## Blockers before claiming 10/10

1. Run full 10-minute judge script twice without failure (`JUDGE_DEMO_SCRIPT.md`).
2. Deploy public URLs (API + both frontends).
3. Bhashini keys on backend for Assamese TTS demo.
4. One real elder playtest note in `docs/playtest/PLAYTEST.md`.
5. Memory photo thumbnails on caregiver grid.
