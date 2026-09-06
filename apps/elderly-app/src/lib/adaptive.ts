/** Client-side staircase — mirrors backend adaptive_difficulty.py */

export const STRONG_ACCURACY_THRESHOLD = 80;
export const POOR_ACCURACY_THRESHOLD = 50;
export const ROUNDS_TO_LEVEL_UP = 3;
export const ROUNDS_TO_LEVEL_DOWN = 2;
export const MIN_DIFFICULTY = 1;
export const MAX_DIFFICULTY = 5;
export const DEFAULT_DIFFICULTY = 3;

export function clampDifficulty(level: number): number {
  return Math.max(MIN_DIFFICULTY, Math.min(MAX_DIFFICULTY, Math.round(level)));
}

export function nextDifficulty(
  currentDifficulty: number,
  recentAccuracies: number[],
): number {
  let level = clampDifficulty(currentDifficulty);
  let strongStreak = 0;
  let poorStreak = 0;

  for (const accuracy of recentAccuracies) {
    if (accuracy >= STRONG_ACCURACY_THRESHOLD) {
      strongStreak += 1;
      poorStreak = 0;
      if (strongStreak >= ROUNDS_TO_LEVEL_UP) {
        level = clampDifficulty(level + 1);
        strongStreak = 0;
      }
    } else if (accuracy <= POOR_ACCURACY_THRESHOLD) {
      poorStreak += 1;
      strongStreak = 0;
      if (poorStreak >= ROUNDS_TO_LEVEL_DOWN) {
        level = clampDifficulty(level - 1);
        poorStreak = 0;
      }
    } else {
      strongStreak = 0;
      poorStreak = 0;
    }
  }
  return level;
}

export type SessionLike = {
  difficulty: number;
  accuracy: number;
  completedOrQuit?: "completed" | "quit" | string;
};

/**
 * Seeds the staircase from where the player actually left off: start at the
 * difficulty of the most recent completed session, then replay the accuracy
 * streak recorded since that level was reached. Quits count as poor rounds
 * (accuracy already reflects partial progress) but never seed the level.
 */
export function difficultyFromHistory(rows: SessionLike[]): number {
  if (rows.length === 0) {
    return DEFAULT_DIFFICULTY;
  }
  const lastCompleted = [...rows].reverse().find((row) => row.completedOrQuit !== "quit");
  const base = clampDifficulty(lastCompleted?.difficulty ?? DEFAULT_DIFFICULTY);
  // Only the rounds played at the current level should move the staircase.
  const sinceLevel: number[] = [];
  for (let i = rows.length - 1; i >= 0; i -= 1) {
    const row = rows[i];
    if (!row) {
      continue;
    }
    if (row.completedOrQuit !== "quit" && clampDifficulty(row.difficulty) !== base) {
      break;
    }
    sinceLevel.unshift(row.accuracy);
  }
  return nextDifficulty(base, sinceLevel);
}

export type AdaptiveTrend = "harder" | "easier" | "keep";

/** Plain-language outlook for the result screen, based on the level just played and the new seed. */
export function adaptiveTrend(playedDifficulty: number, upcomingDifficulty: number): AdaptiveTrend {
  if (upcomingDifficulty > playedDifficulty) {
    return "harder";
  }
  if (upcomingDifficulty < playedDifficulty) {
    return "easier";
  }
  return "keep";
}

/* ───────────── Memory Match ───────────── */

/** Pairs per level: 3 / 4 / 5 / 6 / 8 — every level is visibly different. */
export function memoryPairCount(difficulty: number): number {
  const level = clampDifficulty(difficulty);
  if (level <= 1) return 3;
  if (level === 2) return 4;
  if (level === 3) return 5;
  if (level === 4) return 6;
  return 8;
}

/** Mismatch flip-back shortens as the player gets stronger (less time to study). */
export function memoryMismatchMs(difficulty: number): number {
  const level = clampDifficulty(difficulty);
  return 1400 - level * 160; // 1240 → 600
}

