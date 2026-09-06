import { useNavigate } from "react-router-dom";

import { useI18n } from "../context/LanguageContext";
import { quitActiveGameIfNeeded } from "../lib/gameSessionRegistry";
import { useCompanionVoice } from "../voice/CompanionVoice";

type ChromeProps = {
  backTo?: string;
  showHome?: boolean;
};

/**
 * Top bar with Back and Home. Both routes flush an in-progress game as a
 * `quit` session before leaving, so telemetry never loses an abandoned round.
 */
export function Chrome({ backTo = "/", showHome = true }: ChromeProps) {
  const { tx } = useI18n();
  const navigate = useNavigate();
  const { stopSpeaking } = useCompanionVoice();

  const leave = (to: string) => {
    stopSpeaking();
    void quitActiveGameIfNeeded().finally(() => navigate(to));
  };

  return (
    <div className="mb-5 flex items-center justify-between gap-3">
      <button
        type="button"
        onClick={() => leave(backTo)}
        className="pressable inline-flex min-h-tap min-w-[7rem] items-center justify-center gap-2 rounded-2xl border-2 border-warm-border bg-surface-2 px-4 text-button-label text-warm-charcoal"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
        {tx("back")}
      </button>
      {showHome ? (
        <button
          type="button"
          onClick={() => leave("/")}
          className="pressable inline-flex min-h-tap min-w-[7rem] items-center justify-center gap-2 rounded-2xl bg-olive-primary px-4 text-button-label text-white"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 12l9-9 9 9M5 10v10a1 1 0 001 1h3m10-11v10a1 1 0 01-1 1h-3m-6 0a1 1 0 01-1-1v-4a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1" />
          </svg>
          {tx("home")}
        </button>
      ) : (
        <span />
      )}
    </div>
  );
}
