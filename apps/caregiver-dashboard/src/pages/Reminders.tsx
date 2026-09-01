import { useEffect, useState } from "react";

import { PATIENT_CHANGE_EVENT } from "../api/patients";
import { loadReminders, updateReminder, deactivateReminder, createReminder } from "../api/reminders";
import { Notice } from "../components/Notice";
import { PageHeader } from "../components/PageHeader";
import { Skeleton } from "../components/Skeleton";
import { type ReminderRow } from "../data/demo";

function toLocalInput(iso?: string): string {
  if (!iso) {
    return "";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function isToday(iso?: string): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  const today = new Date();
  return d.getDate() === today.getDate() &&
    d.getMonth() === today.getMonth() &&
    d.getFullYear() === today.getFullYear();
}

function isPast(iso?: string): boolean {
  if (!iso) return false;
  return new Date(iso) < new Date();
}

export function Reminders() {
  const [bundle, setBundle] = useState<Awaited<ReturnType<typeof loadReminders>> | null>(null);
  const [title, setTitle] = useState("");
  const [when, setWhen] = useState("");
  const [recurrence, setRecurrence] = useState("once");
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editWhen, setEditWhen] = useState("");
  const [editRecurrence, setEditRecurrence] = useState("once");

  async function refresh() {
    setBundle(await loadReminders());
  }

  useEffect(() => {
    void refresh();
    const onPatientChange = () => void refresh();
    window.addEventListener(PATIENT_CHANGE_EVENT, onPatientChange);
    return () => window.removeEventListener(PATIENT_CHANGE_EVENT, onPatientChange);
  }, []);

  async function onCreate(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim() || !when) {
      return;
    }
    setBusy(true);
    const ok = await createReminder({
      titleEn: title.trim(),
      type: "custom",
      scheduledTime: new Date(when).toISOString(),
      recurrenceRule: recurrence,
    });
    setBusy(false);
    if (ok) {
      setTitle("");
      setWhen("");
      setRecurrence("once");
      await refresh();
    }
  }

  function startEdit(row: { id: string; title: string; scheduledTime?: string, recurrenceRule?: string | null }) {
    setEditingId(row.id);
    setEditTitle(row.title);
    setEditWhen(toLocalInput(row.scheduledTime));
    setEditRecurrence(row.recurrenceRule || "once");
  }

  async function saveEdit(reminderId: string) {
    if (!editTitle.trim() || !editWhen) {
      return;
    }
    setBusy(true);
    const ok = await updateReminder({
      reminderId,
      titleEn: editTitle.trim(),
      scheduledTime: new Date(editWhen).toISOString(),
      recurrenceRule: editRecurrence,
    });
    setBusy(false);
    if (ok) {
      setEditingId(null);
      await refresh();
    }
  }

  if (!bundle) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  // Categorization
  const missed = bundle.rows.filter(row => row.missed);
  const active = bundle.rows.filter(row => !row.missed && row.active !== false);


  const today = active.filter(row => isToday(row.scheduledTime));
  const upcoming = active.filter(row => !isToday(row.scheduledTime) && !isPast(row.scheduledTime));
  // Completed ones are active but in the past without being missed, OR inactive ones that were acknowledged. 
  // Let's just use inactive ones for history/completed, or if active and past but not missed.
  const completed = bundle.rows.filter(row => {
     if (row.missed) return false;
     return (row.active && isPast(row.scheduledTime)) || row.active === false;
  });

  const renderRow = (row: ReminderRow) => {
    if (editingId === row.id) {
      return (
        <article key={row.id} className="rounded-xl bg-white p-5 shadow-sm border border-mist-blue/20 space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block text-sm font-medium text-deep-hill">
              Title
              <input
                className="mt-1.5 w-full rounded-lg border border-mist-blue/30 px-3 py-2 focus:border-tea-garden focus:outline-none focus:ring-1 focus:ring-tea-garden"
                value={editTitle}
                onChange={(event) => setEditTitle(event.target.value)}
              />
            </label>
            <label className="block text-sm font-medium text-deep-hill">
              When
              <input
                type="datetime-local"
                className="mt-1.5 w-full rounded-lg border border-mist-blue/30 px-3 py-2 focus:border-tea-garden focus:outline-none focus:ring-1 focus:ring-tea-garden"
                value={editWhen}
                onChange={(event) => setEditWhen(event.target.value)}
              />
            </label>
            <label className="block text-sm font-medium text-deep-hill">
              Repeat
              <select
                className="mt-1.5 w-full rounded-lg border border-mist-blue/30 px-3 py-2 focus:border-tea-garden focus:outline-none focus:ring-1 focus:ring-tea-garden"
                value={editRecurrence}
                onChange={(event) => setEditRecurrence(event.target.value)}
              >
                <option value="once">Once</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
            </label>
          </div>
          <div className="flex gap-3 justify-end pt-2 border-t border-mist-blue/10">
            <button
              type="button"
              className="rounded-lg px-4 py-2 text-sm font-medium text-mist-blue hover:text-deep-hill transition-colors"
              onClick={() => setEditingId(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy || !editTitle.trim() || !editWhen}
              className="rounded-lg bg-tea-garden px-4 py-2 text-sm font-medium text-rice-white disabled:opacity-50 transition-opacity"
              onClick={() => void saveEdit(row.id)}
            >
              {busy ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </article>
      );
    }
    
    return (
      <article key={row.id} className="rounded-xl bg-white p-5 shadow-sm border border-mist-blue/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 group">
        <div>
          <div className="flex items-center gap-2">
            <p className="font-semibold text-deep-hill">{row.title}</p>
            {row.recurrenceRule && row.recurrenceRule !== 'once' && (
              <span className="text-xs bg-mist-blue/10 text-mist-blue px-2 py-0.5 rounded-full capitalize">
                {row.recurrenceRule}
              </span>
            )}
          </div>
          <p className="text-sm text-mist-blue mt-0.5">{row.time}</p>
        </div>
        {bundle.source === "live" ? (
          <div className="flex gap-4 sm:opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              type="button"
              className="text-sm font-medium text-tea-garden hover:underline"
              onClick={() => startEdit(row)}
            >
              Edit
            </button>
            <button
              type="button"
              disabled={busy}
              className="text-sm font-medium text-gamosa-red hover:underline disabled:opacity-50"
              onClick={() => void deactivateReminder(row.id).then(refresh)}
            >
              Deactivate
            </button>
          </div>
        ) : null}
      </article>
    );
  };

  return (
    <>
      <PageHeader
        title="Routine Manager"
        hint="Create and edit routine items. The elderly app only marks done."
      />
      {bundle.source === "demo" ? <div className="mb-5"><Notice>{bundle.label}</Notice></div> : null}
      
      <form onSubmit={onCreate} className="mb-8 space-y-4 rounded-xl bg-white p-5 shadow-sm border border-mist-blue/10">
        <h2 className="font-semibold text-deep-hill">Add New Reminder</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block text-sm font-medium text-deep-hill">
            Title
            <input
              className="mt-1.5 w-full rounded-lg border border-mist-blue/30 px-3 py-2 focus:border-tea-garden focus:outline-none focus:ring-1 focus:ring-tea-garden transition-colors"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Evening medicine"
            />
          </label>
          <label className="block text-sm font-medium text-deep-hill">
            When
            <input
              type="datetime-local"
              className="mt-1.5 w-full rounded-lg border border-mist-blue/30 px-3 py-2 focus:border-tea-garden focus:outline-none focus:ring-1 focus:ring-tea-garden transition-colors"
              value={when}
              onChange={(event) => setWhen(event.target.value)}
            />
          </label>
          <label className="block text-sm font-medium text-deep-hill">
            Repeat
            <select
              className="mt-1.5 w-full rounded-lg border border-mist-blue/30 px-3 py-2 focus:border-tea-garden focus:outline-none focus:ring-1 focus:ring-tea-garden transition-colors"
              value={recurrence}
              onChange={(event) => setRecurrence(event.target.value)}
            >
              <option value="once">Once</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
          </label>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={busy || !title.trim() || !when}
            className="rounded-lg bg-gamosa-red px-5 py-2.5 font-medium text-rice-white disabled:opacity-50 transition-opacity"
          >
            {busy ? "Saving..." : "Add Reminder"}
          </button>
        </div>
      </form>

      {missed.length > 0 && (
        <div className="mb-8">
          <h3 className="mb-3 font-semibold text-gamosa-red">Missed</h3>
          <div className="space-y-3">
            {missed.map((row) => (
              <div key={row.id} className="rounded-xl border border-gamosa-red/30 bg-gamosa-red/5 px-4 py-4">
                <p className="font-medium text-deep-hill">{row.title}</p>
                <p className="text-sm text-gamosa-red mt-1">Scheduled for {row.time} but was not marked done.</p>
                {bundle.source === "live" && (
                  <div className="mt-3">
                    <button
                      type="button"
                      disabled={busy}
                      className="text-sm font-medium text-mist-blue hover:text-deep-hill transition-colors disabled:opacity-50"
                      onClick={() => void deactivateReminder(row.id).then(refresh)}
                    >
                      Clear / Deactivate
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {today.length > 0 && (
        <div className="mb-8">
          <h3 className="mb-3 font-semibold text-deep-hill">Today</h3>
          <div className="space-y-3">
            {today.map(renderRow)}
          </div>
        </div>
      )}

      {upcoming.length > 0 && (
        <div className="mb-8">
          <h3 className="mb-3 font-semibold text-deep-hill">Upcoming</h3>
          <div className="space-y-3">
            {upcoming.map(renderRow)}
          </div>
        </div>
      )}

      {completed.length > 0 && (
        <div className="mb-8 opacity-60 hover:opacity-100 transition-opacity">
          <h3 className="mb-3 font-semibold text-mist-blue">Completed / History</h3>
          <div className="space-y-3">
            {completed.map(renderRow)}
          </div>
        </div>
      )}
    </>
  );
}
