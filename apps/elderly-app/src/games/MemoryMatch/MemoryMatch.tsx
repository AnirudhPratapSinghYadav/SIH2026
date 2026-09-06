import { Chrome } from "../../components/Chrome";
import { GameCompanion } from "../../components/companion/GameCompanion";
import { ItemArt } from "../../components/ItemArt";
import { Instruction } from "../../components/game/Instruction";
import { ProgressDots } from "../../components/game/ProgressDots";
import { LargeButton } from "../../components/LargeButton";
import { LoadingPulse } from "../../components/LoadingPulse";
import { useI18n } from "../../context/LanguageContext";
import { motifArt, motifLabelKey } from "../../games/memory";
import { useMemoryMatch } from "../../hooks/useMemoryMatch";
import { useSpeakText } from "../../voice/CompanionVoice";

function gridClass(pairCount: number): string {
  if (pairCount <= 4) return "grid-cols-2";
  if (pairCount <= 6) return "grid-cols-3";
  return "grid-cols-4";
}

/** Gamosa Pairs — match festival and household objects; family photos join at the top levels. */
export function MemoryMatch() {
  const { tx } = useI18n();
  const {
    ready,
    cards,
    open,
    matched,
    wrongPair,
    photoMode,
    pairCount,
    difficulty,
    nudge,
    bloomKey,
    onTap,
    requestHint,
  } = useMemoryMatch();
  useSpeakText(nudge, ready);

  if (!ready) {
    return (
      <main>
        <Chrome backTo="/games" />
        <LoadingPulse message={tx("gettingReady")} />
      </main>
    );
  }

  const compact = pairCount > 6;

  return (
    <main className="game-scene-memory">
      <Chrome backTo="/games" />
      <Instruction>{nudge}</Instruction>
      <div className="mb-1 flex items-center justify-between gap-2">
        <p className="text-caption text-warm-muted">
          {tx("adaptiveLevel")} {difficulty}
        </p>
        {photoMode ? (
          <p className="rounded-full bg-amber-soft px-3 py-1 text-caption-sm text-warm-charcoal">
            {tx("memoryFamilyMode")}
          </p>
        ) : null}
      </div>
      <ProgressDots total={pairCount} filled={matched.length} />
      <div className={`grid ${gridClass(pairCount)} ${compact ? "gap-2" : "gap-3"}`}>
        {cards.map((card) => {
          const faceUp = open.includes(card.uid) || matched.includes(card.matchKey);
          const isMatched = matched.includes(card.matchKey);
          const bloom = bloomKey === card.matchKey && isMatched;
          const shake = wrongPair.includes(card.uid);
          const art = card.motif ? motifArt(card.motif) : null;
          return (
            <button
              key={card.uid}
              type="button"
              className={`tile-flip pressable ${compact ? "min-h-[76px]" : "min-h-[96px]"} ${
                bloom ? "pair-bloom glow-correct" : ""
              } ${shake ? "nudge-wrong" : ""}`}
              aria-label={
                faceUp
                  ? card.photoLabel ?? (card.motif ? tx(motifLabelKey(card.motif)) : tx("memoryMatch"))
                  : tx("memoryMatch")
              }
              aria-pressed={faceUp}
              onClick={() => onTap(card)}
            >
              <span className={`tile-flip-inner ${compact ? "tile-compact" : ""} ${faceUp ? "is-up" : ""}`}>
                <span className="tile-flip-face tile-back tile-back-gamosa" aria-hidden="true" />
                <span
                  className={`tile-flip-face tile-front flex items-center justify-center overflow-hidden ${
                    isMatched ? "tile-matched" : ""
                  }`}
                >
                  {card.photoUrl ? (
                    <img
                      src={card.photoUrl}
                      alt={card.photoLabel ?? ""}
                      className="h-full w-full object-cover"
                    />
                  ) : art ? (
                    <ItemArt art={art} className={compact ? "h-12 w-12" : "h-16 w-16"} />
                  ) : null}
                  {isMatched ? (
                    <span className="tile-check" aria-hidden="true">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 6L9 17l-5-5" />
                      </svg>
                    </span>
                  ) : null}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-5">
        <LargeButton tone="quiet" onClick={requestHint}>
          {tx("needHint")}
        </LargeButton>
      </div>
      <GameCompanion />
    </main>
  );
}
