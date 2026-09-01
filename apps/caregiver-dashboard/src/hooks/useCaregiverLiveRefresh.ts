import { useCallback, useEffect, useState } from "react";

import { loadCaregiverAnalytics, type AnalyticsBundle } from "../api/analytics";
import { PATIENT_CHANGE_EVENT } from "../api/patients";
import { loadReminders, type RemindersBundle } from "../api/reminders";

const POLL_MS = 30_000;

export function useCaregiverLiveRefresh() {
  const [analytics, setAnalytics] = useState<AnalyticsBundle | null>(null);
  const [reminders, setReminders] = useState<RemindersBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastSync, setLastSync] = useState<number | null>(null);

  const refresh = useCallback(async () => {
    const [nextAnalytics, nextReminders] = await Promise.all([
      loadCaregiverAnalytics(),
      loadReminders(),
    ]);
    setAnalytics(nextAnalytics);
    setReminders(nextReminders);
    setLastSync(Date.now());
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
    const onPatientChange = () => void refresh();
    window.addEventListener(PATIENT_CHANGE_EVENT, onPatientChange);
    const interval = window.setInterval(() => void refresh(), POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void refresh();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener(PATIENT_CHANGE_EVENT, onPatientChange);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  const isLive = analytics?.source === "live" && reminders?.source === "live";

  return { analytics, reminders, loading, lastSync, isLive, refresh };
}
