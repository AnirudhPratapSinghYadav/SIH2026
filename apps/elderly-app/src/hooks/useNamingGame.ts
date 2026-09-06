import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useI18n } from "../context/LanguageContext";
import { shuffle } from "../games/memory";
import {
  buildNamingChoices,
  namingItemsForTheme,
  namingThemeForDate,
  type NameKey,
} from "../games/PictureNaming/items";
import { useAdaptiveDifficulty } from "./useAdaptiveDifficulty";
import { useFeedback } from "./useFeedback";
import { useGameSession } from "./useGameSession";
import { useRegisterGameQuit } from "./useRegisterGameQuit";

export function useNamingGame() {
  const { tx } = useI18n();
  const navigate = useNavigate();
  const adaptive = useAdaptiveDifficulty("picture_naming");
  const { markStarted, recordResult, elapsedSec } = useGameSession();
  const { feedback, correct, wrong } = useFeedback();
  const [index, setIndex] = useState(0);
  const [nudge, setNudge] = useState("");
  const [reveal, setReveal] = useState(false);
  const [wrongChoice, setWrongChoice] = useState<NameKey | null>(null);
  const errors = useRef(0);
  const finished = useRef(false);

  // Today's theme (kitchen / market / festival) rotates by weekday; wrong answers
  // come from the same theme so the round stays coherent.
  const theme = useMemo(() => namingThemeForDate(new Date()), []);
  // Shuffled item order and pre-built choice sets so a re-render never reshuffles mid-round.
  const rounds = useMemo(
    () => {
      const items = namingItemsForTheme(theme);
      const pool = items.map((item) => item.yes);
      return shuffle([...items])
        .slice(0, adaptive.namingCount)
        .map((item) => ({
          ...item,
          choices: buildNamingChoices(item, adaptive.namingChoices, Math.random, pool),
        }));
    },
    [adaptive.namingCount, adaptive.namingChoices, adaptive.ready, theme],
  );
  const current = rounds[index];

  useRegisterGameQuit({
    gameType: "picture_naming",
    gamePath: "/games/picture-naming",
    difficulty: adaptive.difficulty,
    recordResult,
    elapsedSec,
    snapshot: () => ({
      errors: errors.current,
      progressPct: rounds.length ? (index / rounds.length) * 100 : 0,
    }),
  });

  useEffect(() => {
    markStarted("/games/picture-naming");
  }, [markStarted]);

  useEffect(() => {
    if (!adaptive.ready) {
      return;
    }
    setIndex(0);
    setNudge("");
    errors.current = 0;
    finished.current = false;
    setReveal(false);
  }, [adaptive.ready, rounds]);

  useEffect(() => {
    if (!current) {
      return undefined;
    }
    setReveal(false);
    const timer = window.setTimeout(() => setReveal(true), 220);
    return () => window.clearTimeout(timer);
  }, [current, index]);

  const choose = useCallback(
    (key: NameKey) => {
      if (!current || finished.current) {
        return;
      }
      if (key !== current.yes) {
        setNudge(tx("tryAgainGentle"));
        errors.current += 1;
        setWrongChoice(key);
        wrong();
        window.setTimeout(() => setWrongChoice(null), 450);
        return;
      }
      correct();
      if (index + 1 >= rounds.length) {
        finished.current = true;
        const total = rounds.length;
        const accuracy = Math.max(
          0,
          Math.min(100, Math.round((total / (total + errors.current)) * 100)),
        );
        window.setTimeout(() => {
          void recordResult({
            gameType: "picture_naming",
            gamePath: "/games/picture-naming",
            difficulty: adaptive.difficulty,
            accuracy,
            reactionTimeMs: Math.round((elapsedSec() * 1000) / total),
            errors: errors.current,
            sessionDurationSec: elapsedSec(),
          }).then(() => {
            navigate("/games/picture-naming/result", { replace: true });
          });
        }, 650);
        return;
      }
      window.setTimeout(() => {
        setNudge("");
        setIndex((value) => value + 1);
      }, 600);
    },
    [adaptive.difficulty, correct, current, elapsedSec, index, navigate, recordResult, rounds.length, tx, wrong],
  );

  return {
    ready: adaptive.ready && Boolean(current),
    theme,
    current,
    index,
    total: rounds.length,
    nudge: nudge || tx("namingHint"),
    reveal,
    choices: current?.choices ?? [],
    feedback,
    wrongChoice,
    choose,
  };
}
