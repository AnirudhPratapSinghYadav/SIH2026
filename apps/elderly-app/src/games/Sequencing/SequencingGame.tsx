import { Chrome } from "../../components/Chrome";
import { GameCompanion } from "../../components/companion/GameCompanion";
import { GameSprite } from "../../components/GameSprite";
import { Instruction } from "../../components/game/Instruction";
import { ProgressDots } from "../../components/game/ProgressDots";
import { LoadingPulse } from "../../components/LoadingPulse";
import { useI18n } from "../../context/LanguageContext";
import {
  DAILY_STEPS,
  GAME_ASSETS,
  spriteIndex,
  type DailyStepId,
} from "../../data/gameAssets";
import { useSequencingGame } from "../../hooks/useSequencingGame";
import { useSpeakText } from "../../voice/CompanionVoice";

export function SequencingGame() {
  const { tx } = useI18n();
  const { ready, order, steps, progress, stepCount, nudge, celebrate, tap } = useSequencingGame();
  useSpeakText(nudge, ready);

  if (!ready) {
    return (
      <main>
        <Chrome backTo="/games" />
        <div className="gamosa-line gamosa-draw mb-6" />
        <LoadingPulse message={tx("gettingReady")} />
      </main>
    );
  }

  return (
    <main className="page-enter game-scene-sequencing">
      <Chrome backTo="/games" />
      <Instruction>{nudge}</Instruction>
      <ProgressDots total={stepCount} filled={progress} />
      <div className="space-y-3">
        {order.map((step) => {
          const done = steps.indexOf(step) < progress;
          const iconIndex = spriteIndex(DAILY_STEPS, step as DailyStepId);
          return (
            <button
              key={step}
              type="button"
              disabled={done}
              className={`pressable flex min-h-[80px] w-full items-center gap-4 rounded-3xl px-5 text-left text-button-label transition-colors duration-200 ${
                done
                  ? "bg-olive-primary text-white glow-correct"
                  : celebrate && !done
                    ? "table-tile text-warm-charcoal ring-2 ring-amber-gentle/40"
                    : "table-tile text-warm-charcoal"
              }`}
              onClick={() => tap(step)}
            >
              <GameSprite
                src={GAME_ASSETS.sequencingSheet}
                index={iconIndex}
                count={DAILY_STEPS.length}
                className="h-14 w-14 shrink-0"
              />
              <span>{tx(step)}</span>
            </button>
          );
        })}
      </div>
      <GameCompanion />
    </main>
  );
}
