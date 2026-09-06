import { useCallback } from "react";

import { loadRemindersFromCache } from "../api/reminders";
import type { ReminderCacheRow } from "../db/dexie";
import { useI18n } from "../context/LanguageContext";
import { pickNextHomeReminder } from "../lib/reminderMapping";
import { useAuthScopedLoader } from "./useAuthScopedLoader";

export function useHomeReminder(): ReminderCacheRow | undefined {
  const { language } = useI18n();

  const loadNext = useCallback(async () => {
    const rows = await loadRemindersFromCache(language);
    return pickNextHomeReminder(rows);
  }, [language]);

  const { data } = useAuthScopedLoader<ReminderCacheRow | undefined>(loadNext, {
    initial: undefined,
  });

  return data;
}
