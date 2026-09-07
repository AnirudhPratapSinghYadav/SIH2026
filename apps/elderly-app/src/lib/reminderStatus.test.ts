import { describe, expect, it } from "vitest";

import {
  REMINDER_GRACE_PERIOD_MS,
  compareRemindersByUrgency,
  getReminderStatus,
} from "./reminderStatus";

const SCHEDULED_TIME = "2026-09-04T10:00:00.000Z";

function activeReminder(overrides: {
  scheduledTime?: string | null;
  lastAcknowledgedAt?: string | null;
  isActive?: boolean;
  done?: number;
  recurrenceRule?: string | null;
} = {}) {
  return {
    scheduledTime: SCHEDULED_TIME,
    lastAcknowledgedAt: null,
    isActive: true,
    ...overrides,
  };
}

describe("getReminderStatus", () => {
  it("classifies a future reminder as upcoming, never missed", () => {
    expect(
      getReminderStatus(activeReminder(), new Date("2026-09-04T09:59:59.999Z")),
    ).toBe("upcoming");
  });

  it("classifies the scheduled instant and grace window as due", () => {
    expect(getReminderStatus(activeReminder(), new Date(SCHEDULED_TIME))).toBe("due");
    const boundary = new Date(new Date(SCHEDULED_TIME).getTime() + REMINDER_GRACE_PERIOD_MS);
    expect(getReminderStatus(activeReminder(), boundary)).toBe("due");
  });

  it("classifies only times later than the five-minute boundary as missed", () => {
    const afterBoundary = new Date(
      new Date(SCHEDULED_TIME).getTime() + REMINDER_GRACE_PERIOD_MS + 1,
    );
    expect(getReminderStatus(activeReminder(), afterBoundary)).toBe("missed");
  });

  it("gives acknowledgement precedence", () => {
    expect(
      getReminderStatus(
        activeReminder({
          lastAcknowledgedAt: "2026-09-04T10:01:00.000Z",
          done: 1,
        }),
        new Date("2026-09-04T11:00:00.000Z"),
      ),
    ).toBe("acknowledged");
  });
});

describe("compareRemindersByUrgency", () => {
  it("orders missed before due before upcoming, then by soonest schedule", () => {
    const now = new Date("2026-09-04T10:10:00.000Z");
    const missedEarly = activeReminder({ scheduledTime: "2026-09-04T04:05:00.000Z" });
    const missedLate = activeReminder({ scheduledTime: "2026-09-04T09:00:00.000Z" });
    const due = activeReminder({ scheduledTime: "2026-09-04T10:08:00.000Z" });
    const upcoming = activeReminder({ scheduledTime: "2026-09-04T14:30:00.000Z" });

    const sorted = [upcoming, due, missedLate, missedEarly].sort((a, b) =>
      compareRemindersByUrgency(
        { ...a, scheduledTime: a.scheduledTime! },
        { ...b, scheduledTime: b.scheduledTime! },
        now,
      ),
    );

    expect(sorted.map((row) => row.scheduledTime)).toEqual([
      "2026-09-04T04:05:00.000Z",
      "2026-09-04T09:00:00.000Z",
      "2026-09-04T10:08:00.000Z",
      "2026-09-04T14:30:00.000Z",
    ]);
  });
});
