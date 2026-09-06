import { Chrome } from "../../components/Chrome";
import { GameCompanion } from "../../components/companion/GameCompanion";
import { ItemArt } from "../../components/ItemArt";
import { Instruction } from "../../components/game/Instruction";
import { ProgressDots } from "../../components/game/ProgressDots";
import { LargeButton } from "../../components/LargeButton";
import { LoadingPulse } from "../../components/LoadingPulse";
import { useI18n } from "../../context/LanguageContext";
import { itemArt } from "../../data/culturalItems";
import { useArithmeticGame } from "../../hooks/useArithmeticGame";
import { useSpeakText } from "../../voice/CompanionVoice";

/** Market Bargain — "You have ₹20. A gamosa costs ₹12. How much change?" */
export function ArithmeticGame() {
  const { tx } = useI18n();
  const { ready, current, index, total, nudge, feedback, wrongChoice, hintShown, choose, requestHint } =
    useArithmeticGame();
  // The spoken line is the question itself on a new round, the nudge otherwise.
  useSpeakText(nudge === tx("arithmeticHint") && current ? current.display : nudge, ready);

  if (!ready || !current) {
    return (
      <main>
        <Chrome backTo="/games" />
        <LoadingPulse message={tx("gettingReady")} />
      </main>
    );
  }

  return (
    <main className="game-scene-arithmetic">
      <Chrome backTo="/games" />
      <Instruction>{nudge}</Instruction>
      <ProgressDots total={total} filled={index} />
      <div
        className={`mb-6 flex items-center gap-4 rounded-card bg-surface-2 px-4 py-5 shadow-card ${
          feedback === "correct" ? "glow-correct" : ""
        }`}
      >
        <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-control bg-olive-surface">
          <ItemArt art={itemArt(current.item)} className="h-16 w-16" />
        </span>
        <p key={index} className="bloom min-w-0 flex-1 text-body-lg leading-snug text-warm-charcoal">
          {current.display}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {current.choices.map((choice) => (
          <LargeButton
            key={choice}
            tone="quiet"
            className={`min-h-target text-[1.25em] tabular-nums ${
              wrongChoice === choice ? "nudge-wrong" : ""
            } ${hintShown && choice === current.answer ? "ring-4 ring-amber-gentle/70" : ""}`}
            onClick={() => choose(choice)}
            aria-label={`${tx("rupees")} ${choice}`}
          >
            ₹{choice}
          </LargeButton>
        ))}
      </div>
      <div className="mt-5">
        <LargeButton tone="quiet" onClick={requestHint} disabled={hintShown}>
          {tx("needHint")}
        </LargeButton>
      </div>
      <GameCompanion />
    </main>
  );
}
