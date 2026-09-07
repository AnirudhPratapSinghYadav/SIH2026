/**
 * Reminder lifecycle status — mirrors caregiver-dashboard/src/lib/reminderStatus.ts.
 * Keep semantics identical: acknowledged > upcoming > due (+5 min) > missed (>5 min late).
 * Future reminders must never be classified as missed.
 */

export const REMINDER_GRACE_PERIOD_MS = 5 * 60 * 1000;

export type ReminderStatus =
  | "acknowledged"
  | "upcoming"
  | "due"
  | "missed"
  | "inactive"
  | "unknown";

export type ReminderStatusInput = {
  scheduledTime?: string | null;
  lastAcknowledgedAt?: string | null;
  isActive?: boolean;
  recurrenceRule?: string | null;
  done?: number;
};

type RecurrenceRule = "once" | "daily" | "weekly";

const DAY_MS = 24 * 60 * 60 * 1000;
const RECURRENCE_PERIOD_MS: Record<Exclude<RecurrenceRule, "once">, number> = {
  daily: DAY_MS,
  weekly: 7 * DAY_MS,
};

function normalizeRecurrence(rule?: string | null): RecurrenceRule {
  const value = (rule ?? "").trim().toLowerCase();
  return value === "daily" || value === "weekly" ? value : "once";
}

function parseTimestamp(value?: string | null): number | null {
  if (!value) {
    return null;
  }
  const timestamp = new Date(value).getTime();
  return Number.isNaN(timestamp) ? null : timestamp;
}

export function isOccurrenceAcknowledged(
  reminder: ReminderStatusInput,
  now: Date = new Date(),
): boolean {
  if (reminder.done === 1) {
    const rule = normalizeRecurrence(reminder.recurrenceRule);
    if (rule === "once") {
      return true;
    }
  }
  const ack = parseTimestamp(reminder.lastAcknowledgedAt);
  if (ack === null) {
    return false;
  }
  const rule = normalizeRecurrence(reminder.recurrenceRule);
  if (rule === "once") {
    return true;
  }
  const scheduled = parseTimestamp(reminder.scheduledTime);
  if (scheduled === null) {
    return true;
  }
  const period = RECURRENCE_PERIOD_MS[rule];
  return ack >= scheduled - period && now.getTime() < scheduled;
}

export function getReminderStatus(
  reminder: ReminderStatusInput,
  now: Date = new Date(),
): ReminderStatus {
  if (isOccurrenceAcknowledged(reminder, now)) {
    return "acknowledged";
  }
  if (reminder.isActive === false) {
    return "inactive";
  }

  const scheduledAt = parseTimestamp(reminder.scheduledTime);
  const currentTime = now.getTime();
  if (scheduledAt === null || Number.isNaN(currentTime)) {
    return "unknown";
  }
  if (currentTime < scheduledAt) {
    return "upcoming";
  }
  if (currentTime <= scheduledAt + REMINDER_GRACE_PERIOD_MS) {
    return "due";
  }
  return "missed";
}

/** Elder list / Home priority: missed → due → upcoming; soonest first within a status. */
const STATUS_SORT_RANK: Record<ReminderStatus, number> = {
  missed: 0,
  due: 1,
  upcoming: 2,
  acknowledged: 3,
  inactive: 4,
  unknown: 5,
};

export function compareRemindersByUrgency(
  a: ReminderStatusInput & { scheduledTime: string },
  b: ReminderStatusInput & { scheduledTime: string },
  now: Date = new Date(),
): number {
  const rankA = STATUS_SORT_RANK[getReminderStatus(a, now)];
  const rankB = STATUS_SORT_RANK[getReminderStatus(b, now)];
  if (rankA !== rankB) {
    return rankA - rankB;
  }
  const timeA = parseTimestamp(a.scheduledTime) ?? 0;
  const timeB = parseTimestamp(b.scheduledTime) ?? 0;
  return timeA - timeB;
}
