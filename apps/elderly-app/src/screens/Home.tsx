import { Link } from "react-router-dom";

import { AnalogClock } from "../components/AnalogClock";
import { CompanionSit } from "../components/companion/CompanionSit";
import { HillScene } from "../components/HillScene";
import { Motif } from "../components/Motif";
import { OfflineMark } from "../components/OfflineMark";
import { useI18n } from "../context/LanguageContext";
import { useHomeReminder } from "../hooks/useHomeReminder";
import { useNow } from "../hooks/useNow";
import { greetingKey } from "../store/sessionPrefs";
import { useCompanionVoice, useSpeakText } from "../voice/CompanionVoice";

export function Home() {
  const { tx, language } = useI18n();
  const clock = useNow(language);
  const reminder = useHomeReminder();
  const greet = greetingKey(clock.now.getHours());
  const { isSpeaking } = useCompanionVoice();
  useSpeakText(`${tx(greet)} ${tx("homeGreeting")}`, true, 800);

  return (
    <main>
      {/* Hill scene — softened with warm overlay */}
      <div className="relative -mx-6 -mt-8 mb-6">
        <div className="hill-window">
          <HillScene />
          {/* Warm gradient overlay at bottom for text readability */}
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-warm-ivory/80 to-transparent" />
        </div>
        <Link
          to="/settings"
          className="pressable absolute right-4 top-4 inline-flex min-h-tap min-w-[96px] items-center justify-center gap-2 rounded-3xl bg-white/90 px-4 text-body shadow-card"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
          </svg>
          {tx("settings")}
        </Link>
      </div>

      {/* Greeting section with companion */}
      <div className="flex items-center gap-4">
        <div className="shrink-0">
          <CompanionSit speaking={isSpeaking} />
        </div>
        <div>
          <p className="font-display text-h1">{tx(greet)}</p>
          <p className="mt-1 text-body-lg text-warm-muted">{clock.day}</p>
        </div>
      </div>

      {/* Date & time */}
      <div className="mt-5 flex items-end justify-between gap-3">
        <div>
          <p className="text-body text-warm-muted">{clock.date}</p>
          <OfflineMark />
        </div>
        <div className="text-center">
          <AnalogClock time={clock.now} />
          <p className="mt-2 text-caption text-warm-muted">{clock.time}</p>
        </div>
      </div>

      <p className="mt-5 text-body-lg">{tx("homeGreeting")}</p>
      <div className="gamosa-line my-5" />

      {/* Reminder card */}
      {reminder ? (
        <Link
          to="/reminders"
          className="mb-6 block rounded-3xl border-l-[6px] border-amber-gentle bg-white px-6 py-5 shadow-card"
        >
          <p className="text-caption text-warm-muted">{tx("nextReminder")}</p>
          <p className="mt-1 text-button-label">{reminder.title}</p>
          <p className="mt-1 text-body text-warm-muted">{reminder.timeLabel}</p>
        </Link>
      ) : (
        <div className="mb-6 rounded-3xl bg-olive-surface px-6 py-5 text-center">
          <p className="text-body-lg text-warm-muted">{tx("dayClear")}</p>
        </div>
      )}

      {/* 3 main action tiles — large, warm, easy to tap */}
      <div className="space-y-4">
        <Link to="/games" className="pressable table-tile flex min-h-[112px] items-center gap-5 px-5">
          <Motif id="cloth" className="h-20 w-20 shrink-0" />
          <span className="text-button-label">{tx("playGame")}</span>
        </Link>
        <Link to="/memories" className="pressable table-tile flex min-h-[112px] items-center gap-5 px-5">
          <Motif id="lamp" className="h-20 w-20 shrink-0" />
          <span className="text-button-label">{tx("myMemories")}</span>
        </Link>
        <Link to="/reminders" className="pressable table-tile flex min-h-[112px] items-center gap-5 px-5">
          <Motif id="tea" className="h-20 w-20 shrink-0" />
          <span className="text-button-label">{tx("reminders")}</span>
        </Link>
      </div>
    </main>
  );
}
