export const REMINDER_GRACE_PERIOD_MS = 5 * 60 * 1000;

export type ReminderStatus =
  | "acknowledged"
  | "upcoming"
  | "due"
  | "missed"
  | "inactive"
  | "unknown";

export type RecurrenceRule = "once" | "daily" | "weekly";

export const RECURRENCE_OPTIONS: ReadonlyArray<{
  value: RecurrenceRule;
  label: string;
}> = [
  { value: "once", label: "Once" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
];

const DAY_MS = 24 * 60 * 60 * 1000;
const RECURRENCE_PERIOD_MS: Record<Exclude<RecurrenceRule, "once">, number> = {
  daily: DAY_MS,
  weekly: 7 * DAY_MS,
};

export function normalizeRecurrence(rule?: string | null): RecurrenceRule {
  const value = (rule ?? "").trim().toLowerCase();
  return value === "daily" || value === "weekly" ? value : "once";
}

export function recurrenceLabel(rule?: string | null): string {
  const normalized = normalizeRecurrence(rule);
  return (
    RECURRENCE_OPTIONS.find((option) => option.value === normalized)?.label ??
    "Once"
  );
}

export type ReminderStatusInput = {
  scheduledTime?: string | null;
  lastAcknowledgedAt?: string | null;
  isActive: boolean;
  recurrenceRule?: string | null;
};

function parseTimestamp(value?: string | null): number | null {
  if (!value) {
    return null;
  }
  const timestamp = new Date(value).getTime();
  return Number.isNaN(timestamp) ? null : timestamp;
}

/**
 * Whether the *current* occurrence is acknowledged. For `once` any ack counts.
 * For `daily`/`weekly` the backend rolls `scheduledTime` forward on ack, so the
 * row is "acknowledged" only while the ack belongs to the slot just rolled
 * past and the next slot has not arrived yet.
 */
export function isOccurrenceAcknowledged(
  reminder: ReminderStatusInput,
  now: Date = new Date(),
): boolean {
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
  if (!reminder.isActive) {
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

export function getReminderStatusLabel(input: {
  status: ReminderStatus;
  time: string;
  acknowledgedTime?: string | null;
}): string {
  switch (input.status) {
    case "acknowledged":
      return input.acknowledgedTime
        ? `Marked done at ${input.acknowledgedTime}`
        : "Marked done";
    case "upcoming":
      return `Scheduled for ${input.time}`;
    case "due":
      return "Due now · awaiting acknowledgement";
    case "missed":
      return `Missed · was not marked done (${input.time})`;
    case "inactive":
      return "Inactive";
    case "unknown":
      return "Schedule unavailable";
  }
}
