import { useEffect, useState } from "react";

import { loadReminders, type RemindersBundle } from "../api/reminders";
import { PATIENT_CHANGE_EVENT } from "../api/patients";
import { Notice } from "../components/Notice";
import { PageHeader } from "../components/PageHeader";
import { Skeleton } from "../components/Skeleton";

export function Alerts() {
  const [bundle, setBundle] = useState<RemindersBundle | null>(null);

  async function refresh() {
    setBundle(await loadReminders());
  }

  useEffect(() => {
    void refresh();
    const onPatientChange = () => void refresh();
    window.addEventListener(PATIENT_CHANGE_EVENT, onPatientChange);
    return () => window.removeEventListener(PATIENT_CHANGE_EVENT, onPatientChange);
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
      {bundle.source === "demo" ? (
        <div className="mb-5"><Notice>{bundle.label}</Notice></div>
      ) : null}
      
      {missed.length === 0 ? (
        <div className="rounded-xl border border-dashed border-tea-garden/40 bg-tea-garden/5 p-8 text-center">
          <p className="text-tea-garden font-medium">No alerts yet.</p>
          <p className="text-sm text-tea-garden/80 mt-1">This is a good thing. All routines are on track.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {missed.map((row) => (
            <div key={row.id} className="rounded-xl border border-gamosa-red/20 bg-white p-4 shadow-sm flex items-start gap-4">
              <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-gamosa-red" />
              <div>
                <p className="font-medium text-deep-hill">{row.title} was missed.</p>
                <p className="text-sm text-mist-blue mt-0.5">Scheduled for {row.time}.</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
