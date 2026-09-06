import { Chrome } from "../../components/Chrome";
import { GameCompanion } from "../../components/companion/GameCompanion";
import { CulturalIcon } from "../../components/CulturalIcon";
import { Instruction } from "../../components/game/Instruction";
import { LargeButton } from "../../components/LargeButton";
import { LoadingPulse } from "../../components/LoadingPulse";
import { ProgressDots } from "../../components/game/ProgressDots";
import { useI18n } from "../../context/LanguageContext";
import { usePathMazeGame } from "../../hooks/usePathMazeGame";
import { useSpeakText } from "../../voice/CompanionVoice";

/** Way Home — walk the remembered village path from "you" to the house. */
export function PathMazeGame() {
  const { tx } = useI18n();
  const {
    ready,
    size,
    phase,
    pathKeys,
    fullPathKeys,
    here,
    hintCell,
    wrongCell,
    goal,
    steps,
    progress,
    nudge,
    tap,
    requestHint,
  } = usePathMazeGame();
  useSpeakText(nudge, ready);

  if (!ready) {
    return (
      <main>
        <Chrome backTo="/games" />
        <LoadingPulse message={tx("gettingReady")} />
      </main>
    );
  }

  const preview = phase === "preview";
  const arrived = phase === "done";

  return (
    <main className="game-scene-path-maze">
      <Chrome backTo="/games" />
      <Instruction>{nudge}</Instruction>
      <ProgressDots total={steps} filled={progress} />
      <div className="maze-scroll">
        <div className="village-field mx-auto w-full max-w-full">
          <div
            className="maze-grid grid gap-2"
            style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: size * size }, (_, i) => {
              const row = Math.floor(i / size);
              const col = i % size;
              const key = `${row}-${col}`;
              const walked = pathKeys.has(key);
              const shown = preview && fullPathKeys.has(key);
              const isStart = row === 0 && col === 0;
              const isGoal = row === goal.row && col === goal.col;
              const isHere = here?.row === row && here.col === col;
              const isHint = hintCell?.row === row && hintCell.col === col;
              const isWrong = wrongCell?.row === row && wrongCell.col === col;
              const tone = walked
                ? "maze-cell-walked"
                : shown
                  ? "maze-cell-preview"
                  : isHint
                    ? "maze-cell-hint"
                    : "maze-cell";
              return (
                <button
                  key={key}
                  type="button"
                  disabled={preview || arrived}
                  className={`pressable aspect-square min-h-[48px] rounded-control text-button-label ${tone} ${
                    isHere ? "maze-cell-here" : ""
                  } ${isGoal ? "maze-cell-home" : ""} ${isWrong ? "nudge-wrong" : ""} flex items-center justify-center`}
                  onClick={() => tap(row, col)}
                  aria-label={
                    isGoal
                      ? tx("pathGoal")
                      : isHere
                        ? tx("pathYouAreHere")
                        : isStart
                          ? tx("pathStart")
                          : tx("pathStep")
                  }
                >
                  {isGoal ? (
                    <CulturalIcon id="house" className={`h-9 w-9 ${arrived ? "glow-correct rounded-full" : ""}`} />
                  ) : isHere ? (
                    <CulturalIcon id="person" className="h-8 w-8" />
                  ) : walked || shown ? (
                    <span className="maze-dot" />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className="mt-5">
        <LargeButton tone="quiet" onClick={requestHint} disabled={phase !== "walk"}>
          {tx("pathShowStep")}
        </LargeButton>
      </div>
      <GameCompanion />
    </main>
  );
}
