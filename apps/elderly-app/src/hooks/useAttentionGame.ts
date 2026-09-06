import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { distractorKind, pickDistractorSlots, pickGardenSlot, type BushItem } from "../games/attention/logic";
import { attentionDistractorCount } from "../lib/adaptive";
import { useI18n } from "../context/LanguageContext";
import { useAdaptiveDifficulty } from "./useAdaptiveDifficulty";
import { useFeedback } from "./useFeedback";
import { useGameSession } from "./useGameSession";
import { useRegisterGameQuit } from "./useRegisterGameQuit";

type Phase = "wait" | "tap" | "retry" | "early" | "distractor";

/**
 * Tea Leaf Picking — a reaction task set in the garden: wait for the fresh
 * two-leaves-and-a-bud to show in one bush slot, then pick it. From level 3 a
 * twig or yellowed leaf shows alongside and must be left alone (a false pick
 * counts as an error). Reaction-time telemetry is unchanged.
 */
export function useAttentionGame() {
  const { tx } = useI18n();
  const navigate = useNavigate();
  const adaptive = useAdaptiveDifficulty("attention_reaction");
  const { markStarted, recordResult, elapsedSec } = useGameSession();
  const { feedback, correct, wrong } = useFeedback();
  const [slot, setSlot] = useState<number | null>(null);
  const [bush, setBush] = useState<Record<number, BushItem>>({});
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<Phase>("wait");
  const [restartKey, setRestartKey] = useState(0);
  const [wrongSlot, setWrongSlot] = useState<number | null>(null);
  const errors = useRef(0);
  const falseStarts = useRef(0);
  const falsePicks = useRef(0);
  const reactions = useRef<number[]>([]);
  const shownAt = useRef(0);
  const finished = useRef(false);
  const flowerDelayMs = adaptive.flowerDelayMs;
  const distractors = attentionDistractorCount(adaptive.difficulty);

  useRegisterGameQuit({
    gameType: "attention_reaction",
    gamePath: "/games/attention-reaction",
    difficulty: adaptive.difficulty,
    recordResult,
    elapsedSec,
    snapshot: () => ({
      errors: errors.current,
      progressPct: adaptive.rounds ? (round / adaptive.rounds) * 100 : 0,
      reactionTimeMs: reactions.current.length
        ? Math.round(reactions.current.reduce((a, b) => a + b, 0) / reactions.current.length)
        : 0,
    }),
  });

  useEffect(() => {
    markStarted("/games/attention-reaction");
  }, [markStarted]);

  useEffect(() => {
    if (!adaptive.ready || finished.current) {
      return undefined;
    }
    if (round >= adaptive.rounds) {
      finished.current = true;
      const avgReaction =
        reactions.current.length > 0
          ? Math.round(
              reactions.current.reduce((sum, value) => sum + value, 0) / reactions.current.length,
            )
          : 1200;
      const hits = adaptive.rounds;
      const accuracy = Math.max(
        0,
        Math.min(100, Math.round((hits / (hits + errors.current)) * 100)),
      );
      void recordResult({
        gameType: "attention_reaction",
        gamePath: "/games/attention-reaction",
        difficulty: adaptive.difficulty,
        accuracy,
        reactionTimeMs: avgReaction,
        errors: errors.current,
        sessionDurationSec: elapsedSec(),
      }).then(() => {
        navigate("/games/attention-reaction/result", { replace: true });
      });
      return undefined;
    }

    let cancelled = false;
    setSlot(null);
    setBush({});
    setPhase("wait");
    const appear = window.setTimeout(() => {
      if (cancelled) {
        return;
      }
      const target = pickGardenSlot(adaptive.slots);
      const next: Record<number, BushItem> = { [target]: "freshLeaf" };
      pickDistractorSlots(adaptive.slots, target, distractors).forEach((index, position) => {
        next[index] = distractorKind(position);
      });
      setBush(next);
      setSlot(target);
      setPhase("tap");
      shownAt.current = Date.now();
    }, flowerDelayMs());

    return () => {
      cancelled = true;
      window.clearTimeout(appear);
    };
    // flowerDelayMs intentionally omitted — delay is sampled once per round / restart
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    adaptive.difficulty,
    adaptive.ready,
    adaptive.rounds,
    adaptive.slots,
    distractors,
    elapsedSec,
    navigate,
    recordResult,
    restartKey,
    round,
  ]);

  const tap = useCallback(
    (index: number) => {
      if (finished.current) {
        return;
      }
      if (phase === "wait") {
        // False start: tapping before the leaf shows is an error and restarts the wait.
        falseStarts.current += 1;
        errors.current += 1;
        setWrongSlot(index);
        wrong();
        setPhase("early");
        window.setTimeout(() => {
          setWrongSlot(null);
          setRestartKey((value) => value + 1);
        }, 700);
        return;
      }
      if (phase !== "tap" || slot === null) {
        return;
      }
      if (index !== slot) {
        const item = bush[index];
        const pickedDistractor = item === "twig" || item === "yellowLeaf";
        if (pickedDistractor) {
          falsePicks.current += 1;
        }
        setPhase(pickedDistractor ? "distractor" : "retry");
        errors.current += 1;
        setWrongSlot(index);
        wrong();
        window.setTimeout(() => {
          setWrongSlot(null);
          setPhase("tap");
        }, 600);
        return;
      }
      reactions.current.push(Date.now() - shownAt.current);
      correct();
      setRound((current) => current + 1);
    },
    [bush, correct, phase, slot, wrong],
  );

  const hint =
    phase === "wait"
      ? tx("waitTarget")
      : phase === "early"
        ? tx("attentionEarly")
        : phase === "distractor"
          ? tx("attentionDistractor")
          : phase === "retry"
            ? tx("tryAgainGentle")
            : tx("tapTarget");

  return {
    ready: adaptive.ready,
    slot,
    bush,
    round,
    rounds: adaptive.rounds,
    phase,
    hint,
    feedback,
    wrongSlot,
    tap,
    slots: adaptive.slots,
    hasDistractors: distractors > 0,
  };
}
