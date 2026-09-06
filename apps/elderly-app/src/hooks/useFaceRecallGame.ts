import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { loadFamilyMemories, resolveMediaUrl, type ApiMemoryItem } from "../api/memories";
import { GAME_ASSETS } from "../data/gameAssets";
import { useI18n } from "../context/LanguageContext";
import type { MessageKey } from "../i18n";
import { faceFollowUp, facePrompt, type FaceMemoryMeta } from "../games/FaceRecall/narrative";
import { shuffle } from "../games/memory";
import { faceRecallRoundCount } from "../lib/adaptive";
import { useAdaptiveDifficulty } from "./useAdaptiveDifficulty";
import { useFeedback } from "./useFeedback";
import { useGameSession } from "./useGameSession";
import { useRegisterGameQuit } from "./useRegisterGameQuit";

type FaceRound = {
  id: string;
  url: string;
  name: string;
  choices: string[];
  /** Place / year from the caregiver's caption — drives the warm narrative prompt. */
  meta?: FaceMemoryMeta;
};

function pickName(item: ApiMemoryItem, lang: "en" | "as", fallback: string): string {
  return item.people_tagged?.[0] ?? item.title[lang] ?? item.title.en ?? fallback;
}

function buildRounds(
  items: ApiMemoryItem[],
  count: number,
  lang: "en" | "as",
  distractors: [string, string, string],
  fallback: string,
): FaceRound[] {
  // Prefer photos with real tagged people; fall back to titled photos.
  const tagged = items.filter((item) => item.people_tagged && item.people_tagged.length > 0);
  const pool = tagged.length >= 2 ? tagged : items;
  if (pool.length < 2) {
    return [];
  }
  const rounds: FaceRound[] = [];
  const source = shuffle(pool);
  for (let i = 0; i < count; i += 1) {
    const item = source[i % source.length];
    if (!item) continue;
    const name = pickName(item, lang, fallback);
    const others = Array.from(
      new Set(
        source
          .filter((row) => row.id !== item.id)
          .map((row) => pickName(row, lang, fallback))
          .filter((label) => label !== name),
      ),
    );
    const extra = distractors.filter((label) => label !== name && !others.includes(label));
    const choices = shuffle([name, ...[...others, ...extra].slice(0, 2)]);
    const hasStory = Boolean(item.people_tagged?.length) && (item.location || item.year);
    rounds.push({
      id: `${item.id}-${i}`,
      url: resolveMediaUrl(item.media_url),
      name,
      choices,
      meta: hasStory ? { name, location: item.location, year: item.year } : undefined,
    });
  }
  return rounds;
}

function buildDemoRounds(count: number, tx: (key: MessageKey) => string): FaceRound[] {
  const alts: [string, string, string] = [tx("faceDemoAlt1"), tx("faceDemoAlt2"), tx("faceDemoAlt3")];
  const demoUrls = [GAME_ASSETS.demoFace1, GAME_ASSETS.demoFace2, GAME_ASSETS.demoFace3];
  const order = shuffle([0, 1, 2]);
  return Array.from({ length: count }, (_, index) => {
    const face = order[index % 3] ?? 0;
    return {
      id: `demo-${index}`,
      url: demoUrls[face] ?? demoUrls[0],
      name: alts[face] ?? alts[0],
      choices: shuffle([alts[0], alts[1], alts[2]]),
    };
  });
}

export function useFaceRecallGame() {
  const { tx, language } = useI18n();
  const navigate = useNavigate();
  const adaptive = useAdaptiveDifficulty("face_recall");
  const { markStarted, recordResult, elapsedSec } = useGameSession();
  const { feedback, correct, wrong } = useFeedback();
  const [rounds, setRounds] = useState<FaceRound[]>([]);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [nudge, setNudge] = useState("");
  const [demoMode, setDemoMode] = useState(false);
  const [wrongChoice, setWrongChoice] = useState<string | null>(null);
  const errors = useRef(0);
  const finished = useRef(false);
  const timers = useRef<number[]>([]);
  const current = rounds[index];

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
    gameType: "face_recall",
    gamePath: "/games/face-recall",
    difficulty: adaptive.difficulty,
    recordResult,
    elapsedSec,
    snapshot: () => ({
      errors: errors.current,
      progressPct: rounds.length ? (index / rounds.length) * 100 : 0,
    }),
  });

  useEffect(() => {
    markStarted("/games/face-recall");
  }, [markStarted]);

  useEffect(() => {
    if (!adaptive.ready) {
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    const distractors: [string, string, string] = [
      tx("faceDemoAlt1"),
      tx("faceDemoAlt2"),
      tx("faceDemoAlt3"),
    ];
    const count = faceRecallRoundCount(adaptive.difficulty);
    void loadFamilyMemories()
      .catch(() => [] as ApiMemoryItem[])
      .then((family) => {
        if (cancelled) {
          return;
        }
        const built = buildRounds(family, count, language, distractors, tx("familyFallback"));
        if (built.length > 0) {
          setRounds(built);
          setDemoMode(false);
        } else {
          setRounds(buildDemoRounds(count, tx));
          setDemoMode(true);
        }
        setIndex(0);
        setNudge("");
        errors.current = 0;
        finished.current = false;
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [adaptive.difficulty, adaptive.ready, language, tx]);

  const choose = useCallback(
    (name: string) => {
      if (!current || finished.current) {
        return;
      }
      if (name !== current.name) {
        setNudge(tx("tryAgainGentle"));
        errors.current += 1;
        setWrongChoice(name);
        wrong();
        later(() => setWrongChoice(null), 450);
        return;
      }
      correct();
      // One warm line — spoken once by the screen's useSpeakText when the nudge changes.
      if (current.meta) {
        setNudge(faceFollowUp(current.meta, tx));
      }
      if (index + 1 >= rounds.length) {
        finished.current = true;
        later(() => {
          void recordResult({
            gameType: "face_recall",
            gamePath: "/games/face-recall",
            difficulty: adaptive.difficulty,
            accuracy: Math.max(
              0,
              Math.min(100, Math.round((rounds.length / (rounds.length + errors.current)) * 100)),
            ),
            reactionTimeMs: Math.round((elapsedSec() * 1000) / Math.max(1, rounds.length)),
            errors: errors.current,
            sessionDurationSec: elapsedSec(),
          }).then(() => navigate("/games/face-recall/result", { replace: true }));
        }, current.meta ? 1400 : 650);
        return;
      }
      later(() => {
        setNudge("");
        setIndex((value) => value + 1);
      }, current.meta ? 1800 : 600);
    },
    [adaptive.difficulty, correct, current, elapsedSec, index, later, navigate, recordResult, rounds.length, tx, wrong],
  );

  // Story prompt ("A photo from Jorhat, 1985. Who is this?") when the caption has it.
  const question = current?.meta ? facePrompt(current.meta, tx) : tx("whoIsThis");

  return {
    ready: adaptive.ready && !loading && rounds.length > 0,
    empty: false,
    demoMode,
    current,
    index,
    total: rounds.length,
    question,
    nudge: nudge || tx("faceRecallHint"),
    feedback,
    wrongChoice,
    choose,
  };
}
