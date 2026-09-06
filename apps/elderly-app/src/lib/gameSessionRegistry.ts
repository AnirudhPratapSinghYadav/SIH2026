import type { GameSessionInput } from "../types/gameSession";

/** Partial progress a game can report when the user leaves mid-way. */
export type QuitSnapshot = {
  errors?: number;
  hintsUsed?: number;
  /** 0-100; how much of the game was finished when quitting. */
  progressPct?: number;
  reactionTimeMs?: number;
};

type ActiveGame = {
  gameType: string;
  gamePath: string;
  difficulty: number;
  started: boolean;
  completed: boolean;
  snapshot?: () => QuitSnapshot;
  recordQuit: (input: Omit<GameSessionInput, "completedOrQuit">) => Promise<void>;
};

let active: ActiveGame | null = null;

export function registerActiveGame(game: ActiveGame): void {
  active = game;
}

export function markActiveGameCompleted(): void {
  if (active) {
    active.completed = true;
  }
}

export function clearActiveGame(): void {
  active = null;
}

export function hasActiveGame(): boolean {
  return Boolean(active && active.started && !active.completed);
}

export async function quitActiveGameIfNeeded(): Promise<void> {
  if (!active || active.completed || !active.started) {
    active = null;
    return;
  }
  const snapshot = active;
  active = null;
  const partial = snapshot.snapshot?.() ?? {};
  try {
    await snapshot.recordQuit({
      gameType: snapshot.gameType,
      gamePath: snapshot.gamePath,
      difficulty: snapshot.difficulty,
      // A quit is scored by how far the user got, not as an automatic zero.
      accuracy: Math.max(0, Math.min(100, Math.round(partial.progressPct ?? 0))),
      reactionTimeMs: partial.reactionTimeMs ?? 0,
      errors: partial.errors ?? 0,
      hintsUsed: partial.hintsUsed ?? 0,
      sessionDurationSec: 1,
    });
  } catch {
    // Never block navigation on telemetry.
  }
}
