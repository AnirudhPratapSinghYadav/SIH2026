import { describe, expect, it } from "vitest";

import { CULTURAL_ITEMS, CULTURAL_ITEM_IDS } from "../data/culturalItems";
import enJson from "../i18n/en.json";
import { arithmeticMaxOperand, attentionDistractorCount, bargainTier, mazeGridSize } from "../lib/adaptive";
import { bargainChoices, buildBargainProblem, describeBargain, fillTemplate, noteFor } from "./Arithmetic/bargain";
import { distractorKind, pickDistractorSlots } from "./attention/logic";
import { faceFollowUp, facePrompt } from "./FaceRecall/narrative";
import { MOTIFS } from "./memory";
import { generateMazePath, isOnPath } from "./PathMaze/logic";
import {
  NAMING_ITEMS,
  buildNamingChoices,
  namingItemsForTheme,
  namingThemeForDate,
} from "./PictureNaming/items";
import { SEQUENCES, SEQUENCE_IDS, sequenceForDay, shuffleOutOfOrder, stepsForLevel } from "./Sequencing/steps";

/** Deterministic LCG so "random" tests are reproducible. */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const tx = (key: keyof typeof enJson) => enJson[key];

describe("cultural item registry", () => {
  it("every item has a label in the catalogue and renderable art", () => {
    for (const id of CULTURAL_ITEM_IDS) {
      const item = CULTURAL_ITEMS[id];
      expect(enJson[item.label], id).toBeTruthy();
      if (item.art.kind === "sprite") {
        expect(item.art.index).toBeGreaterThanOrEqual(0);
        expect(item.art.index).toBeLessThan(item.art.count);
      }
    }
  });

  it("Gamosa Pairs has enough distinct motifs for the hardest level (8 pairs)", () => {
    expect(new Set(MOTIFS).size).toBe(MOTIFS.length);
    expect(MOTIFS.length).toBeGreaterThanOrEqual(8);
  });
});

describe("maze path", () => {
  it("runs corner to corner with adjacent steps", () => {
    const path = generateMazePath(4);
    expect(path[0]).toEqual({ row: 0, col: 0 });
    expect(path[path.length - 1]).toEqual({ row: 3, col: 3 });
    for (let i = 1; i < path.length; i += 1) {
      const prev = path[i - 1];
      const step = path[i];
      expect(Math.abs(step.row - prev.row) + Math.abs(step.col - prev.col)).toBe(1);
    }
  });

  it("scales grid by difficulty", () => {
    expect(mazeGridSize(1)).toBe(3);
    expect(mazeGridSize(5)).toBe(5);
    expect(isOnPath(generateMazePath(3), { row: 0, col: 0 })).toBe(true);
  });

  it("is reproducible for a seed and varies across seeds", () => {
    const a = generateMazePath(5, 42);
    const b = generateMazePath(5, 42);
    expect(a).toEqual(b);
    const differs = [1, 2, 3, 4, 5, 6, 7, 8].some(
      (seed) => JSON.stringify(generateMazePath(5, seed)) !== JSON.stringify(a),
    );
    expect(differs).toBe(true);
  });
});

describe("tea leaf picking distractors", () => {
  it("adds twigs only from level 3 and never more than the bush can hold", () => {
    expect([1, 2, 3, 4, 5].map(attentionDistractorCount)).toEqual([0, 0, 1, 1, 2]);
  });

  it("never places a distractor on the fresh-leaf slot and never repeats a slot", () => {
    const rand = seeded(7);
    for (let target = 0; target < 6; target += 1) {
      const slots = pickDistractorSlots(6, target, 2, rand);
      expect(slots).toHaveLength(2);
      expect(slots).not.toContain(target);
      expect(new Set(slots).size).toBe(2);
    }
  });

  it("returns fewer distractors when the bush is full", () => {
    expect(pickDistractorSlots(2, 0, 3, seeded(1))).toEqual([1]);
    expect(distractorKind(0)).toBe("twig");
    expect(distractorKind(1)).toBe("yellowLeaf");
  });
});

describe("naming choices", () => {
  it("always includes the answer, never repeats, and honours the count", () => {
    const item = NAMING_ITEMS[0]!;
    for (const count of [2, 3, 4]) {
      const choices = buildNamingChoices(item, count);
      expect(choices).toHaveLength(count);
      expect(choices).toContain(item.yes);
      expect(new Set(choices).size).toBe(count);
    }
  });

  it("keeps themed distractors inside the theme", () => {
    const items = namingItemsForTheme("market");
    const pool = items.map((item) => item.yes);
    for (const item of items) {
      const choices = buildNamingChoices(item, 4, seeded(3), pool);
      for (const choice of choices) {
        expect(pool).toContain(choice);
      }
    }
  });

  it("rotates the theme by weekday: Mon/Thu kitchen, Tue/Fri market, otherwise festival", () => {
    // 2026-09-07 is a Monday.
    const monday = new Date(2026, 8, 7);
    const days = Array.from({ length: 7 }, (_, offset) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + offset);
      return namingThemeForDate(date);
    });
    expect(days).toEqual(["kitchen", "market", "festival", "kitchen", "market", "festival", "festival"]);
  });

  it("every theme has six items with art and a label", () => {
    for (const theme of ["kitchen", "market", "festival"] as const) {
      const items = namingItemsForTheme(theme);
      expect(items).toHaveLength(6);
      expect(new Set(items.map((item) => item.show)).size).toBe(6);
      for (const item of items) {
        expect(enJson[item.yes]).toBeTruthy();
        expect(item.no).not.toBe(item.yes);
      }
    }
  });
});

