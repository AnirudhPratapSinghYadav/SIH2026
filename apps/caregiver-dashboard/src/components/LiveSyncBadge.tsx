type LiveSyncBadgeProps = {
  isLive: boolean;
  lastSync: number | null;
  onRefresh?: () => void;
};

export function LiveSyncBadge({ isLive, lastSync, onRefresh }: LiveSyncBadgeProps) {
  const label = isLive
    ? lastSync
      ? `Live · synced ${new Date(lastSync).toLocaleTimeString()}`
      : "Live data"
    : "Demo or cached — sign in with API running";

  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <span
        className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm ${
          isLive ? "bg-tea-garden/15 text-tea-garden" : "bg-mist-blue/15 text-mist-blue"
        }`}
      >
        <span
          className={`h-2 w-2 rounded-full ${isLive ? "bg-tea-garden animate-pulse" : "bg-mist-blue"}`}
          aria-hidden
        />
        {label}
      </span>
      {onRefresh ? (
        <button
          type="button"
          onClick={onRefresh}
          className="text-sm font-medium text-tea-garden hover:underline"
        >
          Refresh now
        </button>
      ) : null}
    </div>
  );
}
