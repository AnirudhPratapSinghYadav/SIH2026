import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { loadFamilyMemories, resolveMediaUrl, type ApiMemoryItem } from "../api/memories";
import { useI18n } from "../context/LanguageContext";
import { MOTIF_MEMORY_PROMPTS } from "../data/motifPrompts";
import { readCachedFamilyMemories } from "../db/memoryCache";
import { dealMemoryCardsMixed, evaluateFlip, MOTIFS, type MemoryCard } from "../games/memory";
import { memoryFamilyPhotoMode } from "../lib/adaptive";
import { readUserId } from "../lib/authStorage";
import { useAdaptiveDifficulty } from "./useAdaptiveDifficulty";
import { useFeedback } from "./useFeedback";
import { useGameSession } from "./useGameSession";
import { useRegisterGameQuit } from "./useRegisterGameQuit";

export function useMemoryMatch() {
  const { tx, language } = useI18n();
  const navigate = useNavigate();
  const adaptive = useAdaptiveDifficulty("memory_match");
  const { markStarted, recordResult, elapsedSec } = useGameSession();
  const { feedback, correct, wrong } = useFeedback();
  const [cards, setCards] = useState<MemoryCard[]>([]);
  const [open, setOpen] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [locked, setLocked] = useState(false);
  const [nudge, setNudge] = useState("");
  const [bloomKey, setBloomKey] = useState<string | null>(null);
  const [wrongPair, setWrongPair] = useState<string[]>([]);
  const [photoMode, setPhotoMode] = useState(false);
  const errors = useRef(0);
  const flips = useRef(0);
  const hintsUsed = useRef(0);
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
    gameType: "memory_match",
    gamePath: "/games/memory-match",
    difficulty: adaptive.difficulty,
    recordResult,
    elapsedSec,
    snapshot: () => ({
      errors: errors.current,
      hintsUsed: hintsUsed.current,
      progressPct: adaptive.pairCount ? (matched.length / adaptive.pairCount) * 100 : 0,
    }),
  });

  useEffect(() => {
    markStarted("/games/memory-match");
  }, [markStarted]);

  useEffect(() => {
    if (!adaptive.ready) {
      return;
    }
    let cancelled = false;
    void (async () => {
      // Family photo mode: only at the top levels, and only when the elder's
      // own photos are already cached on this device (offline-safe). Falls back
      // to the object motifs when there are none.
      let family: ApiMemoryItem[] = [];
      if (memoryFamilyPhotoMode(adaptive.difficulty)) {
        const userId = readUserId();
        try {
          family = userId ? await readCachedFamilyMemories(userId) : [];
          if (family.length === 0 && navigator.onLine) {
            family = await loadFamilyMemories();
          }
        } catch {
          family = [];
        }
      }
      if (cancelled) {
        return;
      }
      const photos = family.slice(0, 4).map((item) => ({
        id: item.id,
        url: resolveMediaUrl(item.media_url),
        label: item.title[language] ?? item.title.en ?? item.title.as ?? tx("familyFallback"),
      }));
      try {
        setPhotoMode(photos.length > 0);
        setCards(dealMemoryCardsMixed(adaptive.pairCount, MOTIFS, photos));
      } catch {
        setPhotoMode(false);
        setCards(dealMemoryCardsMixed(adaptive.pairCount, MOTIFS, []));
      }
      setOpen([]);
      setMatched([]);
      setNudge("");
      errors.current = 0;
      flips.current = 0;
      hintsUsed.current = 0;
      finished.current = false;
    })();
    return () => {
      cancelled = true;
    };
  }, [adaptive.difficulty, adaptive.pairCount, adaptive.ready, language, tx]);

  useEffect(() => {
    if (!adaptive.ready || matched.length === 0 || matched.length < adaptive.pairCount) {
      return undefined;
    }
    if (finished.current) {
      return undefined;
    }
    finished.current = true;
    setNudge(tx("allPairs"));
    const totalPairs = adaptive.pairCount;
    const accuracy = Math.max(
      0,
      Math.min(100, Math.round((totalPairs / Math.max(totalPairs, flips.current)) * 100)),
    );
    const timer = window.setTimeout(() => {
      void recordResult({
        gameType: "memory_match",
        gamePath: "/games/memory-match",
        difficulty: adaptive.difficulty,
        accuracy,
        reactionTimeMs: Math.round((elapsedSec() * 1000) / Math.max(1, flips.current)),
        errors: errors.current,
        hintsUsed: hintsUsed.current,
        sessionDurationSec: elapsedSec(),
      }).then(() => {
        navigate("/games/memory-match/result", { replace: true });
      });
    }, 900);
    return () => window.clearTimeout(timer);
  }, [
    adaptive.difficulty,
    adaptive.pairCount,
    adaptive.ready,
    elapsedSec,
    matched.length,
    navigate,
    recordResult,
    tx,
  ]);

  const onTap = useCallback(
    (card: MemoryCard) => {
      if (locked || open.includes(card.uid) || matched.includes(card.matchKey) || !cards.length) {
        return;
      }
      const next = [...open, card.uid];
      setOpen(next);
      setNudge("");
      const result = evaluateFlip(cards, next);
      if (result.kind === "wait") {
        return;
      }
      flips.current += 1;
      if (result.kind === "match") {
        setMatched((current) => [...current, result.matchKey]);
        setOpen([]);
        setBloomKey(result.matchKey);
        correct();
        if (card.photoLabel) {
          setNudge(`${tx("pairFound")} ${card.photoLabel}`);
        } else if (card.motif) {
          const promptKey = MOTIF_MEMORY_PROMPTS[card.motif];
          setNudge(`${tx("pairFound")} ${tx(promptKey)}`);
        } else {
          setNudge(tx("pairFound"));
        }
        later(() => setBloomKey(null), 520);
        return;
      }
      errors.current += 1;
      setLocked(true);
      setWrongPair(next);
      wrong();
      setNudge(tx("tryAgainGentle"));
      later(() => {
        setOpen([]);
        setWrongPair([]);
        setLocked(false);
      }, adaptive.mismatchMs);
    },
    [adaptive.mismatchMs, cards, correct, later, locked, matched, open, tx, wrong],
  );

  const requestHint = useCallback(() => {
    if (!cards.length || matched.length >= adaptive.pairCount || locked) {
      return;
    }
    hintsUsed.current += 1;
    // Reveal a pair briefly, not just one tile — a single tile is not a usable hint.
    const candidate = cards.find(
      (card) => !matched.includes(card.matchKey) && !open.includes(card.uid),
    );
    if (!candidate) {
      return;
    }
    const partner = cards.find((card) => card.matchKey === candidate.matchKey && card.uid !== candidate.uid);
    setNudge(tx("needHint"));
    setLocked(true);
    setOpen(partner ? [candidate.uid, partner.uid] : [candidate.uid]);
    later(() => {
      setOpen([]);
      setLocked(false);
    }, 1300);
  }, [adaptive.pairCount, cards, later, locked, matched, open, tx]);

  return {
    ready: adaptive.ready && cards.length > 0,
    cards,
    open,
    matched,
    wrongPair,
    photoMode,
    pairCount: adaptive.pairCount,
    difficulty: adaptive.difficulty,
    nudge: nudge || tx("memoryHint"),
    bloomKey,
    feedback,
    onTap,
    requestHint,
  };
}
