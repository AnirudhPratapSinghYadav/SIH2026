import type { ReminderCacheRow } from "../db/dexie";
import { compareRemindersByUrgency } from "./reminderStatus";

export type RecurrenceRule = "once" | "daily" | "weekly";

const DAY_MS = 24 * 60 * 60 * 1000;
const RECURRENCE_PERIOD_MS: Record<Exclude<RecurrenceRule, "once">, number> = {
  daily: DAY_MS,
  weekly: 7 * DAY_MS,
};

export function normalizeRecurrence(rule?: string | null): RecurrenceRule {
  const value = (rule ?? "").trim().toLowerCase();
  return value === "daily" || value === "weekly" ? value : "once";
}

/**
 * Whether the *current* occurrence of a reminder has been acknowledged.
 *
 * - `once`: any acknowledgement means done.
 * - `daily`/`weekly`: the server rolls `scheduledTime` forward on acknowledge,
 *   so "done" means the last acknowledgement belongs to the slot that was just
 *   rolled past (i.e. it is within one period before the new `scheduledTime`)
 *   and the new slot has not arrived yet. Once the new slot is reached the
 *   reminder is pending again.
 */
export function isOccurrenceDone(
  input: {
    recurrenceRule?: string | null;
    scheduledTime: string;
    lastAcknowledgedAt: string | null | undefined;
  },
  now: Date = new Date(),
): boolean {
  if (!input.lastAcknowledgedAt) {
    return false;
  }
  const ack = Date.parse(input.lastAcknowledgedAt);
  if (Number.isNaN(ack)) {
    return false;
  }
  const rule = normalizeRecurrence(input.recurrenceRule);
  if (rule === "once") {
    return true;
  }
  const scheduled = Date.parse(input.scheduledTime);
  if (Number.isNaN(scheduled)) {
    return true;
  }
  const period = RECURRENCE_PERIOD_MS[rule];
  return ack >= scheduled - period && now.getTime() < scheduled;
}

export function formatReminderTime(iso: string, locale: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleTimeString(locale === "as" ? "as-IN" : "en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function mapReminderToCacheRow(input: {
  id: string;
  userId: string;
  type: string;
  title: Record<string, string>;
  scheduledTime: string;
  lastAcknowledgedAt: string | null;
  recurrenceRule?: string | null;
  updatedAt: string;
  locale: string;
  doneOverride?: number;
  now?: Date;
}): ReminderCacheRow {
  const title = input.title[input.locale] ?? input.title.en ?? input.type;
  const done =
    input.doneOverride !== undefined
      ? input.doneOverride
      : isOccurrenceDone(input, input.now)
        ? 1
        : 0;
  return {
    id: input.id,
    userId: input.userId,
    type: input.type,
    title,
    scheduledTime: input.scheduledTime,
    timeLabel: formatReminderTime(input.scheduledTime, input.locale),
    done,
    recurrenceRule: normalizeRecurrence(input.recurrenceRule),
    lastAcknowledgedAt: input.lastAcknowledgedAt ?? null,
    updatedAt: input.updatedAt,
  };
}

export function parseTimestampMs(value: string): number {
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? 0 : ms;
}

/**
 * Home card: hide completed one-off reminders, but keep daily/weekly so the
 * next rolled slot still shows after today's ack. Prefer missed → due → upcoming.
 */
export function pickNextHomeReminder<
  T extends {
    done: number;
    recurrenceRule?: string | null;
    scheduledTime: string;
    lastAcknowledgedAt?: string | null;
  },
>(rows: T[], now: Date = new Date()): T | undefined {
  const candidates = rows.filter((row) => {
    const rule = normalizeRecurrence(row.recurrenceRule);
    if (rule === "once") {
      return row.done === 0;
    }
    return true;
  });
  candidates.sort((a, b) => compareRemindersByUrgency(a, b, now));
  return candidates[0];
}
