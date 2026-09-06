import { Chrome } from "../components/Chrome";
import { EmptyState } from "../components/EmptyState";
import { LargeButton } from "../components/LargeButton";
import { LoadingPulse } from "../components/LoadingPulse";
import { Motif } from "../components/Motif";
import { useI18n } from "../context/LanguageContext";
import { useReminders } from "../hooks/useReminders";

function motifFor(type: string) {
  return type === "hydration" || type === "water" ? ("river" as const) : ("tea" as const);
}

export function Reminders() {
  const { tx } = useI18n();
  const { items, loading, markDone } = useReminders();

  return (
    <main>
      <Chrome backTo="/" />
      <h1 className="font-display text-h1">{tx("reminders")}</h1>
      {loading ? (
        <LoadingPulse message={tx("gettingReady")} />
      ) : items.length === 0 ? (
        <div className="mt-6">
          <EmptyState message={tx("remindersEmpty")} />
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {items.map((item) => (
            <article
              key={item.id}
              className={`px-6 py-5 ${
                item.done
                  ? "table-tile opacity-75"
                  : "rounded-3xl border-l-[6px] border-amber-gentle bg-white shadow-card"
              }`}
            >
              <div className="flex items-start gap-4">
                <Motif id={motifFor(item.type)} className="h-16 w-16 shrink-0" />
                <div>
                  <p className={`text-button-label ${item.done ? "line-through opacity-60" : ""}`}>
                    {item.title}
                  </p>
                  <p className="mt-1 text-body text-warm-muted">{item.timeLabel}</p>
                </div>
              </div>
              {item.done ? (
                <p className="mt-4 flex items-center gap-2 text-body text-olive-primary">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                  {tx("markedDone")}
                </p>
              ) : (
                <div className="mt-4">
                  <LargeButton tone="secondary" onClick={() => void markDone(item.id)}>
                    {tx("markDone")}
                  </LargeButton>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
