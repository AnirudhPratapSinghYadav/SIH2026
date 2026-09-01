import { useEffect, useState } from "react";

import { PATIENT_CHANGE_EVENT } from "../api/patients";
import { loadReminders, updateReminder, deactivateReminder, createReminder } from "../api/reminders";
import { LiveSyncBadge } from "../components/LiveSyncBadge";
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
  if (!iso) {
    return false;
  }
  const d = new Date(iso);
  const today = new Date();
  return (
    d.getDate() === today.getDate() &&
    d.getMonth() === today.getMonth() &&
    d.getFullYear() === today.getFullYear()
  );
}

function isPast(iso?: string): boolean {
  if (!iso) {
    return false;
  }
  return new Date(iso) < new Date();
}

export function Reminders() {
  const [bundle, setBundle] = useState<Awaited<ReturnType<typeof loadReminders>> | null>(null);
  const [lastSync, setLastSync] = useState<number | null>(null);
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

  function startEdit(row: { id: string; title: string; scheduledTime?: string; recurrenceRule?: string | null }) {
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

  const missed = bundle.rows.filter((row) => row.missed);
  const active = bundle.rows.filter((row) => !row.missed && row.active !== false);
  const today = active.filter((row) => isToday(row.scheduledTime));
  const upcoming = active.filter((row) => !isToday(row.scheduledTime) && !isPast(row.scheduledTime));
  const completed = bundle.rows.filter((row) => {
    if (row.missed) {
      return false;
    }
    return (row.active && isPast(row.scheduledTime)) || row.active === false;
  });

  const renderRow = (row: ReminderRow) => {
    if (editingId === row.id) {
      return (
        <article key={row.id} className="space-y-4 rounded-xl border border-mist-blue/20 bg-white p-5 shadow-sm">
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
          <div className="flex justify-end gap-3 border-t border-mist-blue/10 pt-2">
            <button
              type="button"
              className="rounded-lg px-4 py-2 text-sm font-medium text-mist-blue transition-colors hover:text-deep-hill"
              onClick={() => setEditingId(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy || !editTitle.trim() || !editWhen}
              className="rounded-lg bg-tea-garden px-4 py-2 text-sm font-medium text-rice-white transition-opacity disabled:opacity-50"
              onClick={() => void saveEdit(row.id)}
            >
              {busy ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </article>
      );
    }

    return (
      <article
        key={row.id}
        className="group flex flex-col justify-between gap-4 rounded-xl border border-mist-blue/10 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
      >
        <div>
          <div className="flex items-center gap-2">
            <p className="font-semibold text-deep-hill">{row.title}</p>
            {row.recurrenceRule && row.recurrenceRule !== "once" ? (
              <span className="rounded-full bg-mist-blue/10 px-2 py-0.5 text-xs capitalize text-mist-blue">
                {row.recurrenceRule}
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 text-sm text-mist-blue">{row.time}</p>
        </div>
        {bundle.source === "live" ? (
          <div className="flex gap-4 transition-opacity sm:opacity-0 group-hover:opacity-100">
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

      <form
        onSubmit={onCreate}
        className="mb-8 space-y-4 rounded-xl border border-mist-blue/10 bg-white p-5 shadow-sm"
      >
        <h2 className="font-semibold text-deep-hill">Add New Reminder</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block text-sm font-medium text-deep-hill">
            Title
            <input
              className="mt-1.5 w-full rounded-lg border border-mist-blue/30 px-3 py-2 transition-colors focus:border-tea-garden focus:outline-none focus:ring-1 focus:ring-tea-garden"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Evening medicine"
            />
          </label>
          <label className="block text-sm font-medium text-deep-hill">
            When
            <input
              type="datetime-local"
              className="mt-1.5 w-full rounded-lg border border-mist-blue/30 px-3 py-2 transition-colors focus:border-tea-garden focus:outline-none focus:ring-1 focus:ring-tea-garden"
              value={when}
              onChange={(event) => setWhen(event.target.value)}
            />
          </label>
          <label className="block text-sm font-medium text-deep-hill">
            Repeat
            <select
              className="mt-1.5 w-full rounded-lg border border-mist-blue/30 px-3 py-2 transition-colors focus:border-tea-garden focus:outline-none focus:ring-1 focus:ring-tea-garden"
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
            className="rounded-lg bg-gamosa-red px-5 py-2.5 font-medium text-rice-white transition-opacity disabled:opacity-50"
          >
            {busy ? "Saving..." : "Add Reminder"}
          </button>
        </div>
      </form>

      {missed.length > 0 ? (
        <div className="mb-8">
          <h3 className="mb-3 font-semibold text-gamosa-red">Missed</h3>
          <div className="space-y-3">
            {missed.map((row) => (
              <div key={row.id} className="rounded-xl border border-gamosa-red/30 bg-gamosa-red/5 px-4 py-4">
                <p className="font-medium text-deep-hill">{row.title}</p>
                <p className="mt-1 text-sm text-gamosa-red">
                  Scheduled for {row.time} but was not marked done.
                </p>
                {bundle.source === "live" ? (
                  <div className="mt-3">
                    <button
                      type="button"
                      disabled={busy}
                      className="text-sm font-medium text-mist-blue transition-colors hover:text-deep-hill disabled:opacity-50"
                      onClick={() => void deactivateReminder(row.id).then(refresh)}
                    >
                      Clear / Deactivate
                    </button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {today.length > 0 ? (
        <div className="mb-8">
          <h3 className="mb-3 font-semibold text-deep-hill">Today</h3>
          <div className="space-y-3">{today.map(renderRow)}</div>
        </div>
      ) : null}

      {upcoming.length > 0 ? (
        <div className="mb-8">
          <h3 className="mb-3 font-semibold text-deep-hill">Upcoming</h3>
          <div className="space-y-3">{upcoming.map(renderRow)}</div>
        </div>
      ) : null}

      {completed.length > 0 ? (
        <div className="mb-8 opacity-60 transition-opacity hover:opacity-100">
          <h3 className="mb-3 font-semibold text-mist-blue">Completed / History</h3>
          <div className="space-y-3">{completed.map(renderRow)}</div>
        </div>
      ) : null}
    </>
  );
}
