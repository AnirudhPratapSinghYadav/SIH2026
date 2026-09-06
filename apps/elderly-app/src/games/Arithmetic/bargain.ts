import type { CulturalItemId } from "../../data/culturalItems";
import type { MessageKey } from "../../i18n";
import { bargainMaxRupees, bargainTier, type BargainTier } from "../../lib/adaptive";
import { fillTemplate } from "../../lib/template";

export { fillTemplate };

/**
 * Market Bargain — arithmetic as it happens at the weekly haat: change from a
 * note, the total for a few cups of tea, or what is left after two purchases.
 * Pure: every function takes an injectable `rand` so tests are deterministic.
 */
export type BargainKind = "change" | "total" | "twoStep";

type PricedItem = {
  id: CulturalItemId;
  /** "a gamosa" — singular phrase used with "A {item} costs". */
  one: MessageKey;
  /** "cups of tea" — plural phrase used with "{count} {item} cost". Absent = not sold by count. */
  many?: MessageKey;
  min: number;
  max: number;
};

const ITEMS: PricedItem[] = [
  { id: "teaCup", one: "bargainTea", many: "bargainTeaPlural", min: 5, max: 15 },
  { id: "tamulPaan", one: "bargainTamul", many: "bargainTamulPlural", min: 5, max: 10 },
  { id: "pitha", one: "bargainPitha", many: "bargainPithaPlural", min: 10, max: 25 },
  { id: "kol", one: "bargainKol", many: "bargainKolPlural", min: 5, max: 10 },
  { id: "bhutJolokia", one: "bargainJolokia", min: 10, max: 30 },
  { id: "gamosa", one: "bargainGamosa", min: 30, max: 90 },
  { id: "jaapi", one: "bargainJaapi", min: 40, max: 90 },
  { id: "fish", one: "bargainFish", min: 40, max: 90 },
];

const NOTES = [10, 20, 50, 100];

export type BargainProblem = {
  kind: BargainKind;
  tier: BargainTier;
  /** Picture shown beside the question. */
  item: CulturalItemId;
  /** Template key in the i18n catalogue. */
  templateKey: "bargainChange" | "bargainTotal" | "bargainTwoStep";
  /** Numbers to fill; item names are message keys the caller translates. */
  numbers: Record<string, number>;
  words: Record<string, MessageKey>;
  answer: number;
  choices: number[];
};

function between(min: number, max: number, rand: () => number): number {
  const lo = Math.ceil(min);
  const hi = Math.floor(max);
  if (hi <= lo) return lo;
  return lo + Math.floor(rand() * (hi - lo + 1));
}

function pick<T>(items: T[], rand: () => number): T {
  return items[Math.min(items.length - 1, Math.floor(rand() * items.length))] as T;
}

/** The smallest note that covers `price` without exceeding `cap`; falls back to the cap itself. */
export function noteFor(price: number, cap: number): number {
  const note = NOTES.find((value) => value >= price && value <= cap);
  return note ?? cap;
}

/** Four unique, never-negative options that always include the answer. */
export function bargainChoices(answer: number, rand: () => number = Math.random, count = 4): number[] {
  const set = new Set<number>([answer]);
  const deltas = [1, 2, 3, 5, 10, 4, 6, 8];
  let guard = 0;
  while (set.size < count && guard < 200) {
    guard += 1;
    const delta = pick(deltas, rand);
    const candidate = rand() > 0.5 ? answer + delta : answer - delta;
    if (candidate >= 0) {
      set.add(candidate);
    }
  }
  // Deterministic top-up if the random walk got stuck (answer 0, tiny caps).
  let extra = 1;
  while (set.size < count) {
    set.add(answer + extra);
    extra += 1;
  }
  const choices = Array.from(set);
  for (let i = choices.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const a = choices[i];
    const b = choices[j];
    if (a !== undefined && b !== undefined) {
      choices[i] = b;
      choices[j] = a;
    }
  }
  return choices;
}

function changeProblem(tier: BargainTier, cap: number, rand: () => number): BargainProblem {
  const candidates = ITEMS.filter((item) => item.min <= cap - 1);
  const item = pick(candidates.length ? candidates : ITEMS.slice(0, 1), rand);
  const price = between(item.min, Math.min(item.max, cap - 1), rand);
  const have = noteFor(price, cap);
  const answer = Math.max(0, have - price);
  return {
    kind: "change",
    tier,
    item: item.id,
    templateKey: "bargainChange",
    numbers: { have, price },
    words: { item: item.one },
    answer,
    choices: bargainChoices(answer, rand),
  };
}

function totalProblem(tier: BargainTier, cap: number, rand: () => number): BargainProblem {
  const count = between(2, cap <= 20 ? 3 : 4, rand);
  const candidates = ITEMS.filter((item) => item.many && item.min <= Math.floor(cap / count));
  const item = pick(candidates.length ? candidates : ITEMS.slice(0, 1), rand);
  const price = between(item.min, Math.min(item.max, Math.floor(cap / count)), rand);
  const answer = count * price;
  return {
    kind: "total",
    tier,
    item: item.id,
    templateKey: "bargainTotal",
    numbers: { count, price },
    words: { item: item.many ?? item.one },
    answer,
    choices: bargainChoices(answer, rand),
  };
}

function twoStepProblem(tier: BargainTier, cap: number, rand: () => number): BargainProblem {
  const have = cap;
  const first = pick(ITEMS.filter((item) => item.max <= cap - 10), rand);
  const priceA = between(first.min, Math.min(first.max, cap - 10), rand);
  const room = have - priceA - 1;
  const seconds = ITEMS.filter((item) => item.id !== first.id && item.min <= room);
  const second = pick(seconds.length ? seconds : [first], rand);
  const priceB = between(second.min, Math.min(second.max, room), rand);
  const answer = Math.max(0, have - priceA - priceB);
  return {
    kind: "twoStep",
    tier,
    item: first.id,
    templateKey: "bargainTwoStep",
    numbers: { have, priceA, priceB },
    words: { itemA: first.one, itemB: second.one },
    answer,
    choices: bargainChoices(answer, rand),
  };
}

export function buildBargainProblem(difficulty: number, rand: () => number = Math.random): BargainProblem {
  const tier = bargainTier(difficulty);
  const cap = bargainMaxRupees(tier);
  if (tier === "twoStep" && rand() < 0.7) {
    return twoStepProblem(tier, cap, rand);
  }
  return rand() < 0.5 ? changeProblem(tier, cap, rand) : totalProblem(tier, cap, rand);
}

/** The question in the elder's language. */
export function describeBargain(problem: BargainProblem, tx: (key: MessageKey) => string): string {
  const words: Record<string, string> = {};
  for (const [slot, key] of Object.entries(problem.words)) {
    words[slot] = tx(key);
  }
  return fillTemplate(tx(problem.templateKey), { ...problem.numbers, ...words });
}
