import { Chrome } from "../../components/Chrome";
import { GameCompanion } from "../../components/companion/GameCompanion";
import { ItemArt } from "../../components/ItemArt";
import { Instruction } from "../../components/game/Instruction";
import { ProgressDots } from "../../components/game/ProgressDots";
import { LoadingPulse } from "../../components/LoadingPulse";
import { useI18n } from "../../context/LanguageContext";
import { useSequencingGame } from "../../hooks/useSequencingGame";
import { useSpeakText } from "../../voice/CompanionVoice";

/** Sequencing — "Make the tea", "Get ready for Bihu", "Morning routine", in order. */
export function SequencingGame() {
  const { tx } = useI18n();
  const { ready, sequence, order, steps, progress, stepCount, nudge, wrongStep, tap } = useSequencingGame();
  useSpeakText(nudge, ready);

  if (!ready) {
    return (
      <main>
        <Chrome backTo="/games" />
        <LoadingPulse message={tx("gettingReady")} />
      </main>
    );
  }

  return (
    <main className="game-scene-sequencing">
      <Chrome backTo="/games" />
      <Instruction>{nudge}</Instruction>
      <h2 className="mb-2 font-display text-h2 text-warm-charcoal">{tx(sequence.title)}</h2>
      <ProgressDots total={stepCount} filled={progress} />
      <div className="space-y-3">
        {order.map((step) => {
          const position = steps.findIndex((candidate) => candidate.id === step.id);
          const done = position < progress;
          const justDone = position === progress - 1;
          return (
            <button
              key={step.id}
              type="button"
              disabled={done}
              className={`pressable flex min-h-target w-full items-center gap-4 rounded-card px-4 text-left text-button-label transition-colors duration-200 ${
                done ? "bg-olive-primary text-white" : "table-tile text-warm-charcoal"
              } ${justDone ? "glow-correct" : ""} ${wrongStep === step.id ? "nudge-wrong" : ""}`}
              onClick={() => tap(step.id)}
            >
              <span
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-control ${
                  done ? "bg-white/85" : "bg-olive-surface"
                }`}
              >
                <ItemArt art={step.art} className="h-11 w-11" />
              </span>
              <span className="min-w-0 flex-1">{tx(step.label)}</span>
              {done ? (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/20" aria-hidden="true">
                  <span className="text-caption font-semibold">{position + 1}</span>
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      <GameCompanion />
    </main>
  );
}
