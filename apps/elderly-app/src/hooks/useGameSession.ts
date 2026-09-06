import { useCallback, useRef, useState } from "react";

import { readAccessToken } from "./useOfflineSync";
import { persistCompletedGameSession } from "../db/syncOutbox";
import { notifyAdaptiveRefresh } from "../lib/adaptiveEvents";
import { markActiveGameCompleted } from "../lib/gameSessionRegistry";
import { rememberGame } from "../store/sessionPrefs";
import type { GameSessionInput } from "../types/gameSession";

export type { GameSessionInput } from "../types/gameSession";

export type SaveState = "idle" | "saving" | "saved" | "queued";

function newClientId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `local-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

async function readUserId(): Promise<string> {
  const fromSession = window.sessionStorage.getItem("smriti.userId");
  if (fromSession) {
    return fromSession;
  }
  const { db } = await import("../db/dexie");
  const paired = await db.paired.toCollection().first();
  return paired?.id ?? "local-demo-user";
}

export function useGameSession() {
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const startedAt = useRef(Date.now());

  const markStarted = useCallback((gamePath: string) => {
    startedAt.current = Date.now();
    rememberGame(gamePath);
  }, []);

  const elapsedSec = useCallback(() => {
    return Math.max(1, Math.round((Date.now() - startedAt.current) / 1000));
  }, []);

  const recordResult = useCallback(async (input: GameSessionInput) => {
    setSaveState("saving");
    const clientGeneratedId = newClientId();
    const userId = await readUserId();
    const session = {
      clientGeneratedId,
      userId,
      gameType: input.gameType,
      difficulty: input.difficulty,
      accuracy: input.accuracy,
      reactionTimeMs: input.reactionTimeMs,
      errors: input.errors,
      hintsUsed: input.hintsUsed ?? 0,
      sessionDurationSec: input.sessionDurationSec || elapsedSec(),
      completedOrQuit: input.completedOrQuit ?? "completed",
      playedAt: new Date().toISOString(),
      synced: 0,
    };

    const token = readAccessToken();
    const outcome = await persistCompletedGameSession(session, token);
    notifyAdaptiveRefresh(input.gameType);
    markActiveGameCompleted();
    window.sessionStorage.setItem("smriti.lastDifficulty", String(session.difficulty));
    window.sessionStorage.setItem("smriti.lastGameType", session.gameType);
    window.sessionStorage.setItem("smriti.lastAccuracy", String(session.accuracy));
    window.sessionStorage.setItem("smriti.lastSave", outcome);
    if (session.completedOrQuit === "completed") {
      const summary: LastResult = {
        gameType: session.gameType,
        gamePath: input.gamePath,
        difficulty: session.difficulty,
        accuracy: session.accuracy,
        reactionTimeMs: session.reactionTimeMs,
        errors: session.errors,
        hintsUsed: session.hintsUsed,
        sessionDurationSec: session.sessionDurationSec,
        save: outcome === "saved" ? "saved" : "queued",
        playedAt: session.playedAt,
      };
      window.sessionStorage.setItem(LAST_RESULT_KEY, JSON.stringify(summary));
    }
    setSaveState(outcome === "saved" ? "saved" : "queued");
  }, [elapsedSec]);

  return { markStarted, recordResult, saveState, elapsedSec };
}

const LAST_RESULT_KEY = "smriti.lastResult";

export type LastResult = {
  gameType: string;
  gamePath: string;
  difficulty: number;
  accuracy: number;
  reactionTimeMs: number;
  errors: number;
  hintsUsed: number;
  sessionDurationSec: number;
  save: "saved" | "queued";
  playedAt: string;
};

export function readLastResult(): LastResult | null {
  const raw = window.sessionStorage.getItem(LAST_RESULT_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<LastResult>;
    if (typeof parsed.gameType !== "string" || typeof parsed.accuracy !== "number") {
      return null;
    }
    return {
      gameType: parsed.gameType,
      gamePath: parsed.gamePath ?? "/games",
      difficulty: parsed.difficulty ?? 3,
      accuracy: parsed.accuracy,
      reactionTimeMs: parsed.reactionTimeMs ?? 0,
      errors: parsed.errors ?? 0,
      hintsUsed: parsed.hintsUsed ?? 0,
      sessionDurationSec: parsed.sessionDurationSec ?? 0,
      save: parsed.save === "saved" ? "saved" : "queued",
      playedAt: parsed.playedAt ?? new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function lastSaveNote(): "saved" | "queued" | null {
  const value = window.sessionStorage.getItem("smriti.lastSave");
  if (value === "saved" || value === "queued") {
    return value;
  }
  return null;
}
