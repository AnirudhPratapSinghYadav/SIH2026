import { useEffect, useState } from "react";

import { recentSessionsForGame } from "../db/syncOutbox";
import { ADAPTIVE_REFRESH_EVENT } from "../lib/adaptiveEvents";
import { playedToday } from "../lib/doneToday";

/** Which games already have a completed local session today (for the "done today" tick — no scores). */
export function useDoneToday(gameTypes: string[]): Set<string> {
  const [done, setDone] = useState<Set<string>>(() => new Set());
  const key = gameTypes.join("|");

  useEffect(() => {
    let cancelled = false;
    const types = key ? key.split("|") : [];
    async function load() {
      const next = new Set<string>();
      await Promise.all(
        types.map(async (type) => {
          try {
            const rows = await recentSessionsForGame(type);
            if (playedToday(rows)) {
              next.add(type);
            }
          } catch {
            // Local DB unavailable — simply show no ticks.
          }
        }),
      );
      if (!cancelled) {
        setDone(next);
      }
    }
    void load();
    const onRecorded = () => void load();
    window.addEventListener(ADAPTIVE_REFRESH_EVENT, onRecorded);
    return () => {
      cancelled = true;
      window.removeEventListener(ADAPTIVE_REFRESH_EVENT, onRecorded);
    };
  }, [key]);

  return done;
}
