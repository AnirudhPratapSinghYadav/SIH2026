import { describe, expect, it } from "vitest";

import { playedToday } from "./doneToday";
import { seasonAccent, seasonForDate, seasonGreetingKey } from "./season";

describe("seasonForDate", () => {
  it("maps Rongali, Kati and Magh Bihu windows", () => {
    expect(seasonForDate(new Date(2026, 3, 13))).toBe("bihu");
    expect(seasonForDate(new Date(2026, 3, 20))).toBe("bihu");
    expect(seasonForDate(new Date(2026, 3, 21))).toBe("none");
    expect(seasonForDate(new Date(2026, 9, 17))).toBe("bihu");
    expect(seasonForDate(new Date(2026, 9, 19))).toBe("bihu");
    expect(seasonForDate(new Date(2026, 0, 13))).toBe("bihu");
    expect(seasonForDate(new Date(2026, 0, 16))).toBe("bihu");
    expect(seasonForDate(new Date(2026, 0, 17))).toBe("none");
  });

  it("maps Durga Puja and Hornbill", () => {
    expect(seasonForDate(new Date(2026, 8, 25))).toBe("durga-puja");
    expect(seasonForDate(new Date(2026, 9, 5))).toBe("durga-puja");
    expect(seasonForDate(new Date(2026, 9, 15))).toBe("durga-puja");
    expect(seasonForDate(new Date(2026, 9, 16))).toBe("none");
    expect(seasonForDate(new Date(2026, 11, 1))).toBe("hornbill");
    expect(seasonForDate(new Date(2026, 11, 10))).toBe("hornbill");
    expect(seasonForDate(new Date(2026, 11, 11))).toBe("none");
  });

  it("is none on an ordinary day and exposes accent + greeting per season", () => {
    expect(seasonForDate(new Date(2026, 8, 7))).toBe("none");
    expect(seasonGreetingKey("none")).toBeNull();
    expect(seasonGreetingKey("bihu")).toBe("seasonBihu");
    expect(seasonAccent("bihu")).not.toBe(seasonAccent("none"));
  });
});

describe("playedToday", () => {
  const now = new Date(2026, 8, 7, 14, 0, 0);

  it("counts a completed session from earlier today", () => {
    const rows = [{ playedAt: new Date(2026, 8, 7, 8, 30).toISOString(), completedOrQuit: "completed" }];
    expect(playedToday(rows, now)).toBe(true);
  });

  it("ignores quits and yesterday's sessions", () => {
    expect(
      playedToday([{ playedAt: new Date(2026, 8, 7, 8, 30).toISOString(), completedOrQuit: "quit" }], now),
    ).toBe(false);
    expect(
      playedToday(
        [{ playedAt: new Date(2026, 8, 6, 23, 59).toISOString(), completedOrQuit: "completed" }],
        now,
      ),
    ).toBe(false);
    expect(playedToday([], now)).toBe(false);
    expect(playedToday([{ playedAt: "not-a-date", completedOrQuit: "completed" }], now)).toBe(false);
  });
});
