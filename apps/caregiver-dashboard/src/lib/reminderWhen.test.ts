import { describe, expect, it } from "vitest";

import {
  formatClockFace,
  hourTo12,
  hourTo24,
  isCustomMode,
  isHour12Past,
  isHourPast,
  isPastLocalInput,
  isPeriodPast,
  joinLocalInput,
  localInputToIso,
  matchPreset,
  presetToLocalInput,
  resolveActivePreset,
  splitLocalInput,
  toLocalInput,
} from "./reminderWhen";

// Local wall-clock, not UTC: the picker works in the caregiver's timezone.
const NOW = new Date(2026, 8, 7, 9, 20); // Mon 7 Sep 2026 09:20

describe("reminderWhen", () => {
  it("round-trips datetime-local strings", () => {
    const value = toLocalInput(NOW);
    expect(value).toBe("2026-09-07T09:20");
    expect(splitLocalInput(value)).toEqual({ date: "2026-09-07", hour: 9, minute: 20 });
    expect(joinLocalInput({ date: "2026-09-07", hour: 9, minute: 20 })).toBe(value);
    expect(localInputToIso(value)).toBe(NOW.toISOString());
  });

  it("rejects malformed input", () => {
    expect(splitLocalInput("")).toBeNull();
    expect(splitLocalInput("2026-09-07")).toBeNull();
    expect(splitLocalInput("2026-09-07T25:00")).toBeNull();
    expect(localInputToIso("garbage")).toBeNull();
  });

  it("builds presets relative to now", () => {
    expect(presetToLocalInput("tonight", NOW)).toBe("2026-09-07T20:00");
    expect(presetToLocalInput("tomorrowMorning", NOW)).toBe("2026-09-08T08:00");
    // 10:20 snaps up to the next quarter hour.
    expect(presetToLocalInput("inOneHour", NOW)).toBe("2026-09-07T10:30");
    expect(presetToLocalInput("custom", NOW)).toBe("");
  });

  it("recognises which preset a value matches", () => {
    expect(matchPreset("2026-09-07T20:00", NOW)).toBe("tonight");
    expect(matchPreset("2026-09-08T08:00", NOW)).toBe("tomorrowMorning");
    expect(matchPreset("2026-09-07T11:00", NOW)).toBe("custom");
    expect(matchPreset("", NOW)).toBe("custom");
  });

  it("keeps explicit Custom mode even when the time matches a preset", () => {
    expect(isCustomMode(true)).toBe(true);
    expect(isCustomMode(false)).toBe(false);
    expect(resolveActivePreset("2026-09-07T20:00", true, NOW)).toBe("custom");
    expect(resolveActivePreset("2026-09-07T20:00", false, NOW)).toBe("tonight");
    expect(resolveActivePreset("2026-09-07T11:00", false, NOW)).toBeNull();
    expect(resolveActivePreset("", false, NOW)).toBeNull();
    expect(resolveActivePreset("", true, NOW)).toBe("custom");
    expect(formatClockFace(20, 0)).toBe("8:00 PM");
    expect(formatClockFace(8, 15)).toBe("8:15 AM");
    expect(formatClockFace(0, 45)).toBe("12:45 AM");
  });

  it("splits 24-hour values into 1–12 plus AM/PM", () => {
    expect(hourTo12(0)).toEqual({ hour12: 12, period: "AM" });
    expect(hourTo12(8)).toEqual({ hour12: 8, period: "AM" });
    expect(hourTo12(12)).toEqual({ hour12: 12, period: "PM" });
    expect(hourTo12(14)).toEqual({ hour12: 2, period: "PM" });
    expect(hourTo12(20)).toEqual({ hour12: 8, period: "PM" });
    expect(hourTo24(12, "AM")).toBe(0);
    expect(hourTo24(8, "AM")).toBe(8);
    expect(hourTo24(12, "PM")).toBe(12);
    expect(hourTo24(2, "PM")).toBe(14);
    expect(hourTo24(8, "PM")).toBe(20);
    expect(isHour12Past("2026-09-07", 8, "AM", NOW)).toBe(true);
    expect(isHour12Past("2026-09-07", 2, "PM", NOW)).toBe(false);
    expect(isPeriodPast("2026-09-07", "AM", NOW)).toBe(false); // 09:45 still ahead
    expect(isPeriodPast("2026-09-07", "AM", new Date(2026, 8, 7, 12, 0))).toBe(true);
    expect(isPeriodPast("2026-09-07", "PM", NOW)).toBe(false);
  });

  it("blocks past and present minutes but allows the next minute", () => {
    expect(isPastLocalInput("2026-09-07T09:19", NOW)).toBe(true);
    expect(isPastLocalInput("2026-09-07T09:20", NOW)).toBe(true);
    expect(isPastLocalInput("2026-09-07T09:21", NOW)).toBe(false);
    expect(isPastLocalInput("2026-09-06T23:59", NOW)).toBe(true);
    expect(isPastLocalInput("", NOW)).toBe(false);
  });

  it("disables an hour chip only when its last quarter is gone", () => {
    expect(isHourPast("2026-09-07", 8, NOW)).toBe(true);
    expect(isHourPast("2026-09-07", 9, NOW)).toBe(false); // 09:45 still ahead
    expect(isHourPast("2026-09-08", 6, NOW)).toBe(false);
  });
});
