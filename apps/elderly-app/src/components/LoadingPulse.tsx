import type { ReactNode } from "react";

type LoadingPulseProps = {
  message?: ReactNode;
};

/** Branded loading indicator — soft olive pulse instead of a generic spinner. */
export function LoadingPulse({ message }: LoadingPulseProps) {
  return (
    <div className="flex flex-col items-center gap-4 py-10">
      <div className="loading-pulse" aria-hidden="true" />
      {message ? (
        <p className="text-body text-warm-muted">{message}</p>
      ) : null}
    </div>
  );
}
