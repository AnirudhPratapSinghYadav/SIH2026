import type { ReactNode } from "react";

type EmptyStateProps = {
  /** The warm message to display. */
  message: ReactNode;
  /** Optional action button content. */
  action?: ReactNode;
  /** Optional icon — defaults to a subtle warm circle. */
  icon?: ReactNode;
};

/** Warm, inviting empty state — never bare "No data" or a blank space. */
export function EmptyState({ message, action, icon }: EmptyStateProps) {
  return (
    <div className="card-gentle flex flex-col items-center px-8 py-12 text-center">
      {icon ?? (
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-olive-surface" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#2F6B41" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" />
          </svg>
        </div>
      )}
      <p className="text-body-lg text-warm-muted">{message}</p>
      {action ? <div className="mt-6 w-full">{action}</div> : null}
    </div>
  );
}
