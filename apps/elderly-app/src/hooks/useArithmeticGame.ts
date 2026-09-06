import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useI18n } from "../context/LanguageContext";
import { arithmeticRounds } from "../lib/adaptive";
import { buildBargainProblem, describeBargain } from "../games/Arithmetic/bargain";
import { useAdaptiveDifficulty } from "./useAdaptiveDifficulty";
import { useFeedback } from "./useFeedback";
import { useGameSession } from "./useGameSession";
import { useRegisterGameQuit } from "./useRegisterGameQuit";

/** Market Bargain — rupee word problems from the haat; difficulty grows through the amounts. */
export function useArithmeticGame() {
  const { tx } = useI18n();
  const navigate = useNavigate();
  const adaptive = useAdaptiveDifficulty("simple_arithmetic");
  const { markStarted, recordResult, elapsedSec } = useGameSession();
  const { feedback, correct, wrong } = useFeedback();
  const [index, setIndex] = useState(0);
  const [nudge, setNudge] = useState("");
  const [wrongChoice, setWrongChoice] = useState<number | null>(null);
  const [hintShown, setHintShown] = useState(false);
  const errors = useRef(0);
  const hintsUsed = useRef(0);
  const finished = useRef(false);
  const problems = useMemo(
    () =>
      Array.from({ length: arithmeticRounds(adaptive.difficulty) }, () =>
        buildBargainProblem(adaptive.difficulty),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [adaptive.difficulty, adaptive.ready],
  );
  const problem = problems[index];
  const current = problem
    ? {
        display: describeBargain(problem, tx),
        answer: problem.answer,
        choices: problem.choices,
        item: problem.item,
        kind: problem.kind,
      }
    : null;

  useRegisterGameQuit({
    gameType: "simple_arithmetic",
    gamePath: "/games/arithmetic",
    difficulty: adaptive.difficulty,
    recordResult,
    elapsedSec,
    snapshot: () => ({
      errors: errors.current,
      hintsUsed: hintsUsed.current,
      progressPct: problems.length ? (index / problems.length) * 100 : 0,
    }),
  });

  useEffect(() => {
    markStarted("/games/arithmetic");
  }, [markStarted]);

  useEffect(() => {
    if (!adaptive.ready) return;
    setIndex(0);
    setNudge("");
    setHintShown(false);
    errors.current = 0;
    hintsUsed.current = 0;
    finished.current = false;
  }, [adaptive.ready, problems]);

  const choose = useCallback(
    (value: number) => {
      if (!current || finished.current) {
        return;
      }
      if (value !== current.answer) {
        setNudge(tx("tryAgainGentle"));
        errors.current += 1;
        setWrongChoice(value);
        wrong();
        window.setTimeout(() => setWrongChoice(null), 450);
        return;
      }
      correct();
      if (index + 1 >= problems.length) {
        finished.current = true;
        window.setTimeout(() => {
          void recordResult({
            gameType: "simple_arithmetic",
            gamePath: "/games/arithmetic",
            difficulty: adaptive.difficulty,
            accuracy: Math.max(
              0,
              Math.min(100, Math.round((problems.length / (problems.length + errors.current)) * 100)),
            ),
            reactionTimeMs: Math.round((elapsedSec() * 1000) / problems.length),
            errors: errors.current,
            hintsUsed: hintsUsed.current,
            sessionDurationSec: elapsedSec(),
          }).then(() => navigate("/games/arithmetic/result", { replace: true }));
        }, 650);
        return;
      }
      window.setTimeout(() => {
        setNudge("");
        setHintShown(false);
        setIndex((v) => v + 1);
      }, 600);
    },
    [adaptive.difficulty, correct, current, elapsedSec, index, navigate, problems.length, recordResult, tx, wrong],
  );

  const requestHint = useCallback(() => {
    if (!current || hintShown) {
      return;
    }
    hintsUsed.current += 1;
    setHintShown(true);
    setNudge(`${tx("arithmeticHintAnswer")} ₹${current.answer}`);
  }, [current, hintShown, tx]);

  return {
    ready: adaptive.ready && Boolean(current),
    current,
    index,
    total: problems.length,
    nudge: nudge || tx("arithmeticHint"),
    feedback,
    wrongChoice,
    hintShown,
    choose,
    requestHint,
  };
}
