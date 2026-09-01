import { useEffect, useState } from "react";

import { nextReminderFromApi } from "../api/reminders";
import type { ReminderCacheRow } from "../db/dexie";
import { useI18n } from "../context/LanguageContext";
import { INBOUND_SYNC_EVENT } from "../lib/syncEvents";

export function useHomeReminder(): ReminderCacheRow | undefined {
  const { language } = useI18n();
  const [live, setLive] = useState<ReminderCacheRow | undefined>();

  useEffect(() => {
    void nextReminderFromApi(language).then(setLive);
    const onSync = () => void nextReminderFromApi(language).then(setLive);
    window.addEventListener(INBOUND_SYNC_EVENT, onSync);
    return () => window.removeEventListener(INBOUND_SYNC_EVENT, onSync);
  }, [language]);

  return live;
}
