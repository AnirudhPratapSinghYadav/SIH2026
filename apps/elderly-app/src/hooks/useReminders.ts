import { useCallback, useEffect, useRef } from "react";

import {
  acknowledgeReminder,
  loadRemindersFromCache,
  syncReminders,
} from "../api/reminders";
import { useI18n } from "../context/LanguageContext";
import type { ReminderCacheRow } from "../db/dexie";
import { captureAuthScopedSnapshot, isAuthScopedSnapshotCurrent } from "../lib/authLoadScope";
import { readAccessToken } from "../lib/authStorage";
import { useAuthScopedLoader } from "./useAuthScopedLoader";

export { shouldRefreshForPullEvent } from "./useAuthScopedLoader";

const EMPTY: ReminderCacheRow[] = [];

export function useReminders() {
  const { language } = useI18n();
  const previousLanguage = useRef(language);

  const loadCache = useCallback(() => loadRemindersFromCache(language), [language]);
  const { data: items, setData: setItems, loading, reload } = useAuthScopedLoader(loadCache, {
    initial: EMPTY,
  });

  // Titles are locale-specific server-side, so a language switch needs a real re-sync.
  useEffect(() => {
    if (previousLanguage.current === language) {
      return;
    }
    previousLanguage.current = language;
    if (!navigator.onLine || !readAccessToken()) {
      return;
    }
    const snapshot = captureAuthScopedSnapshot();
    void syncReminders(language).then((rows) => {
      if (!isAuthScopedSnapshotCurrent(snapshot)) {
        return;
      }
      setItems(rows);
    });
  }, [language, setItems]);

  const markDone = useCallback(
    async (id: string) => {
      const snapshot = captureAuthScopedSnapshot();
      const rows = await acknowledgeReminder(id, language);
      if (!isAuthScopedSnapshotCurrent(snapshot)) {
        return;
      }
      const nextRows = rows.length ? rows : await loadRemindersFromCache(language);
      if (!isAuthScopedSnapshotCurrent(snapshot)) {
        return;
      }
      setItems(nextRows);
    },
    [language, setItems],
  );

  const refresh = useCallback(async () => {
    const snapshot = captureAuthScopedSnapshot();
    if (navigator.onLine && readAccessToken()) {
      const rows = await syncReminders(language);
      if (!isAuthScopedSnapshotCurrent(snapshot)) {
        return;
      }
      setItems(rows);
      return;
    }
    await reload();
  }, [language, reload, setItems]);

  return { items, loading, markDone, refresh };
}
