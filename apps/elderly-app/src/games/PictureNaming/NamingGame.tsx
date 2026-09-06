import { useState } from "react";

import { Chrome } from "../../components/Chrome";
import { GameCompanion } from "../../components/companion/GameCompanion";
import { ItemArt } from "../../components/ItemArt";
import { Instruction } from "../../components/game/Instruction";
import { ProgressDots } from "../../components/game/ProgressDots";
import { LargeButton } from "../../components/LargeButton";
import { LoadingPulse } from "../../components/LoadingPulse";
import { useI18n } from "../../context/LanguageContext";
import type { MessageKey } from "../../i18n";
import { itemArt } from "../../data/culturalItems";
import { NAMING_THEME_LABEL } from "../../games/PictureNaming/items";
import { useNamingGame } from "../../hooks/useNamingGame";
import { useCompanionVoice, useSpeakText } from "../../voice/CompanionVoice";

function spokenMatches(transcript: string, key: MessageKey, tx: (k: MessageKey) => string): boolean {
  const expected = tx(key).toLowerCase().replace(/[^a-z0-9\u0980-\u09FF\s]/gi, "");
  const said = transcript.toLowerCase().replace(/[^a-z0-9\u0980-\u09FF\s]/gi, "");
  if (!expected || !said) {
    return false;
  }
  return said.includes(expected) || expected.includes(said);
}

/** Picture Naming — themed by weekday: kitchen day, market day, festival day. */
export function NamingGame() {
  const { tx, language } = useI18n();
  const { ready, theme, current, index, total, nudge, reveal, choices, feedback, wrongChoice, choose } =
    useNamingGame();
  const { voiceEnabled, listenAvailable, listenOnce, isListening, stopListening } = useCompanionVoice();
  const [voiceNudge, setVoiceNudge] = useState("");
  useSpeakText(voiceNudge || nudge, ready);

  if (!ready || !current) {
    return (
      <main>
        <Chrome backTo="/games" />
        <LoadingPulse message={tx("gettingReady")} />
      </main>
    );
  }

  const showVoiceButton = voiceEnabled && listenAvailable && language === "en";
  const twoColumns = choices.length >= 4;

  return (
    <main className="game-scene-naming">
      <Chrome backTo="/games" />
      <Instruction>{voiceNudge || nudge}</Instruction>
      <p className="mb-2 text-caption font-semibold text-olive-primary">{tx(NAMING_THEME_LABEL[theme])}</p>
      <ProgressDots total={total} filled={index} />
      <div
        className={`mb-6 flex items-center justify-center rounded-card bg-surface-2 px-6 py-8 shadow-card transition-opacity duration-300 ${
          reveal ? "opacity-100" : "opacity-0"
        } ${feedback === "correct" ? "glow-correct" : ""}`}
      >
        <ItemArt art={itemArt(current.show)} className="h-32 w-32" />
      </div>
      <div className={twoColumns ? "grid grid-cols-2 gap-3" : "space-y-3"}>
        {choices.map((choice) => (
          <LargeButton
            key={choice}
            tone="quiet"
            className={`min-h-target ${wrongChoice === choice ? "nudge-wrong" : ""}`}
            onClick={() => choose(choice)}
          >
            {tx(choice)}
          </LargeButton>
        ))}
      </div>
      {showVoiceButton ? (
        <div className="mt-4">
          <LargeButton
            tone="secondary"
            onClick={() => {
              if (isListening) {
                stopListening();
                return;
              }
              setVoiceNudge("");
              void listenOnce().then((said) => {
                if (!said) {
                  setVoiceNudge(tx("tryAgainGentle"));
                  return;
                }
                if (spokenMatches(said, current.yes, tx)) {
                  choose(current.yes);
                } else {
                  setVoiceNudge(tx("tryAgainGentle"));
                }
              });
            }}
          >
            {isListening ? tx("listeningNow") : tx("namingSpeak")}
          </LargeButton>
        </div>
      ) : null}
      {language === "as" && voiceEnabled && listenAvailable ? (
        <p className="mt-4 text-caption text-warm-muted">{tx("voiceListenEnglishNote")}</p>
      ) : null}
      <GameCompanion />
    </main>
  );
}