/* ───────────── Attention ───────────── */

/** Wait band before the target shows; harder levels vary more so it can't be timed. */
export function attentionDelayMs(difficulty: number): number {
  const level = clampDifficulty(difficulty);
  const base = 800 + level * 120;
  return base + Math.random() * (500 + level * 220);
}

export function attentionRounds(difficulty: number): number {
  return 6 + Math.min(4, Math.max(0, clampDifficulty(difficulty) - 2));
}

/** Number of target beds shown (2×2 on easy, 2×3 on hard). */
export function attentionSlotCount(difficulty: number): number {
  return clampDifficulty(difficulty) >= 4 ? 6 : 4;
}

/**
 * Tea Leaf Picking: how many twigs / yellowed leaves appear beside the fresh
 * leaf and must NOT be tapped. None on the easy levels so the task stays a pure
 * reaction test; one from level 3, two on the top level.
 */
export function attentionDistractorCount(difficulty: number): number {
  const level = clampDifficulty(difficulty);
  if (level <= 2) return 0;
  if (level <= 4) return 1;
  return 2;
}

/** Family photo pairs only join Gamosa Pairs at the two hardest levels. */
export function memoryFamilyPhotoMode(difficulty: number): boolean {
  return clampDifficulty(difficulty) >= 4;
}

/* ───────────── Sequencing ───────────── */

export function sequencingStepCount(difficulty: number): number {
  const level = clampDifficulty(difficulty);
  if (level <= 2) return 4;
  if (level <= 4) return 5;
  return 5;
}

/* ───────────── Picture Naming ───────────── */

export function namingItemCount(difficulty: number): number {
  return Math.min(6, 6 + Math.max(0, clampDifficulty(difficulty) - 5));
}

/** 2 choices on level 1, 3 on levels 2-3, 4 on levels 4-5. */
export function namingChoiceCount(difficulty: number): number {
  const level = clampDifficulty(difficulty);
  if (level <= 1) return 2;
  if (level <= 3) return 3;
  return 4;
}

/* ───────────── Arithmetic ───────────── */

export function arithmeticMaxOperand(difficulty: number): number {
  const level = clampDifficulty(difficulty);
  if (level <= 1) return 5;
  if (level === 2) return 9;
  if (level === 3) return 12;
  if (level === 4) return 15;
  return 20;
}

export function arithmeticRounds(difficulty: number): number {
  return 6 + Math.min(2, Math.max(0, clampDifficulty(difficulty) - 3));
}

/**
 * Market Bargain word problems grow through the rupee amounts rather than
 * timers: ≤₹20 → ≤₹50 → ≤₹100 → two purchases from one note.
 */
export type BargainTier = "small" | "medium" | "large" | "twoStep";

export function bargainTier(difficulty: number): BargainTier {
  const level = clampDifficulty(difficulty);
  if (level <= 2) return "small";
  if (level === 3) return "medium";
  if (level === 4) return "large";
  return "twoStep";
}

export function bargainMaxRupees(tier: BargainTier): number {
  if (tier === "small") return 20;
  if (tier === "medium") return 50;
  return 100;
}

/* ───────────── Path Maze ───────────── */

export function mazeGridSize(difficulty: number): number {
  const level = clampDifficulty(difficulty);
  if (level <= 2) return 3;
  if (level <= 4) return 4;
  return 5;
}

/** How long the full path stays visible before it hides. */
export function mazePreviewMs(difficulty: number): number {
  const level = clampDifficulty(difficulty);
  return 3200 - level * 300; // 2900 → 1700
}

/* ───────────── Face Recall ───────────── */

export function faceRecallRoundCount(difficulty: number): number {
  const level = clampDifficulty(difficulty);
  if (level <= 2) return 4;
  if (level <= 4) return 5;
  return 6;
}
