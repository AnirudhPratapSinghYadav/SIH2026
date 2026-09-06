import { useEffect, useRef } from "react";

import {
  clearActiveGame,
  registerActiveGame,
  type QuitSnapshot,
} from "../lib/gameSessionRegistry";
import type { GameSessionInput } from "./useGameSession";

type RegisterArgs = {
  gameType: string;
  gamePath: string;
  difficulty: number;
  recordResult: (input: GameSessionInput) => Promise<void>;
  elapsedSec: () => number;
  /** Optional partial-progress reporter so a quit still carries real telemetry. */
  snapshot?: () => QuitSnapshot;
};

/**
 * Registers the running game so Back/Home (or a route change) records a
 * `quit` session instead of silently dropping the attempt. Every game hook
 * must call this — the dashboard's completion rate depends on it.
 */
export function useRegisterGameQuit({
  gameType,
  gamePath,
  difficulty,
  recordResult,
  elapsedSec,
  snapshot,
}: RegisterArgs) {
  const snapshotRef = useRef(snapshot);
  useEffect(() => {
    snapshotRef.current = snapshot;
  }, [snapshot]);

  useEffect(() => {
    registerActiveGame({
      gameType,
      gamePath,
      difficulty,
      started: true,
      completed: false,
      snapshot: () => snapshotRef.current?.() ?? {},
      recordQuit: async (input) => {
        await recordResult({ ...input, completedOrQuit: "quit", sessionDurationSec: elapsedSec() });
      },
    });
    return () => clearActiveGame();
  }, [difficulty, elapsedSec, gamePath, gameType, recordResult]);
}
