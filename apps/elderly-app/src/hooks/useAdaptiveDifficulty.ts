import { useCallback, useEffect, useState } from "react";

import { recentSessionsForGame } from "../db/syncOutbox";
import { ADAPTIVE_REFRESH_EVENT } from "../lib/adaptiveEvents";
import {
  DEFAULT_DIFFICULTY,
  attentionDelayMs,
  attentionRounds,
  attentionSlotCount,
  difficultyFromHistory,
  memoryMismatchMs,
  memoryPairCount,
  namingChoiceCount,
  namingItemCount,
  sequencingStepCount,
} from "../lib/adaptive";

export type AdaptiveProfile = {
  difficulty: number;
  pairCount: number;
  mismatchMs: number;
  flowerDelayMs: () => number;
  rounds: number;
  slots: number;
  stepCount: number;
  namingCount: number;
  namingChoices: number;
  ready: boolean;
};

/** Reads the next difficulty for a game from local session history (seeded from the last level played). */
export async function loadDifficultyFor(gameType: string): Promise<number> {
  const rows = await recentSessionsForGame(gameType);
  return difficultyFromHistory(
    rows.map((row) => ({
      difficulty: row.difficulty,
      accuracy: row.accuracy,
      completedOrQuit: row.completedOrQuit,
    })),
  );
}

export function useAdaptiveDifficulty(gameType: string): AdaptiveProfile {
  const [difficulty, setDifficulty] = useState(DEFAULT_DIFFICULTY);
  const [ready, setReady] = useState(false);

  const reload = useCallback(async () => {
    try {
      setDifficulty(await loadDifficultyFor(gameType));
    } catch {
      setDifficulty(DEFAULT_DIFFICULTY);
    }
    setReady(true);
  }, [gameType]);

  useEffect(() => {
    let cancelled = false;
    void reload().then(() => {
      if (cancelled) {
        return;
      }
    });
    return () => {
      cancelled = true;
    };
  }, [reload]);

  useEffect(() => {
    function onRecorded(event: Event) {
      const detail = (event as CustomEvent<{ gameType: string }>).detail;
      if (detail?.gameType === gameType) {
        void reload();
      }
    }
    window.addEventListener(ADAPTIVE_REFRESH_EVENT, onRecorded);
    return () => window.removeEventListener(ADAPTIVE_REFRESH_EVENT, onRecorded);
  }, [gameType, reload]);

  return {
    difficulty,
    pairCount: memoryPairCount(difficulty),
    mismatchMs: memoryMismatchMs(difficulty),
    flowerDelayMs: () => attentionDelayMs(difficulty),
    rounds: attentionRounds(difficulty),
    slots: attentionSlotCount(difficulty),
    stepCount: sequencingStepCount(difficulty),
    namingCount: namingItemCount(difficulty),
    namingChoices: namingChoiceCount(difficulty),
    ready,
  };
}
