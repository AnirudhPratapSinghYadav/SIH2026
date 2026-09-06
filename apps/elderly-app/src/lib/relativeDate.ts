import type { MessageKey } from "../i18n";

export type RelativeDay = "today" | "tomorrow" | "yesterday" | "other";

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export function relativeDay(target: Date, now: Date = new Date()): RelativeDay {
  const diffDays = Math.round((startOfDay(target) - startOfDay(now)) / 86_400_000);
  if (diffDays === 0) return "today";
  if (diffDays === 1) return "tomorrow";
  if (diffDays === -1) return "yesterday";
  return "other";
}

const RELATIVE_KEY: Record<Exclude<RelativeDay, "other">, MessageKey> = {
  today: "todayLabel",
  tomorrow: "tomorrowLabel",
  yesterday: "yesterdayLabel",
};

/**
 * "Today, 2:00 PM" / "Tomorrow, 8:00 AM" / "Wed 12 Mar, 8:00 AM".
 * Date and time always appear together — a time alone is unsafe for a memory aid.
 */
export function formatWhen(
  iso: string,
  language: "en" | "as",
  tx: (key: MessageKey) => string,
  now: Date = new Date(),
): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  const locale = language === "as" ? "as-IN" : "en-IN";
  const time = date.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });
  const rel = relativeDay(date, now);
  if (rel !== "other") {
    return `${tx(RELATIVE_KEY[rel])}, ${time}`;
  }
  const day = date.toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short" });
  return `${day}, ${time}`;
}
