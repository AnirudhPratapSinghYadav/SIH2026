import { motion, useReducedMotion } from "framer-motion";

import { Chrome } from "../components/Chrome";
import { EmptyState } from "../components/EmptyState";
import { BellIcon, CheckIcon } from "../components/icons";
import { LoadingPulse } from "../components/LoadingPulse";
import { useI18n } from "../context/LanguageContext";
import { useNow } from "../hooks/useNow";
import { useReminders } from "../hooks/useReminders";
import { vibrate } from "../hooks/useFeedback";
import { formatWhen } from "../lib/relativeDate";
import {
  compareRemindersByUrgency,
  getReminderStatus,
} from "../lib/reminderStatus";

export function Reminders() {
  const { tx, language } = useI18n();
  const { items, loading, markDone } = useReminders();
  const { now } = useNow(language);
  const reduce = useReducedMotion();

  const pending = items
    .filter((item) => !item.done)
    .slice()
    .sort((a, b) => compareRemindersByUrgency(a, b, now));
  const done = items.filter((item) => item.done);

  return (
    <main>
      <Chrome backTo="/" />
      <h1 className="font-display text-h1">{tx("reminders")}</h1>
      {loading ? (
        <LoadingPulse message={tx("gettingReady")} />
      ) : items.length === 0 ? (
        <div className="mt-4">
          <EmptyState message={tx("remindersEmpty")} />
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {pending.length === 0 ? (
            <p className="rounded-control bg-olive-surface px-4 py-3 text-body text-warm-charcoal">
              {tx("noRemindersToday")}
            </p>
          ) : null}
          {pending.map((item) => {
            const status = getReminderStatus(
              {
                scheduledTime: item.scheduledTime,
                lastAcknowledgedAt: item.lastAcknowledgedAt,
                recurrenceRule: item.recurrenceRule,
                done: item.done,
                isActive: true,
              },
              now,
            );
            const isMissed = status === "missed";
            const isDue = status === "due";
            const borderClass = isMissed
              ? "border-gamosa-red"
              : isDue
                ? "border-amber-gentle"
                : "border-olive-primary";
            const iconClass = isMissed
              ? "text-gamosa-red"
              : isDue
                ? "text-amber-gentle"
                : "text-olive-primary";
            const buttonClass = isMissed ? "bg-gamosa-red" : "bg-olive-primary";
            return (
              <motion.article
                key={item.id}
                layout={!reduce}
                className={`rounded-card border-l-[6px] bg-surface-2 px-4 py-4 shadow-card ${borderClass}`}
              >
                <div className="flex items-start gap-3">
                  <span className={`mt-0.5 shrink-0 ${iconClass}`} aria-hidden="true">
                    <BellIcon size={28} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="min-w-0 text-button-label leading-tight [overflow-wrap:anywhere]">{item.title}</p>
                    <p className="mt-1 text-body text-warm-muted">
                      {formatWhen(item.scheduledTime, language, tx, now)}
                      {item.recurrenceRule === "daily" || item.recurrenceRule === "weekly" ? (
                        <span className="ml-2 inline-block rounded-full bg-surface-3 px-2 py-0.5 text-caption text-warm-charcoal">
                          {tx(item.recurrenceRule === "daily" ? "repeatDaily" : "repeatWeekly")}
                        </span>
                      ) : null}
                    </p>
                  </div>
                </div>
                {/* 72 px, full width, single tap — acknowledging is not destructive, no confirm */}
                <button
                  type="button"
                  className={`pressable mt-4 flex min-h-target w-full items-center justify-center gap-3 rounded-control px-4 text-button-label text-white shadow-button ${buttonClass}`}
                  onClick={() => {
                    vibrate(30);
                    void markDone(item.id);
                  }}
                >
                  <CheckIcon size={26} />
                  {tx("markDone")}
                </button>
              </motion.article>
            );
          })}

          {done.map((item) => (
            <motion.article
              key={item.id}
              layout={!reduce}
              className="flex items-center gap-3 rounded-card bg-surface-2/70 px-4 py-3"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gamosa-red text-white" aria-hidden="true">
                <CheckIcon size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-body text-warm-muted line-through">{item.title}</p>
                <p className="text-caption text-warm-muted">
                  {formatWhen(item.lastAcknowledgedAt ?? item.scheduledTime, language, tx, now)} · {tx("markedDone")}
                </p>
              </div>
            </motion.article>
          ))}
        </div>
      )}
    </main>
  );
}
