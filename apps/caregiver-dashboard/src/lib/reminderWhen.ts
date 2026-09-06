/**
 * Pure helpers for the reminder "when" picker. All values are local wall-clock
 * strings in `datetime-local` shape (`YYYY-MM-DDTHH:mm`) so they round-trip
 * through the native inputs; conversion to ISO happens only at submit time.
 */

export type WhenPreset = "tonight" | "tomorrowMorning" | "inOneHour" | "custom";

export const WHEN_PRESETS: ReadonlyArray<{ id: WhenPreset; label: string }> = [
  { id: "tonight", label: "Today 8:00 PM" },
  { id: "tomorrowMorning", label: "Tomorrow 8:00 AM" },
  { id: "inOneHour", label: "In 1 hour" },
  { id: "custom", label: "Custom" },
];

export const MINUTE_CHIPS = [0, 15, 30, 45] as const;

/** 12-hour clock face: 1–12, with AM/PM as a separate control. */
export const CLOCK_HOURS_12 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

export type DayPeriod = "AM" | "PM";

export const DAY_PERIODS: readonly DayPeriod[] = ["AM", "PM"];

/** Hours shown as chips. 6 AM – 10 PM covers medicine/meal/walk schedules. */
export const HOUR_CHIPS: readonly number[] = Array.from(
  { length: 17 },
  (_, i) => i + 6,
);

const pad = (n: number) => String(n).padStart(2, "0");

export function toDateInput(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function toLocalInput(date: Date): string {
  return `${toDateInput(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function isoToLocalInput(iso?: string | null): string {
  if (!iso) {
    return "";
  }
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : toLocalInput(date);
}

export type WhenParts = { date: string; hour: number; minute: number };

export function splitLocalInput(value: string): WhenParts | null {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!match) {
    return null;
  }
  const hour = Number(match[2]);
  const minute = Number(match[3]);
  if (hour > 23 || minute > 59) {
    return null;
  }
  return { date: match[1], hour, minute };
}

export function joinLocalInput(parts: WhenParts): string {
  return `${parts.date}T${pad(parts.hour)}:${pad(parts.minute)}`;
}

export function localInputToDate(value: string): Date | null {
  const parts = splitLocalInput(value);
  if (!parts) {
    return null;
  }
  const [y, m, d] = parts.date.split("-").map(Number);
  const date = new Date(y, m - 1, d, parts.hour, parts.minute, 0, 0);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function localInputToIso(value: string): string | null {
  const date = localInputToDate(value);
  return date ? date.toISOString() : null;
}

export function presetToLocalInput(preset: WhenPreset, now: Date = new Date()): string {
  const base = new Date(now.getTime());
  switch (preset) {
    case "tonight": {
      base.setHours(20, 0, 0, 0);
      return toLocalInput(base);
    }
    case "tomorrowMorning": {
      base.setDate(base.getDate() + 1);
      base.setHours(8, 0, 0, 0);
      return toLocalInput(base);
    }
    case "inOneHour": {
      base.setTime(base.getTime() + 60 * 60 * 1000);
      // Snap to the next quarter hour so it lands on a chip.
      const snapped = Math.ceil(base.getMinutes() / 15) * 15;
      base.setMinutes(snapped, 0, 0);
      return toLocalInput(base);
    }
    case "custom":
      return "";
  }
}

/** Which preset the value currently matches (for chip highlighting). */
export function matchPreset(value: string, now: Date = new Date()): WhenPreset {
  if (!value) {
    return "custom";
  }
  for (const preset of ["tonight", "tomorrowMorning", "inOneHour"] as const) {
    if (presetToLocalInput(preset, now) === value) {
      return preset;
    }
  }
  return "custom";
}

/**
 * Date calendar is shown only while the caregiver explicitly chose Custom.
 * Matching a preset time (e.g. tonight 8 PM) must not leave Custom mode.
 */
export function isCustomMode(explicitCustom: boolean): boolean {
  return explicitCustom;
}

/**
 * Chip highlight. Custom stays selected while `explicitCustom` is on, even if
 * `value` happens to equal a preset. An empty value with Custom off highlights
 * nothing (do not infer Custom from `matchPreset`).
 */
export function resolveActivePreset(
  value: string,
  explicitCustom: boolean,
  now: Date = new Date(),
): WhenPreset | null {
  if (explicitCustom) {
    return "custom";
  }
  if (!value) {
    return null;
  }
  const matched = matchPreset(value, now);
  return matched === "custom" ? null : matched;
}

/** A reminder must be at least one whole minute in the future. */
export function isPastLocalInput(value: string, now: Date = new Date()): boolean {
  const date = localInputToDate(value);
  if (!date) {
    return false;
  }
  const floorNow = new Date(now.getTime());
  floorNow.setSeconds(0, 0);
  return date.getTime() <= floorNow.getTime();
}

/** Hour chip is disabled when every minute chip on that date/hour is past. */
export function isHourPast(date: string, hour: number, now: Date = new Date()): boolean {
  const lastSlot = joinLocalInput({ date, hour, minute: 45 });
  return isPastLocalInput(lastSlot, now);
}

export function isMinutePast(
  date: string,
  hour: number,
  minute: number,
  now: Date = new Date(),
): boolean {
  return isPastLocalInput(joinLocalInput({ date, hour, minute }), now);
}

export function formatHourChip(hour: number): string {
  const suffix = hour < 12 ? "AM" : "PM";
  const twelve = hour % 12 === 0 ? 12 : hour % 12;
  return `${twelve} ${suffix}`;
}

export function hourTo12(hour24: number): { hour12: number; period: DayPeriod } {
  return {
    hour12: hour24 % 12 === 0 ? 12 : hour24 % 12,
    period: hour24 < 12 ? "AM" : "PM",
  };
}

export function hourTo24(hour12: number, period: DayPeriod): number {
  if (period === "AM") {
    return hour12 === 12 ? 0 : hour12;
  }
  return hour12 === 12 ? 12 : hour12 + 12;
}

export function isHour12Past(
  date: string,
  hour12: number,
  period: DayPeriod,
  now: Date = new Date(),
): boolean {
  return isHourPast(date, hourTo24(hour12, period), now);
}

export function isPeriodPast(
  date: string,
  period: DayPeriod,
  now: Date = new Date(),
): boolean {
  return CLOCK_HOURS_12.every((hour12) => isHour12Past(date, hour12, period, now));
}

export function formatClockFace(hour: number, minute: number): string {
  const { hour12, period } = hourTo12(hour);
  return `${hour12}:${pad(minute)} ${period}`;
}

export function localTimeZoneName(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "local time";
  } catch {
    return "local time";
  }
}

export function describeLocalInput(value: string): string {
  const date = localInputToDate(value);
  if (!date) {
    return "";
  }
  return date.toLocaleString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}
