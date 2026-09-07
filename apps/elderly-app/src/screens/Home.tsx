import { Link } from "react-router-dom";

import { CompanionSit } from "../components/companion/CompanionSit";
import { BellIcon, GamesIcon, GearIcon, MicIcon, MoonIcon, PhotoIcon, SunIcon } from "../components/icons";
import { OfflineMark } from "../components/OfflineMark";
import { SeasonChip } from "../components/SeasonChip";
import { Tile } from "../components/Tile";
import { useI18n } from "../context/LanguageContext";
import { useHomeReminder } from "../hooks/useHomeReminder";
import { useNow } from "../hooks/useNow";
import { useVoiceCommands } from "../hooks/useVoiceCommands";
import { formatWhen } from "../lib/relativeDate";
import { getReminderStatus } from "../lib/reminderStatus";
import { greetingKey } from "../store/sessionPrefs";
import { useCompanionVoice, useSpeakOncePerSession } from "../voice/CompanionVoice";

export function Home() {
  const { tx, language } = useI18n();
  const clock = useNow(language);
  const reminder = useHomeReminder();
  const greet = greetingKey(clock.now.getHours());
  const { isSpeaking } = useCompanionVoice();
  const voice = useVoiceCommands();
  const isNight = clock.now.getHours() >= 18 || clock.now.getHours() < 6;

  const reminderStatus = reminder
    ? getReminderStatus(
        {
          scheduledTime: reminder.scheduledTime,
          lastAcknowledgedAt: reminder.lastAcknowledgedAt,
          recurrenceRule: reminder.recurrenceRule,
          done: reminder.done,
          isActive: true,
        },
        clock.now,
      )
    : null;
  const reminderMissed = reminderStatus === "missed";

  // One short line once per session — never re-spoken when navigating back Home.
  useSpeakOncePerSession("home", tx(greet), 500);

  return (
    <main className="pb-4">
      {/* Reality orientation card: greeting · weekday · date · time · next reminder */}
      <section className="reality-card px-5 pb-5 pt-4" aria-live="polite">
        <div className="relative flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <CompanionSit speaking={isSpeaking} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="whitespace-normal font-display text-h1 leading-tight [overflow-wrap:anywhere]">
                {tx(greet)}
              </p>
              <p className="mt-1 whitespace-normal text-caption leading-snug text-warm-muted [overflow-wrap:anywhere]">
                {tx("homeGreeting")}
              </p>
              <SeasonChip className="relative mt-2" />
            </div>
          </div>
          <Link
            to="/settings"
            className="pressable inline-flex min-h-tap min-w-tap shrink-0 items-center justify-center rounded-control bg-surface-2 text-warm-charcoal shadow-card"
            aria-label={tx("settings")}
          >
            <GearIcon size={26} />
          </Link>
        </div>

        <div className="relative mt-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-3">
          <div className="min-w-0">
            <p className="whitespace-normal text-button-label leading-snug text-warm-charcoal [overflow-wrap:anywhere]">
              {clock.day}
            </p>
            <p className="mt-0.5 whitespace-normal text-body leading-snug text-warm-muted [overflow-wrap:anywhere]">
              {clock.date}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2 text-warm-charcoal">
            <span className="text-olive-primary" aria-hidden="true">
              {isNight ? <MoonIcon size={24} /> : <SunIcon size={24} />}
            </span>
            <time className="font-display text-clock tabular-nums" dateTime={clock.now.toISOString()}>
              {clock.time}
            </time>
          </div>
        </div>

        <Link
          to="/reminders"
          className={`pressable relative mt-4 flex min-h-tap items-center gap-3 rounded-control px-3 py-2 ${
            reminderMissed
              ? "bg-gamosa-red/10"
              : reminder
                ? "bg-amber-soft"
                : "bg-olive-surface"
          }`}
        >
          <span
            className={
              reminderMissed
                ? "text-gamosa-red"
                : reminder
                  ? "text-amber-gentle"
                  : "text-olive-primary"
            }
            aria-hidden="true"
          >
            <BellIcon size={26} />
          </span>
          <span className="min-w-0 flex-1">
            {reminder ? (
              <>
                <span className="block truncate text-body font-semibold text-warm-charcoal">
                  {tx("nextUp")}: {reminder.title}
                </span>
                <span className="block text-caption text-warm-muted">
                  {formatWhen(reminder.scheduledTime, language, tx, clock.now)}
                </span>
              </>
            ) : (
              <span className="block text-body text-warm-charcoal">{tx("noRemindersToday")}</span>
            )}
          </span>
        </Link>
      </section>

      <OfflineMark />

      {/* Three action tiles; Games is the single primary action */}
      <div className="mt-5 grid gap-3">
        <Tile to="/games" primary className="min-h-[96px]">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-control bg-white/15" aria-hidden="true">
            <GamesIcon size={34} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-button-label">{tx("playGame")}</span>
            <span className="block text-caption text-white/85">{tx("chooseActivity")}</span>
          </span>
        </Tile>
        <div className="grid grid-cols-2 gap-3">
          <Tile to="/reminders" className="min-h-[104px] flex-col !items-start justify-center gap-2 py-3">
            <span className="text-olive-primary" aria-hidden="true">
              <BellIcon size={32} />
            </span>
            <span className="text-button-label leading-tight">{tx("reminders")}</span>
          </Tile>
          <Tile to="/memories" className="min-h-[104px] flex-col !items-start justify-center gap-2 py-3">
            <span className="text-olive-primary" aria-hidden="true">
              <PhotoIcon size={32} />
            </span>
            <span className="text-button-label leading-tight">{tx("myMemories")}</span>
          </Tile>
        </div>
      </div>

      {voice.available ? (
        <div className="mt-5">
          <button
            type="button"
            className={`pressable flex min-h-tap-lg w-full items-center justify-center gap-3 rounded-card border-2 border-olive-primary bg-surface-2 px-4 text-button-label text-olive-primary ${
              voice.isListening ? "mic-pulse" : ""
            }`}
            onClick={() => {
              if (voice.isListening) {
                voice.stop();
                return;
              }
              void voice.listen();
            }}
          >
            <MicIcon size={26} />
            {voice.isListening ? tx("listeningNow") : tx("tapToSpeak")}
          </button>
          <p className="mt-2 text-center text-caption text-warm-muted">
            {voice.lastResult === "miss" ? tx("voiceNotUnderstood") : tx("voiceCommandHelp")}
          </p>
          {language === "as" ? (
            <p className="mt-1 text-center text-caption text-warm-muted">{tx("voiceListenEnglishNote")}</p>
          ) : null}
        </div>
      ) : null}
    </main>
  );
}
