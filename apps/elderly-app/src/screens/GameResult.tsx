import { Chrome } from "../components/Chrome";
import { LargeButton } from "../components/LargeButton";
import { useI18n } from "../context/LanguageContext";
import { lastSaveNote } from "../hooks/useGameSession";
import { lastGamePath } from "../store/sessionPrefs";
import { Link } from "react-router-dom";

import { useSpeakOnMount } from "../voice/CompanionVoice";

function adaptiveNote(tx: (k: "adaptiveLevel" | "adaptiveEasier" | "adaptiveHarder") => string): string {
  const accuracy = Number(window.sessionStorage.getItem("smriti.lastAccuracy") ?? "0");
  const difficulty = window.sessionStorage.getItem("smriti.lastDifficulty");
  if (!difficulty) {
    return "";
  }
  const trend = accuracy >= 75 ? tx("adaptiveHarder") : accuracy < 50 ? tx("adaptiveEasier") : "";
  return `${tx("adaptiveLevel")} ${difficulty}${trend ? ` · ${trend}` : ""}`;
}

export function GameResult() {
  const { tx } = useI18n();
  useSpeakOnMount("youDidWell", 600);
  const again = lastGamePath();
  const save = lastSaveNote();
  const saveNote =
    save === "queued" ? tx("resultHint") : save === "saved" ? tx("resultSaved") : tx("resultHint");
  const adaptive = adaptiveNote(tx);

  return (
    <main>
      <Chrome backTo="/games" />
      <div className="gamosa-line mb-8" />

      {/* Success state — warm olive icon with subtle celebration */}
      <div className="success-dots flex flex-col items-center py-6">
        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-olive-surface">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#2F6B41" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 6L9 17l-5-5" />
          </svg>
        </div>
      </div>

      <h1 className="mt-4 text-center font-display text-h1">{tx("youDidWell")}</h1>
      <p className="mt-4 text-center text-body text-warm-muted">{saveNote}</p>
      {adaptive ? <p className="mt-2 text-center text-caption text-warm-muted">{adaptive}</p> : null}

      <div className="mt-8 space-y-4">
        <Link to={again} className="block">
          <LargeButton tone="secondary">{tx("playAgain")}</LargeButton>
        </Link>
        <Link to="/games" className="block">
          <LargeButton>{tx("chooseActivity")}</LargeButton>
        </Link>
      </div>
    </main>
  );
}
