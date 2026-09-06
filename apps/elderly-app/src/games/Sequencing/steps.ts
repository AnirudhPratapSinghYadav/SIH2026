import { itemArt, type ItemArt } from "../../data/culturalItems";
import { GAME_ASSETS } from "../../data/gameAssets";
import type { MessageKey } from "../../i18n";

/**
 * Real activities of daily living an elder in Assam knows by heart. Each
 * sequence has five ordered steps; the easy levels drop one middle step
 * (`optional`) so the story still makes sense with four.
 */
export type SequenceId = "makeTea" | "bihuReady" | "morningRoutine";

export type SeqStepId =
  | "seqBoilWater"
  | "seqAddTeaLeaves"
  | "seqAddMilk"
  | "seqAddSugar"
  | "seqPourTea"
  | "seqWearGamosa"
  | "seqLightLamp"
  | "seqOfferBihuwan"
  | "seqPlayDhol"
  | "seqDance"
  | "seqWake"
  | "seqWashFace"
  | "seqPrayer"
  | "seqMorningTea"
  | "seqBreakfast";

export type SeqStep = { id: SeqStepId; label: MessageKey; art: ItemArt };

export type Sequence = {
  id: SequenceId;
  title: MessageKey;
  steps: SeqStep[];
  /** Step id dropped on the 4-step levels. */
  optional: SeqStepId;
};

function sequencingSprite(index: number): ItemArt {
  return { kind: "sprite", src: GAME_ASSETS.sequencingSheet, index, count: 5 };
}

export const SEQUENCES: Record<SequenceId, Sequence> = {
  makeTea: {
    id: "makeTea",
    title: "seqTitleMakeTea",
    optional: "seqAddSugar",
    steps: [
      { id: "seqBoilWater", label: "seqBoilWater", art: { kind: "svg", id: "boilWater" } },
      { id: "seqAddTeaLeaves", label: "seqAddTeaLeaves", art: { kind: "svg", id: "teaLeaf" } },
      { id: "seqAddMilk", label: "seqAddMilk", art: { kind: "svg", id: "milk" } },
      { id: "seqAddSugar", label: "seqAddSugar", art: { kind: "svg", id: "sugar" } },
      { id: "seqPourTea", label: "seqPourTea", art: itemArt("teaCup") },
    ],
  },
  bihuReady: {
    id: "bihuReady",
    title: "seqTitleBihu",
    optional: "seqOfferBihuwan",
    steps: [
      { id: "seqWearGamosa", label: "seqWearGamosa", art: itemArt("gamosa") },
      { id: "seqLightLamp", label: "seqLightLamp", art: itemArt("lamp") },
      { id: "seqOfferBihuwan", label: "seqOfferBihuwan", art: itemArt("bota") },
      { id: "seqPlayDhol", label: "seqPlayDhol", art: itemArt("dhol") },
      { id: "seqDance", label: "seqDance", art: { kind: "svg", id: "dance" } },
    ],
  },
  morningRoutine: {
    id: "morningRoutine",
    title: "seqTitleMorning",
    optional: "seqMorningTea",
    steps: [
      { id: "seqWake", label: "seqWake", art: sequencingSprite(0) },
      { id: "seqWashFace", label: "seqWashFace", art: { kind: "svg", id: "washFace" } },
      { id: "seqPrayer", label: "seqPrayer", art: itemArt("xorai") },
      { id: "seqMorningTea", label: "seqMorningTea", art: itemArt("teaCup") },
      { id: "seqBreakfast", label: "seqBreakfast", art: sequencingSprite(2) },
    ],
  },
};

export const SEQUENCE_IDS: SequenceId[] = ["makeTea", "bihuReady", "morningRoutine"];

/** Rotates the story by weekday and level so consecutive days (or levels) feel different. */
export function sequenceForDay(date: Date, difficulty: number): SequenceId {
  const index = (date.getDay() + Math.max(0, Math.round(difficulty))) % SEQUENCE_IDS.length;
  return SEQUENCE_IDS[index] ?? "makeTea";
}

/** The ordered steps for a level: all five, or four with the optional one dropped. */
export function stepsForLevel(sequence: Sequence, stepCount: number): SeqStep[] {
  if (stepCount >= sequence.steps.length) {
    return sequence.steps;
  }
  return sequence.steps.filter((step) => step.id !== sequence.optional).slice(0, stepCount);
}

/**
 * Shuffles so the steps are never presented already in order. `rand` is
 * injectable; with a hostile generator it still returns an out-of-order list
 * by rotating as a last resort.
 */
export function shuffleOutOfOrder<T>(items: T[], rand: () => number = Math.random): T[] {
  if (items.length < 2) {
    return [...items];
  }
  let attempt = 0;
  let next = [...items];
  do {
    next = [...items];
    for (let i = next.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rand() * (i + 1));
      const a = next[i];
      const b = next[j];
      if (a !== undefined && b !== undefined) {
        next[i] = b;
        next[j] = a;
      }
    }
    attempt += 1;
  } while (attempt < 8 && next.every((item, i) => item === items[i]));
  if (next.every((item, i) => item === items[i])) {
    next = [...items.slice(1), items[0] as T];
  }
  return next;
}
