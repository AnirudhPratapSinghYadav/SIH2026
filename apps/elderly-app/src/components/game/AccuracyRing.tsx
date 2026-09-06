import { motion, useReducedMotion } from "framer-motion";

type AccuracyRingProps = {
  value: number;
  label: string;
  size?: number;
};

/**
 * Colour bands (never colour alone — the number and a check icon sit inside):
 *   < 50  amber   (keep practising)
 *   50-80 olive   (steady)
 *   >= 80 gamosa  (reward accent, with glow)
 */
export function ringBand(value: number): "amber" | "olive" | "gamosa" {
  if (value >= 80) return "gamosa";
  if (value >= 50) return "olive";
  return "amber";
}

const BAND_COLOR = {
  amber: "#D4913A",
  olive: "#2F6B41",
  gamosa: "#C0442E",
} as const;

export function AccuracyRing({ value, label, size = 168 }: AccuracyRingProps) {
  const reduce = useReducedMotion();
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const stroke = 14;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const band = ringBand(pct);
  const color = BAND_COLOR[band];
  const target = circumference * (1 - pct / 100);

  return (
    <div
      className={`relative mx-auto ${band === "gamosa" ? "ring-reward" : ""}`}
      style={{ width: size, height: size, borderRadius: "50%" }}
      role="img"
      aria-label={`${label} ${pct}%`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#E3D9C4" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: reduce ? target : circumference }}
          animate={{ strokeDashoffset: target }}
          transition={reduce ? { duration: 0 } : { duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-display tabular-nums leading-none text-warm-charcoal">{pct}%</span>
        <span className="mt-1 text-caption text-warm-muted">{label}</span>
      </div>
    </div>
  );
}
