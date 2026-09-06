export function ProgressDots({ total, filled }: { total: number; filled: number }) {
  return (
    <div className="mb-5">
      <div className="flex gap-2" aria-hidden="true">
        {Array.from({ length: total }, (_, index) => (
          <span key={index} className={index < filled ? "dot dot-on" : "dot"} />
        ))}
      </div>
      <p className="mt-2 text-caption text-warm-muted">
        {filled} / {total}
      </p>
    </div>
  );
}
