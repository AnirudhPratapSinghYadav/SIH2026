import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { generateMazePath, type MazeCell } from "../games/PathMaze/logic";
import { mazeGridSize, mazePreviewMs } from "../lib/adaptive";
import { playArrivalChime, playStepChime } from "../lib/ambientChime";
import { useI18n } from "../context/LanguageContext";
import { useCompanionVoice } from "../voice/CompanionVoice";
import { useAdaptiveDifficulty } from "./useAdaptiveDifficulty";
import { useFeedback } from "./useFeedback";
import { useGameSession } from "./useGameSession";
import { useRegisterGameQuit } from "./useRegisterGameQuit";

export type MazePhase = "preview" | "walk" | "done";

const WRONG_TAPS_BEFORE_RESHOW = 3;

/**
 * Way Home — a visuospatial memory task framed as a village path: the route
 * from "you" to the house is shown for a few seconds, hidden, and the player
 * walks it from memory. A hint (counted) reveals the next step; three wrong
 * taps re-show the path and log a round error. Each correct step plays a soft
 * chime that rises as home gets closer (only when the companion voice is on,
 * and only ever from inside a tap).
 */
export function usePathMazeGame() {
  const { tx } = useI18n();
  const navigate = useNavigate();
  const { voiceEnabled } = useCompanionVoice();
  const adaptive = useAdaptiveDifficulty("path_maze");
  const { markStarted, recordResult, elapsedSec } = useGameSession();
  const { feedback, correct, wrong } = useFeedback();
  const size = mazeGridSize(adaptive.difficulty);
  const [path, setPath] = useState<MazeCell[]>([]);
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<MazePhase>("preview");
  const [nudge, setNudge] = useState("");
  const [hintCell, setHintCell] = useState<MazeCell | null>(null);
  const [wrongCell, setWrongCell] = useState<MazeCell | null>(null);
  const errors = useRef(0);
  const wrongStreak = useRef(0);
  const hintsUsed = useRef(0);
  const reshows = useRef(0);
  const finished = useRef(false);
  const timers = useRef<number[]>([]);

  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.current = timers.current.filter((t) => t !== id);
      fn();
    }, ms);
    timers.current.push(id);
  }, []);

  useEffect(
    () => () => {
      timers.current.forEach((id) => window.clearTimeout(id));
      timers.current = [];
    },
    [],
  );

  useRegisterGameQuit({
    gameType: "path_maze",
    gamePath: "/games/path-maze",
    difficulty: adaptive.difficulty,
    recordResult,
    elapsedSec,
    snapshot: () => ({
      errors: errors.current,
      hintsUsed: hintsUsed.current,
      progressPct: path.length > 1 ? (progress / (path.length - 1)) * 100 : 0,
    }),
  });

  useEffect(() => {
    markStarted("/games/path-maze");
  }, [markStarted]);

  // New maze for every play: reseed with the clock.
  useEffect(() => {
    if (!adaptive.ready) return;
    setPath(generateMazePath(size, Date.now()));
    setProgress(0);
    setPhase("preview");
    setNudge(tx("pathWatch"));
    setHintCell(null);
    errors.current = 0;
    wrongStreak.current = 0;
    hintsUsed.current = 0;
    reshows.current = 0;
    finished.current = false;
  }, [adaptive.ready, size, tx]);

  // Preview → walk after the level-scaled delay.
  useEffect(() => {
    if (phase !== "preview" || path.length === 0) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setPhase("walk");
      setNudge(tx("pathWalk"));
    }, mazePreviewMs(adaptive.difficulty));
    return () => window.clearTimeout(timer);
  }, [adaptive.difficulty, path.length, phase, tx]);

  const finish = useCallback(() => {
    finished.current = true;
    setPhase("done");
    setNudge(tx("pathComplete"));
    const steps = Math.max(1, path.length - 1);
    // Each wrong tap costs; each re-show costs more; hints are tracked separately.
    const penalty = errors.current * 8 + reshows.current * 10;
    later(() => {
      void recordResult({
        gameType: "path_maze",
        gamePath: "/games/path-maze",
        difficulty: adaptive.difficulty,
        accuracy: Math.max(0, Math.min(100, 100 - penalty)),
        reactionTimeMs: Math.round((elapsedSec() * 1000) / steps),
        errors: errors.current,
        hintsUsed: hintsUsed.current,
        sessionDurationSec: elapsedSec(),
      }).then(() => navigate("/games/path-maze/result", { replace: true }));
    }, 900);
  }, [adaptive.difficulty, elapsedSec, later, navigate, path.length, recordResult, tx]);

  const tap = useCallback(
    (row: number, col: number) => {
      if (finished.current || phase !== "walk") return;
      const expected = path[progress + 1];
      if (!expected) return;
      if (expected.row !== row || expected.col !== col) {
        // Tapping where you already are is not a mistake.
        const here = path[progress];
        if (here && here.row === row && here.col === col) return;
        errors.current += 1;
        wrongStreak.current += 1;
        setWrongCell({ row, col });
        wrong();
        later(() => setWrongCell(null), 450);
        if (wrongStreak.current >= WRONG_TAPS_BEFORE_RESHOW) {
          wrongStreak.current = 0;
          reshows.current += 1;
          setHintCell(null);
          setPhase("preview");
          setNudge(tx("pathShowAgain"));
        } else {
          setNudge(tx("pathWrongTurn"));
        }
        return;
      }
      const next = progress + 1;
      wrongStreak.current = 0;
      setProgress(next);
      setHintCell(null);
      correct();
      if (next + 1 >= path.length) {
        if (voiceEnabled) {
          playArrivalChime();
        }
        finish();
        return;
      }
      if (voiceEnabled) {
        playStepChime(next / Math.max(1, path.length - 1));
      }
      setNudge(tx("pathWalk"));
    },
    [correct, finish, later, path, phase, progress, tx, voiceEnabled, wrong],
  );

  const requestHint = useCallback(() => {
    if (finished.current || phase !== "walk") return;
    const next = path[progress + 1];
    if (!next) return;
    hintsUsed.current += 1;
    setHintCell(next);
    setNudge(tx("pathHint"));
  }, [path, phase, progress, tx]);

  const visited = path.slice(0, progress + 1);
  const pathKeys = new Set(visited.map((c) => `${c.row}-${c.col}`));
  const fullPathKeys = new Set(path.map((c) => `${c.row}-${c.col}`));
  const here = path[progress] ?? null;

  return {
    ready: adaptive.ready && path.length > 0,
    size,
    phase,
    pathKeys,
    fullPathKeys,
    here,
    hintCell,
    wrongCell,
    goal: (path[path.length - 1] ?? { row: size - 1, col: size - 1 }) as MazeCell,
    steps: Math.max(0, path.length - 1),
    progress,
    nudge: nudge || tx("pathMazeHint"),
    feedback,
    tap,
    requestHint,
  };
}
