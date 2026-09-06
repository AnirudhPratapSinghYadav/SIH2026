import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";

type TileProps = {
  to: string;
  children: ReactNode;
  className?: string;
  /** One tile per screen should be primary (visually dominant). */
  primary?: boolean;
  ariaLabel?: string;
  onBeforeNavigate?: () => void | Promise<void>;
};

/**
 * Large icon+label navigation tile. Spring press (scale 0.97) with reduced
 * motion falling back to an opacity change only.
 */
export function Tile({ to, children, className = "", primary = false, ariaLabel, onBeforeNavigate }: TileProps) {
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const tone = primary
    ? "bg-olive-primary text-white shadow-button"
    : "bg-surface-2 text-warm-charcoal shadow-card border border-warm-border/70";

  return (
    <motion.button
      type="button"
      aria-label={ariaLabel}
      className={`flex w-full items-center gap-4 rounded-card px-4 text-left ${tone} ${className}`}
      whileTap={reduce ? { opacity: 0.75 } : { scale: 0.97 }}
      transition={{ type: "spring", stiffness: 500, damping: 30, mass: 0.6 }}
      onClick={() => {
        void Promise.resolve(onBeforeNavigate?.()).finally(() => navigate(to));
      }}
    >
      {children}
    </motion.button>
  );
}
