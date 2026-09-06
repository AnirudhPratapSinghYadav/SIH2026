import { describe, expect, it } from "vitest";

import {
  DEFAULT_DIFFICULTY,
  MAX_DIFFICULTY,
  MIN_DIFFICULTY,
  arithmeticRounds,
  attentionDistractorCount,
  attentionRounds,
  bargainMaxRupees,
  bargainTier,
  difficultyFromHistory,
  faceRecallRoundCount,
  memoryFamilyPhotoMode,
  memoryMismatchMs,
  memoryPairCount,
  namingChoiceCount,
  namingItemCount,
  nextDifficulty,
  sequencingStepCount,
} from "./adaptive";

describe("nextDifficulty", () => {
  it("levels up after three strong rounds", () => {
    expect(nextDifficulty(3, [85, 90, 88])).toBe(4);
  });

  it("levels down after two poor rounds", () => {
    expect(nextDifficulty(3, [40, 45])).toBe(2);
  });

  it("clamps at edges", () => {
    expect(nextDifficulty(MAX_DIFFICULTY, [90, 92, 95])).toBe(MAX_DIFFICULTY);
    expect(nextDifficulty(MIN_DIFFICULTY, [10, 20])).toBe(MIN_DIFFICULTY);
  });

  it("keeps mid difficulty by default", () => {
    expect(nextDifficulty(DEFAULT_DIFFICULTY, [])).toBe(DEFAULT_DIFFICULTY);
  });
});

describe("memoryPairCount", () => {
  it("changes at every level (3/4/5/6/8)", () => {
    expect([1, 2, 3, 4, 5].map(memoryPairCount)).toEqual([3, 4, 5, 6, 8]);
  });
});

describe("difficultyFromHistory", () => {
  it("defaults to mid difficulty with no history", () => {
    expect(difficultyFromHistory([])).toBe(DEFAULT_DIFFICULTY);
  });

  it("seeds from the last completed session difficulty", () => {
    expect(difficultyFromHistory([{ difficulty: 4, accuracy: 70, completedOrQuit: "completed" }])).toBe(4);
  });

  it("levels up after three strong rounds at the same level", () => {
    const rows = [85, 90, 88].map((accuracy) => ({ difficulty: 2, accuracy, completedOrQuit: "completed" }));
    expect(difficultyFromHistory(rows)).toBe(3);
  });

  it("ignores quits for seeding but counts them as rounds", () => {
    const rows = [
      { difficulty: 3, accuracy: 90, completedOrQuit: "completed" },
      { difficulty: 5, accuracy: 10, completedOrQuit: "quit" },
      { difficulty: 3, accuracy: 20, completedOrQuit: "quit" },
    ];
    expect(difficultyFromHistory(rows)).toBe(2);
  });
});

describe("round floors", () => {
  it("never schedules fewer than the minimum rounds", () => {
    expect(attentionRounds(1)).toBeGreaterThanOrEqual(6);
    expect(arithmeticRounds(1)).toBeGreaterThanOrEqual(6);
    expect(namingItemCount(1)).toBeGreaterThanOrEqual(6);
    expect(sequencingStepCount(1)).toBeGreaterThanOrEqual(4);
    expect(faceRecallRoundCount(1)).toBeGreaterThanOrEqual(4);
  });

  it("offers more naming choices at higher levels", () => {
    expect(namingChoiceCount(1)).toBe(2);
    expect(namingChoiceCount(2)).toBe(3);
    expect(namingChoiceCount(4)).toBe(4);
  });

  it("shortens the memory mismatch lock as levels rise", () => {
    expect(memoryMismatchMs(5)).toBeLessThan(memoryMismatchMs(1));
  });
});

describe("difficulty through content", () => {
  it("adds tea-bush distractors only from level 3", () => {
    expect([1, 2, 3, 4, 5].map(attentionDistractorCount)).toEqual([0, 0, 1, 1, 2]);
  });

  it("opens family photo mode only at the top two levels", () => {
    expect([1, 2, 3, 4, 5].map(memoryFamilyPhotoMode)).toEqual([false, false, false, true, true]);
  });

  it("grows bargain amounts ₹20 → ₹50 → ₹100 → two-step", () => {
    expect(bargainMaxRupees(bargainTier(1))).toBe(20);
    expect(bargainMaxRupees(bargainTier(3))).toBe(50);
    expect(bargainMaxRupees(bargainTier(4))).toBe(100);
    expect(bargainTier(5)).toBe("twoStep");
    expect(bargainMaxRupees("twoStep")).toBe(100);
  });
});
