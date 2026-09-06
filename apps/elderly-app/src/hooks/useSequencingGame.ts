import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useI18n } from "../context/LanguageContext";
import {
  SEQUENCES,
  sequenceForDay,
  shuffleOutOfOrder,
  stepsForLevel,
  type SeqStep,
  type SeqStepId,
} from "../games/Sequencing/steps";
import { useAdaptiveDifficulty } from "./useAdaptiveDifficulty";
import { useFeedback } from "./useFeedback";
import { useGameSession } from "./useGameSession";
import { useRegisterGameQuit } from "./useRegisterGameQuit";

/** Sequencing — put a real daily activity (make the tea, get ready for Bihu, the morning) in order. */
export function useSequencingGame() {
  const { tx } = useI18n();
  const navigate = useNavigate();
  const adaptive = useAdaptiveDifficulty("sequencing");
  const { markStarted, recordResult, elapsedSec } = useGameSession();
  const { feedback, correct, wrong } = useFeedback();
  const [progress, setProgress] = useState(0);
  const [nudge, setNudge] = useState("");
  const [wrongStep, setWrongStep] = useState<SeqStepId | null>(null);
  const errors = useRef(0);
  const finished = useRef(false);

  const sequence = useMemo(
    () => SEQUENCES[sequenceForDay(new Date(), adaptive.difficulty)],
    [adaptive.difficulty],
  );
  const steps = useMemo(
    () => stepsForLevel(sequence, adaptive.stepCount),
    [adaptive.stepCount, sequence],
  );
  const [order, setOrder] = useState<SeqStep[]>([]);

  useRegisterGameQuit({
    gameType: "sequencing",
    gamePath: "/games/sequencing",
    difficulty: adaptive.difficulty,
    recordResult,
    elapsedSec,
    snapshot: () => ({
      errors: errors.current,
      progressPct: steps.length ? (progress / steps.length) * 100 : 0,
    }),
  });

  useEffect(() => {
    markStarted("/games/sequencing");
  }, [markStarted]);

  useEffect(() => {
    if (!adaptive.ready) {
      return;
    }
    // Never present the steps already in order — that would make the round trivial.
    setOrder(shuffleOutOfOrder(steps));
    setProgress(0);
    setNudge("");
    errors.current = 0;
    finished.current = false;
  }, [adaptive.ready, steps]);

  const tap = useCallback(
    (step: SeqStepId) => {
      if (finished.current) {
        return;
      }
      if (step !== steps[progress]?.id) {
        setNudge(tx("tryAgainGentle"));
        errors.current += 1;
        setWrongStep(step);
        wrong();
        window.setTimeout(() => setWrongStep(null), 450);
        return;
      }
      const next = progress + 1;
      setProgress(next);
      setNudge("");
      correct();
      if (next === steps.length) {
        finished.current = true;
        setNudge(tx("sequenceComplete"));
        const accuracy = Math.max(
          0,
          Math.min(100, Math.round((steps.length / (steps.length + errors.current)) * 100)),
        );
        window.setTimeout(() => {
          void recordResult({
            gameType: "sequencing",
            gamePath: "/games/sequencing",
            difficulty: adaptive.difficulty,
            accuracy,
            reactionTimeMs: Math.round((elapsedSec() * 1000) / steps.length),
            errors: errors.current,
            sessionDurationSec: elapsedSec(),
          }).then(() => {
            navigate("/games/sequencing/result", { replace: true });
          });
        }, 700);
      }
    },
    [adaptive.difficulty, correct, elapsedSec, navigate, progress, recordResult, steps, tx, wrong],
  );

  return {
    ready: adaptive.ready && order.length > 0,
    sequence,
    order,
    steps,
    progress,
    stepCount: steps.length,
    nudge: nudge || tx("sequenceHint"),
    feedback,
    wrongStep,
    tap,
  };
}
