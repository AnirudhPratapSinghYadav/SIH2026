import { useI18n } from "../context/LanguageContext";
import { useOfflineSyncState } from "../context/OfflineSyncContext";

function CloudOffIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 0 1 2.5 8.2" />
      <path d="M3 3l18 18" />
    </svg>
  );
}

/** Status line for connectivity + sync. Icon + text, never colour alone. */
export function OfflineMark() {
  const { tx } = useI18n();
  const { online, pending, failed } = useOfflineSyncState();

  if (online && pending === 0 && failed === 0) {
    return null;
  }

  return (
    <div className="mt-2 space-y-1">
      {!online ? (
        <p className="inline-flex items-center gap-2 rounded-control bg-amber-soft px-3 py-1.5 text-caption text-warm-charcoal">
          <CloudOffIcon />
          {tx("offline")}
        </p>
      ) : null}
      {failed > 0 ? (
        <p className="flex items-start gap-2 text-caption text-warm-charcoal" role="alert">
          <span aria-hidden="true" className="mt-0.5 inline-block h-4 w-4 shrink-0 rounded-full border-2 border-gamosa-red" />
          {tx("syncFailed")}
        </p>
      ) : null}
      {pending > 0 && online ? (
        <p className="text-caption text-warm-muted">{tx("offlineNote")}</p>
      ) : null}
    </div>
  );
}
