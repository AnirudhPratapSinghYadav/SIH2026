type VoiceOverlayProps = {
  isActive: boolean;
  transcript?: string;
  error?: string;
  onDismiss?: () => void;
};

/** Voice assistant overlay — breathing circle + visible transcript. */
export function VoiceOverlay({ isActive, transcript, error, onDismiss }: VoiceOverlayProps) {
  if (!isActive && !transcript && !error) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-warm-ivory/95 px-8">
      {/* Breathing circle indicator */}
      <div className={`breathing-circle ${isActive ? "is-active" : ""}`} aria-label="Listening" />

      {/* Transcript */}
      {transcript ? (
        <p className="mt-8 max-w-sm text-center text-body-lg text-warm-charcoal">
          {transcript}
        </p>
      ) : isActive ? (
        <p className="mt-8 text-center text-body text-warm-muted">
          Listening…
        </p>
      ) : null}

      {/* Error / fallback message */}
      {error ? (
        <p className="mt-4 max-w-sm text-center text-body text-amber-gentle">
          {error}
        </p>
      ) : null}

      {/* Dismiss button */}
      {onDismiss ? (
        <button
          type="button"
          className="pressable mt-10 min-h-tap rounded-3xl border-2 border-warm-border bg-white px-8 py-3 text-button-label text-warm-charcoal"
          onClick={onDismiss}
        >
          Close
        </button>
      ) : null}
    </div>
  );
}
