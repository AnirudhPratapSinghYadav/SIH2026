import { Chrome } from "../../components/Chrome";
import { GameCompanion } from "../../components/companion/GameCompanion";
import { CulturalIcon } from "../../components/CulturalIcon";
import { Instruction } from "../../components/game/Instruction";
import { ProgressDots } from "../../components/game/ProgressDots";
import { LoadingPulse } from "../../components/LoadingPulse";
import { useI18n } from "../../context/LanguageContext";
import { useAttentionGame } from "../../hooks/useAttentionGame";
import { useSpeakText } from "../../voice/CompanionVoice";

/** Tea Leaf Picking — wait for the fresh leaf in the bush, pick it; leave twigs alone. */
export function AttentionGame() {
  const { tx } = useI18n();
  const { ready, bush, round, rounds, phase, hint, feedback, wrongSlot, tap, slots, hasDistractors } =
    useAttentionGame();
  useSpeakText(hint, ready);

  if (!ready) {
    return (
      <main>
        <Chrome backTo="/games" />
        <LoadingPulse message={tx("gettingReady")} />
      </main>
    );
  }

  const waiting = phase === "wait" || phase === "early";

  return (
    <main className="game-scene-attention">
      <Chrome backTo="/games" />
      <Instruction>{hint}</Instruction>
      <ProgressDots total={rounds} filled={round} />
      {hasDistractors ? (
        <p className="mb-3 text-caption text-warm-muted">{tx("attentionDistractorNote")}</p>
      ) : null}
      <div
        className={`grid grid-cols-2 gap-3 ${feedback === "correct" ? "glow-correct rounded-card" : ""}`}
      >
        {Array.from({ length: slots }, (_, index) => {
          const item = waiting ? undefined : bush[index];
          const fresh = item === "freshLeaf";
          const shake = wrongSlot === index;
          return (
            <button
              key={index}
              type="button"
              className={`pressable garden-bed tea-bush flex min-h-target items-center justify-center ${
                fresh ? "garden-bed-active" : ""
              } ${shake ? "nudge-wrong" : ""}`}
              onClick={() => tap(index)}
              aria-label={
                fresh
                  ? tx("tapTarget")
                  : item
                    ? tx(item === "twig" ? "attentionTwig" : "attentionYellowLeaf")
                    : tx("waitTarget")
              }
            >
              {item ? (
                <CulturalIcon
                  id={item === "freshLeaf" ? "teaLeaf" : item}
                  className={`bloom h-20 w-20 ${fresh ? "" : "opacity-90"}`}
                />
              ) : (
                <span className="garden-seed" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>
      <GameCompanion />
    </main>
  );
}
