import { describe, expect, it } from "vitest";

import type { OutboxItem } from "./dexie";
import { isOutboxBackedOff, outboxBackoffMs } from "./syncOutbox";

function ack(overrides: Partial<OutboxItem> = {}): OutboxItem {
  return {
    kind: "reminder_ack",
    userId: "u1",
    payload: { reminderId: "r1", userId: "u1", acknowledgedAt: "2026-09-07T00:00:00.000Z" },
    createdAt: "2026-09-07T00:00:00.000Z",
    attempts: 0,
    ...overrides,
  } as OutboxItem;
}

describe("outbox backoff", () => {
  it("doubles from 30s and caps at one hour", () => {
    expect(outboxBackoffMs(1)).toBe(30_000);
    expect(outboxBackoffMs(2)).toBe(60_000);
    expect(outboxBackoffMs(3)).toBe(120_000);
    expect(outboxBackoffMs(7)).toBe(1_920_000);
    expect(outboxBackoffMs(8)).toBe(3_600_000);
    expect(outboxBackoffMs(50)).toBe(3_600_000);
    expect(outboxBackoffMs(0)).toBe(30_000);
  });

  it("only skips items whose nextAttemptAt is still in the future", () => {
    const now = new Date("2026-09-07T10:00:00.000Z");
    expect(isOutboxBackedOff(ack(), now)).toBe(false);
    expect(isOutboxBackedOff(ack({ nextAttemptAt: "2026-09-07T09:59:59.000Z" }), now)).toBe(false);
    expect(isOutboxBackedOff(ack({ nextAttemptAt: "2026-09-07T10:00:01.000Z" }), now)).toBe(true);
    expect(isOutboxBackedOff(ack({ nextAttemptAt: "not-a-date" }), now)).toBe(false);
  });
});
