import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";

import { Chrome } from "../components/Chrome";
import { CulturalIcon } from "../components/CulturalIcon";
import { AccuracyRing, ringBand } from "../components/game/AccuracyRing";
import { GameSprite } from "../components/GameSprite";
import { LargeButton } from "../components/LargeButton";
import { useI18n } from "../context/LanguageContext";
import { gameByType, type GameMeta } from "../data/gameCatalog";
import { loadDifficultyFor } from "../hooks/useAdaptiveDifficulty";
import { readLastResult, type LastResult } from "../hooks/useGameSession";
import { vibrate } from "../hooks/useFeedback";
import { adaptiveTrend, type AdaptiveTrend } from "../lib/adaptive";
import { lastGamePath } from "../store/sessionPrefs";
import { useSpeakOnMount } from "../voice/CompanionVoice";

function formatDuration(sec: number, tx: (k: "minutesShort" | "secondsShort") => string): string {
  const s = Math.max(0, Math.round(sec));
  const minutes = Math.floor(s / 60);
  const seconds = s % 60;
  if (minutes === 0) {
    return `${seconds} ${tx("secondsShort")}`;
  }
  return `${minutes} ${tx("minutesShort")} ${seconds} ${tx("secondsShort")}`;
}

function HeroArt({ game }: { game: GameMeta | null }) {
  if (!game) {
    return (
      <div className="flex h-28 w-28 items-center justify-center rounded-full bg-olive-surface">
        <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="#2F6B41" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 6L9 17l-5-5" />
        </svg>
      </div>
    );
  }
  if (game.art.kind === "image") {
    return (
      <img
        src={game.art.src}
        alt=""
        className="h-28 w-40 rounded-card object-cover shadow-card"
        loading="eager"
      />
    );
  }
  if (game.art.kind === "svg") {
    return (
      <div className="flex h-28 w-28 items-center justify-center rounded-full bg-surface-2 shadow-card">
        <CulturalIcon id={game.art.id} className="h-20 w-20" />
      </div>
    );
  }
  return (
    <div className="flex h-28 w-28 items-center justify-center rounded-full bg-surface-2 shadow-card">
      <GameSprite src={game.art.src} index={game.art.index} count={game.art.count} className="h-20 w-20" />
    </div>
  );
}

function StatChip({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex min-h-tap min-w-0 flex-col items-center justify-center overflow-hidden rounded-control bg-surface-2 px-2 py-3 shadow-card">
      <span className="text-olive-primary" aria-hidden="true">
        {icon}
      </span>
      <span className="mt-1 text-button-label tabular-nums text-warm-charcoal">{value}</span>
      <span className="text-caption-sm text-warm-muted">{label}</span>
    </div>
  );
}

const ClockIcon = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);
const RetryIcon = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 12a9 9 0 1 0 3-6.7" />
    <path d="M3 4v5h5" />
  </svg>
);
const HintIcon = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 18h6M10 21h4" />
    <path d="M12 3a6 6 0 0 0-4 10.5c.6.6 1 1.4 1 2.5h6c0-1.1.4-1.9 1-2.5A6 6 0 0 0 12 3z" />
  </svg>
);

export function GameResult() {
  const { tx } = useI18n();
  const reduce = useReducedMotion();
  const [result] = useState<LastResult | null>(() => readLastResult());
  const [trend, setTrend] = useState<AdaptiveTrend | null>(null);
  const game = gameByType(result?.gameType);
  const again = result?.gamePath ?? lastGamePath();

  useSpeakOnMount("youDidWell", 500);

  useEffect(() => {
    if (!result) {
      return;
    }
    let cancelled = false;
    void loadDifficultyFor(result.gameType).then((upcoming) => {
      if (!cancelled) {
        setTrend(adaptiveTrend(result.difficulty, upcoming));
      }
    });
    if (result.accuracy >= 80) {
      vibrate([30, 60, 30]);
    }
    return () => {
      cancelled = true;
    };
  }, [result]);

  const accuracy = result?.accuracy ?? 0;
  const band = ringBand(accuracy);
  const saveNote = result?.save === "saved" ? tx("resultSaved") : tx("resultHint");
  const trendNote =
    trend === "harder"
      ? tx("resultNextHarder")
      : trend === "easier"
        ? tx("resultNextEasier")
        : trend === "keep"
          ? tx("resultKeepLevel")
          : "";

  const rise = reduce
    ? {}
    : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 } };

  return (
    <main>
      <Chrome backTo="/games" />

      <motion.section
        className="flex flex-col items-center"
        initial={reduce ? false : { opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <HeroArt game={game} />
        <h1 className="mt-4 text-center font-display text-h1">{tx("youDidWell")}</h1>
        {game ? <p className="mt-1 text-center text-body text-warm-muted">{tx(game.nameKey)}</p> : null}
      </motion.section>

      {result ? (
        <>
          <motion.div className="mt-6" {...rise} transition={{ delay: 0.1, duration: 0.3 }}>
            <AccuracyRing value={accuracy} label={tx("resultAccuracy")} />
            {band === "gamosa" ? (
              <p className="mt-3 flex items-center justify-center gap-2 text-body text-warm-charcoal">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-gamosa-red text-white" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                </span>
                {tx("wellDoneShort")}
              </p>
            ) : null}
          </motion.div>

          <motion.div className="mt-6 grid grid-cols-3 gap-2" {...rise} transition={{ delay: 0.2, duration: 0.3 }}>
            <StatChip icon={ClockIcon} label={tx("resultTime")} value={formatDuration(result.sessionDurationSec, tx)} />
            <StatChip icon={RetryIcon} label={tx("resultErrors")} value={String(result.errors)} />
            <StatChip icon={HintIcon} label={tx("resultHints")} value={String(result.hintsUsed)} />
          </motion.div>

          <motion.div className="mt-5 rounded-card bg-olive-surface px-4 py-3" {...rise} transition={{ delay: 0.3, duration: 0.3 }}>
            <p className="text-body text-warm-charcoal">
              {tx("adaptiveLevel")} {result.difficulty}
              {trendNote ? ` · ${trendNote}` : ""}
            </p>
            <p className="mt-1 text-caption text-warm-muted">{saveNote}</p>
          </motion.div>
        </>
      ) : (
        <p className="mt-6 text-center text-body text-warm-muted">{saveNote}</p>
      )}

      <div className="mt-6 space-y-3">
        <Link to={again} className="block">
          <LargeButton>{tx("playAgain")}</LargeButton>
        </Link>
        <Link to="/" className="block">
          <LargeButton tone="quiet">{tx("home")}</LargeButton>
        </Link>
      </div>
    </main>
  );
}
