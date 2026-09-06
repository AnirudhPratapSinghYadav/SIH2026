import { useEffect, useMemo } from "react";

import { useI18n } from "../context/LanguageContext";
import { seasonAccent, seasonForDate, seasonGreetingKey } from "../lib/season";

/**
 * Small festival greeting ("Happy Bihu!") shown only inside a festival window.
 * Also sets `--season-accent` on the document so the chip and any accent
 * borders take the festival tint; resets to the default amber otherwise.
 */
export function SeasonChip({ className = "" }: { className?: string }) {
  const { tx } = useI18n();
  const season = useMemo(() => seasonForDate(new Date()), []);
  const key = seasonGreetingKey(season);

  useEffect(() => {
    document.documentElement.style.setProperty("--season-accent", seasonAccent(season));
  }, [season]);

  if (!key) {
    return null;
  }

  return (
    <p className={`season-chip inline-flex max-w-full items-center gap-2 rounded-full px-3 py-1 text-caption ${className}`}>
      <span className="season-dot" aria-hidden="true" />
      <span className="min-w-0 truncate">{tx(key)}</span>
    </p>
  );
}
