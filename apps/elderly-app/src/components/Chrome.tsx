import { Link, useNavigate } from "react-router-dom";

import { useI18n } from "../context/LanguageContext";
import { quitActiveGameIfNeeded } from "../lib/gameSessionRegistry";

type ChromeProps = {
  backTo?: string;
  showHome?: boolean;
};

export function Chrome({ backTo = "/", showHome = true }: ChromeProps) {
  const { tx } = useI18n();
  const navigate = useNavigate();
  return (
    <div className="mb-6 flex items-center justify-between gap-tap">
      <button
        type="button"
        onClick={() => {
          void quitActiveGameIfNeeded().then(() => navigate(backTo));
        }}
        className="pressable inline-flex min-h-tap min-w-[120px] items-center justify-center gap-2 rounded-3xl border-2 border-warm-border bg-white px-4 text-button-label text-warm-charcoal"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
        {tx("back")}
      </button>
      {showHome ? (
        <Link
          to="/"
          className="pressable inline-flex min-h-tap min-w-[120px] items-center justify-center gap-2 rounded-3xl bg-olive-primary px-4 text-button-label text-white"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 12l9-9 9 9M5 10v10a1 1 0 001 1h3m10-11v10a1 1 0 01-1 1h-3m-6 0a1 1 0 01-1-1v-4a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1" />
          </svg>
          {tx("home")}
        </Link>
      ) : (
        <span />
      )}
    </div>
  );
}
