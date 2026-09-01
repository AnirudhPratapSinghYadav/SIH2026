import { useCallback, useEffect, useState } from "react";

import { acknowledgeReminder, loadRemindersFromCache, syncReminders } from "../api/reminders";
import { useI18n } from "../context/LanguageContext";
import type { ReminderCacheRow } from "../db/dexie";
import { INBOUND_SYNC_EVENT } from "../lib/syncEvents";

export function useReminders() {
  const { language } = useI18n();
  const [items, setItems] = useState<ReminderCacheRow[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const rows = await syncReminders(language);
    setItems(rows);
    setLoading(false);
  }, [language]);

  useEffect(() => {
    void refresh();
    const onSync = () => void refresh();
    window.addEventListener(INBOUND_SYNC_EVENT, onSync);
    return () => window.removeEventListener(INBOUND_SYNC_EVENT, onSync);
  }, [refresh]);

  const markDone = useCallback(
    async (id: string) => {
      const rows = await acknowledgeReminder(id, language);
      setItems(rows.length ? rows : await loadRemindersFromCache(language));
    },
    [language],
  );

  return { items, loading, markDone, refresh };
}
