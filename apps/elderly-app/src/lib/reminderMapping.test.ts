import { describe, expect, it } from "vitest";

import { isOccurrenceDone, mapReminderToCacheRow, normalizeRecurrence, pickNextHomeReminder } from "./reminderMapping";

describe("normalizeRecurrence", () => {
  it("collapses unknown rules to once", () => {
    expect(normalizeRecurrence(null)).toBe("once");
    expect(normalizeRecurrence("")).toBe("once");
    expect(normalizeRecurrence("monthly")).toBe("once");
    expect(normalizeRecurrence(" Daily ")).toBe("daily");
    expect(normalizeRecurrence("weekly")).toBe("weekly");
  });
});

describe("isOccurrenceDone", () => {
  const scheduled = "2026-09-05T14:30:00.000Z"; // already rolled forward by the server

  it("once: any acknowledgement is done", () => {
    expect(
      isOccurrenceDone(
        { recurrenceRule: "once", scheduledTime: scheduled, lastAcknowledgedAt: "2026-01-01T00:00:00Z" },
        new Date("2026-09-10T00:00:00Z"),
      ),
    ).toBe(true);
    expect(
      isOccurrenceDone({ recurrenceRule: "once", scheduledTime: scheduled, lastAcknowledgedAt: null }),
    ).toBe(false);
  });

  it("daily: done until the next slot arrives, then pending again", () => {
    const ack = "2026-09-04T14:33:00.000Z";
    const input = { recurrenceRule: "daily", scheduledTime: scheduled, lastAcknowledgedAt: ack };
    expect(isOccurrenceDone(input, new Date("2026-09-04T20:00:00Z"))).toBe(true);
    expect(isOccurrenceDone(input, new Date("2026-09-05T08:00:00Z"))).toBe(true);
    expect(isOccurrenceDone(input, new Date("2026-09-05T14:30:00Z"))).toBe(false);
    expect(isOccurrenceDone(input, new Date("2026-09-05T15:00:00Z"))).toBe(false);
  });

  it("weekly: an ack older than one period does not count", () => {
    const input = {
      recurrenceRule: "weekly",
      scheduledTime: scheduled,
      lastAcknowledgedAt: "2026-08-20T14:33:00.000Z",
    };
    expect(isOccurrenceDone(input, new Date("2026-09-04T20:00:00Z"))).toBe(false);
  });
});

describe("mapReminderToCacheRow", () => {
  it("computes done from recurrence and keeps the rule on the row", () => {
    const row = mapReminderToCacheRow({
      id: "r1",
      userId: "u1",
      type: "medicine",
      title: { en: "Evening medicine", as: "সন্ধিয়াৰ ঔষধ" },
      scheduledTime: "2026-09-05T14:30:00.000Z",
      lastAcknowledgedAt: "2026-09-04T14:33:00.000Z",
      recurrenceRule: "daily",
      updatedAt: "2026-09-04T14:33:00.000Z",
      locale: "as",
      now: new Date("2026-09-05T15:00:00Z"),
    });
    expect(row.title).toBe("সন্ধিয়াৰ ঔষধ");
    expect(row.recurrenceRule).toBe("daily");
    expect(row.done).toBe(0);
  });

  it("Home prefers missed over soonest upcoming", () => {
    const now = new Date("2026-09-05T10:00:00.000Z");
    const next = pickNextHomeReminder(
      [
        {
          done: 0,
          recurrenceRule: "once" as const,
          scheduledTime: "2026-09-05T14:30:00.000Z",
        },
        {
          done: 0,
          recurrenceRule: "daily" as const,
          scheduledTime: "2026-09-05T04:05:00.000Z",
        },
      ],
      now,
    );
    expect(next?.scheduledTime).toBe("2026-09-05T04:05:00.000Z");
  });

  it("Home keeps a daily reminder after today's ack so the next slot still shows", () => {
    const next = pickNextHomeReminder([
      {
        done: 1,
        recurrenceRule: "once" as const,
        scheduledTime: "2026-09-05T08:00:00.000Z",
      },
      {
        done: 1,
        recurrenceRule: "daily" as const,
        scheduledTime: "2026-09-06T14:30:00.000Z",
      },
    ]);
    expect(next?.recurrenceRule).toBe("daily");
    expect(next?.scheduledTime).toBe("2026-09-06T14:30:00.000Z");
  });

  it("Home hides completed one-off reminders", () => {
    expect(
      pickNextHomeReminder([
        { done: 1, recurrenceRule: "once", scheduledTime: "2026-09-05T08:00:00.000Z" },
      ]),
    ).toBeUndefined();
  });

  it("honours an explicit doneOverride", () => {
    const row = mapReminderToCacheRow({
      id: "r1",
      userId: "u1",
      type: "water",
      title: { en: "Water" },
      scheduledTime: "2026-09-05T14:30:00.000Z",
      lastAcknowledgedAt: null,
      updatedAt: "2026-09-04T14:33:00.000Z",
      locale: "en",
      doneOverride: 1,
    });
    expect(row.done).toBe(1);
    expect(row.recurrenceRule).toBe("once");
  });
});
