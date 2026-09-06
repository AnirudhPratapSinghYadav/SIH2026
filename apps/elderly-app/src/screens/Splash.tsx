import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { CompanionSit } from "../components/companion/CompanionSit";
import { LargeButton } from "../components/LargeButton";
import { useI18n } from "../context/LanguageContext";
import { markSplashComplete } from "../lib/splashGate";
import { readPairedFlag } from "../lib/authStorage";
import { useSpeakOncePerSession } from "../voice/CompanionVoice";

function goNext(navigate: ReturnType<typeof useNavigate>) {
  markSplashComplete();
  navigate(readPairedFlag() ? "/" : "/login", { replace: true });
}

export function Splash() {
  const navigate = useNavigate();
  const { tx } = useI18n();
  useSpeakOncePerSession("splash", tx("splashHook"), 400);

  useEffect(() => {
    const timer = window.setTimeout(() => goNext(navigate), 2400);
    return () => window.clearTimeout(timer);
  }, [navigate]);

  return (
    <main className="splash-screen relative mx-auto flex min-h-screen max-w-md flex-col justify-between overflow-hidden px-6 pb-10 pt-16">
      <div className="splash-garden" aria-hidden="true" />
      <div className="relative flex min-w-0 flex-1 flex-col items-center justify-center">
        <div className="flex min-w-0 items-end justify-center gap-4">
          <CompanionSit variant="grandfather" size="md" calm />
          <CompanionSit variant="grandmother" size="md" calm />
        </div>
        <h1 className="mt-8 max-w-full truncate text-center font-display text-display">{tx("appName")}</h1>
        <div className="gamosa-line mx-auto mt-4 w-28" />
        <p className="mx-auto mt-5 max-w-full px-2 text-center text-body-lg leading-snug [overflow-wrap:anywhere]">
          {tx("splashHook")}
        </p>
      </div>
      <div className="relative">
        <LargeButton onClick={() => goNext(navigate)}>{tx("splashSkip")}</LargeButton>
      </div>
    </main>
  );
}
