export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded bg-mist-blue/20 ${className}`}
      aria-hidden="true"
    />
  );
}
