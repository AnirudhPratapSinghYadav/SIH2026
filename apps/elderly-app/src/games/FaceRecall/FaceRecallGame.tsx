import { Chrome } from "../../components/Chrome";
import { GameCompanion } from "../../components/companion/GameCompanion";
import { Instruction } from "../../components/game/Instruction";
import { ProgressDots } from "../../components/game/ProgressDots";
import { LargeButton } from "../../components/LargeButton";
import { LoadingPulse } from "../../components/LoadingPulse";
import { useI18n } from "../../context/LanguageContext";
import { useFaceRecallGame } from "../../hooks/useFaceRecallGame";
import { useSpeakText } from "../../voice/CompanionVoice";

/** Family quiz — "A photo from Jorhat, 1985. Who is this?" → "Yes — Bikash. That was Jorhat, 1985." */
export function FaceRecallGame() {
  const { tx } = useI18n();
  const { ready, current, index, total, nudge, question, demoMode, feedback, wrongChoice, choose } =
    useFaceRecallGame();
  useSpeakText(nudge, ready);

  if (!ready || !current) {
    return (
      <main>
        <Chrome backTo="/games" />
        <LoadingPulse message={tx("gettingReady")} />
      </main>
    );
  }

  return (
    <main className="game-scene-face-recall">
      <Chrome backTo="/games" />
      <Instruction>{nudge}</Instruction>
      <ProgressDots total={total} filled={index} />
      {demoMode ? (
        <p className="mb-3 rounded-control bg-amber-soft px-3 py-2 text-caption text-warm-charcoal">
          {tx("demoFacesNote")}
        </p>
      ) : null}
      <div
        className={`photo-plate mb-5 overflow-hidden ${feedback === "correct" ? "glow-correct" : ""}`}
      >
        <img
          key={current.id}
          src={current.url}
          alt=""
          className="bloom h-56 w-full object-cover"
          decoding="async"
        />
      </div>
      <p className="mb-3 text-body-lg">{question}</p>
      <div className="space-y-3">
        {current.choices.map((choice) => (
          <LargeButton
            key={choice}
            tone="quiet"
            className={`min-h-target ${wrongChoice === choice ? "nudge-wrong" : ""}`}
            onClick={() => choose(choice)}
          >
            {choice}
          </LargeButton>
        ))}
      </div>
      <GameCompanion />
    </main>
  );
}
