import { useEffect, useState } from "react";

import { loadReminders, type RemindersBundle } from "../api/reminders";
import { PATIENT_CHANGE_EVENT } from "../api/patients";
import { LiveSyncBadge } from "../components/LiveSyncBadge";
import { Notice } from "../components/Notice";
import { PageHeader } from "../components/PageHeader";
import { Skeleton } from "../components/Skeleton";

export function Alerts() {
  const [bundle, setBundle] = useState<RemindersBundle | null>(null);
  const [lastSync, setLastSync] = useState<number | null>(null);

  async function refresh() {
    setBundle(await loadReminders());
    setLastSync(Date.now());
  }

  useEffect(() => {
    void refresh();
    const onPatientChange = () => void refresh();
    window.addEventListener(PATIENT_CHANGE_EVENT, onPatientChange);
    const interval = window.setInterval(() => void refresh(), 30_000);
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
  }, []);

  if (!bundle) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    );
  }

  const missed = bundle.rows.filter((row) => row.missed);

  return (
    <>
      <PageHeader title="Alert History" hint="Calm notes only. Absence of alerts is good news." />

      <LiveSyncBadge
        isLive={bundle.source === "live"}
        lastSync={lastSync}
        onRefresh={() => void refresh()}
      />

      {bundle.source === "demo" ? (
        <div className="mb-5">
          <Notice>{bundle.label}</Notice>
        </div>
      ) : null}

      {missed.length === 0 ? (
        <div className="rounded-xl border border-dashed border-tea-garden/40 bg-tea-garden/5 p-8 text-center">
          <p className="font-medium text-tea-garden">No alerts yet.</p>
          <p className="mt-1 text-sm text-tea-garden/80">This is a good thing. All routines are on track.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {missed.map((row) => (
            <div
              key={row.id}
              className="flex items-start gap-4 rounded-xl border border-gamosa-red/20 bg-white p-4 shadow-sm"
            >
              <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-gamosa-red" />
              <div>
                <p className="font-medium text-deep-hill">{row.title} was missed.</p>
                <p className="mt-0.5 text-sm text-mist-blue">Scheduled for {row.time}.</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