describe("arithmetic adaptive", () => {
  it("raises operand cap with difficulty", () => {
    expect(arithmeticMaxOperand(1)).toBeLessThan(arithmeticMaxOperand(5));
  });

  it("maps levels to bargain tiers", () => {
    expect([1, 2, 3, 4, 5].map(bargainTier)).toEqual(["small", "small", "medium", "large", "twoStep"]);
  });
});

describe("market bargain", () => {
  it("answers are always correct, never negative, with four unique choices", () => {
    const rand = seeded(11);
    for (let difficulty = 1; difficulty <= 5; difficulty += 1) {
      for (let i = 0; i < 60; i += 1) {
        const problem = buildBargainProblem(difficulty, rand);
        const n = problem.numbers;
        if (problem.kind === "change") {
          expect(n.have! - n.price!).toBe(problem.answer);
          expect(n.have!).toBeGreaterThanOrEqual(n.price!);
        } else if (problem.kind === "total") {
          expect(n.count! * n.price!).toBe(problem.answer);
        } else {
          expect(n.have! - n.priceA! - n.priceB!).toBe(problem.answer);
        }
        expect(problem.answer).toBeGreaterThanOrEqual(0);
        expect(problem.choices).toHaveLength(4);
        expect(new Set(problem.choices).size).toBe(4);
        expect(problem.choices).toContain(problem.answer);
        for (const choice of problem.choices) {
          expect(choice).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });

  it("keeps amounts inside the tier cap and uses two steps only at the top", () => {
    const rand = seeded(5);
    for (let i = 0; i < 40; i += 1) {
      const small = buildBargainProblem(1, rand);
      expect(small.kind).not.toBe("twoStep");
      expect(Math.max(...Object.values(small.numbers))).toBeLessThanOrEqual(20);
      const large = buildBargainProblem(4, rand);
      expect(large.kind).not.toBe("twoStep");
      expect(Math.max(...Object.values(large.numbers))).toBeLessThanOrEqual(100);
    }
    const twoSteps = Array.from({ length: 30 }, () => buildBargainProblem(5, rand)).filter(
      (problem) => problem.kind === "twoStep",
    );
    expect(twoSteps.length).toBeGreaterThan(0);
  });

  it("fills the template with translated item names", () => {
    const problem = buildBargainProblem(2, seeded(21));
    const text = describeBargain(problem, tx);
    expect(text).not.toMatch(/\{\w+\}/);
    expect(text).toContain("₹");
    expect(fillTemplate("₹{a} and {b}", { a: 5, b: "tea" })).toBe("₹5 and tea");
  });

  it("chooses the smallest covering note", () => {
    expect(noteFor(8, 20)).toBe(10);
    expect(noteFor(15, 20)).toBe(20);
    expect(noteFor(45, 50)).toBe(50);
    expect(noteFor(19, 20)).toBe(20);
    expect(bargainChoices(0, seeded(2)).every((value) => value >= 0)).toBe(true);
  });
});

describe("sequencing stories", () => {
  it("rotates by day and level across all three stories", () => {
    const seen = new Set<string>();
    for (let day = 0; day < 7; day += 1) {
      seen.add(sequenceForDay(new Date(2026, 8, 6 + day), 3));
    }
    expect(seen.size).toBe(SEQUENCE_IDS.length);
    expect(sequenceForDay(new Date(2026, 8, 7), 1)).not.toBe(sequenceForDay(new Date(2026, 8, 7), 2));
  });

  it("drops only the optional step on four-step levels and keeps the ending", () => {
    for (const id of SEQUENCE_IDS) {
      const sequence = SEQUENCES[id];
      const five = stepsForLevel(sequence, 5);
      const four = stepsForLevel(sequence, 4);
      expect(five).toHaveLength(5);
      expect(four).toHaveLength(4);
      expect(four.map((step) => step.id)).not.toContain(sequence.optional);
      expect(four[four.length - 1]?.id).toBe(five[five.length - 1]?.id);
      for (const step of five) {
        expect(enJson[step.label], step.id).toBeTruthy();
      }
    }
  });

  it("never presents the steps already in order", () => {
    const steps = stepsForLevel(SEQUENCES.makeTea, 5).map((step) => step.id);
    for (let seed = 1; seed < 40; seed += 1) {
      const order = shuffleOutOfOrder(steps, seeded(seed));
      expect(order.sort()).toEqual([...steps].sort());
      const again = shuffleOutOfOrder(steps, seeded(seed));
      expect(again.every((step, i) => step === steps[i])).toBe(false);
    }
    // Even a generator that never swaps must produce an out-of-order list.
    expect(shuffleOutOfOrder(steps, () => 0.999).every((step, i) => step === steps[i])).toBe(false);
  });
});

describe("family quiz narrative", () => {
  it("withholds the name in the question and returns it in the follow-up", () => {
    const meta = { name: "Bikash", location: "Jorhat", year: 1985 };
    expect(facePrompt(meta, tx)).toBe("A photo from Jorhat, 1985. Who is this?");
    expect(facePrompt(meta, tx)).not.toContain("Bikash");
    expect(faceFollowUp(meta, tx)).toBe("Yes — Bikash. That was Jorhat, 1985.");
  });

  it("degrades gracefully when place or year is missing", () => {
    expect(facePrompt({ name: "Anima", location: "Tezpur" }, tx)).toBe("A photo from Tezpur. Who is this?");
    expect(facePrompt({ name: "Anima", year: 1990 }, tx)).toBe("A photo from 1990. Who is this?");
    expect(facePrompt({ name: "Anima" }, tx)).toBe(tx("whoIsThis"));
    expect(faceFollowUp({ name: "Anima" }, tx)).toBe("Yes — Anima.");
    expect(faceFollowUp({ name: "Anima", year: 1990 }, tx)).toBe("Yes — Anima. That was in 1990.");
  });
});
