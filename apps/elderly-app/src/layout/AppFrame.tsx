import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useLocation } from "react-router-dom";
import type { ReactNode } from "react";

/** Material "emphasized decelerate" — page fade + rise, 220 ms. */
export const PAGE_EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Wraps every route in a page transition. Uses `mode="wait"` so the old page
 * is fully gone before the new one rises, avoiding overlapping tap targets.
 * With prefers-reduced-motion the transition collapses to an instant swap.
 */
export function AppFrame({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const reduce = useReducedMotion();
  const isSplash = pathname === "/splash";

  return (
    <div className="cloth-bg">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={pathname}
          className={isSplash ? "min-h-screen" : "page-shell"}
          initial={reduce ? { opacity: 1 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 1 } : { opacity: 0, y: -6 }}
          transition={reduce ? { duration: 0 } : { duration: 0.22, ease: [...PAGE_EASE] }}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
