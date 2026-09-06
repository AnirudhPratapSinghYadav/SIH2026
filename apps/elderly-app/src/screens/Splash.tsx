import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";

import { CompanionSit } from "../components/companion/CompanionSit";
import { LargeButton } from "../components/LargeButton";
import { useI18n } from "../context/LanguageContext";
import { GAME_ASSETS } from "../data/gameAssets";
import { readPairedFlag } from "../lib/authStorage";
import { useSpeakOncePerSession } from "../voice/CompanionVoice";

function goNext(navigate: ReturnType<typeof useNavigate>) {
  window.sessionStorage.setItem("smriti.splash", "1");
  navigate(readPairedFlag() ? "/" : "/login", { replace: true });
}

export function Splash() {
  const navigate = useNavigate();
  const { tx } = useI18n();
  const reduce = useReducedMotion();
  useSpeakOncePerSession("splash", tx("splashWelcome"), 400);

  useEffect(() => {
    const timer = window.setTimeout(() => goNext(navigate), 2400);
    return () => window.clearTimeout(timer);
  }, [navigate]);

  return (
    <main className="relative mx-auto flex min-h-screen max-w-md flex-col justify-between overflow-hidden px-5 pb-8 pt-12">
      <img
        src={GAME_ASSETS.hillLandscape}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 w-full opacity-40"
        style={{ maskImage: "linear-gradient(to top, #000 55%, transparent)", WebkitMaskImage: "linear-gradient(to top, #000 55%, transparent)" }}
      />
      <motion.div
        className="relative"
        initial={reduce ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <CompanionSit variant="grandfather" size="lg" />
        <p className="mt-5 text-center text-caption text-warm-muted">{tx("splashRegion")}</p>
        <h1 className="mt-1 text-center font-display text-display">{tx("appName")}</h1>
        <div className="gamosa-line gamosa-draw mx-auto mt-3 w-40" />
        <p className="mx-auto mt-4 max-w-[24ch] text-center text-body-lg">{tx("splashWelcome")}</p>
      </motion.div>
      <div className="relative">
        <LargeButton onClick={() => goNext(navigate)}>{tx("splashSkip")}</LargeButton>
      </div>
    </main>
  );
}
