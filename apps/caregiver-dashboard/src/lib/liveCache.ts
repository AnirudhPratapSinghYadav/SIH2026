import type { AnalyticsBundle } from "../api/analytics";
import type { RemindersBundle } from "../api/reminders";

const ANALYTICS_KEY = "smriti.caregiver.analytics";
const REMINDERS_KEY = "smriti.caregiver.reminders";

function read<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write<T>(key: string, value: T): void {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // quota
  }
}

export function cacheAnalytics(bundle: AnalyticsBundle): void {
  if (bundle.source === "live") {
    write(ANALYTICS_KEY, bundle);
  }
}

export function readCachedAnalytics(): AnalyticsBundle | null {
  const cached = read<AnalyticsBundle>(ANALYTICS_KEY);
  if (!cached || cached.source !== "live") {
    return null;
  }
  return { ...cached, updatedLabel: `Last synced · ${cached.updatedLabel.replace(/^Live · updated /, "")}` };
}

export function cacheReminders(bundle: RemindersBundle): void {
  if (bundle.source === "live") {
    write(REMINDERS_KEY, bundle);
  }
}

export function readCachedReminders(): RemindersBundle | null {
  const cached = read<RemindersBundle>(REMINDERS_KEY);
  if (!cached || cached.source !== "live") {
    return null;
  }
  return { ...cached, label: `Last synced · ${cached.rows.length} reminders` };
}

export function isReminderMissed(
  scheduledTime: string,
  lastAcknowledgedAt: string | null | undefined,
  graceMinutes = 30,
): boolean {
  const scheduled = new Date(scheduledTime);
  if (Number.isNaN(scheduled.getTime())) {
    return false;
  }
  const graceMs = graceMinutes * 60 * 1000;
  if (Date.now() < scheduled.getTime() + graceMs) {
    return false;
  }
  if (!lastAcknowledgedAt) {
    return true;
  }
  const ack = new Date(lastAcknowledgedAt);
  if (Number.isNaN(ack.getTime())) {
    return true;
  }
  return ack.getTime() < scheduled.getTime();
}
