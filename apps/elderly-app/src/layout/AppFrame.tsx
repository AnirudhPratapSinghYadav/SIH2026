import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useLocation } from "react-router-dom";
import type { ReactNode } from "react";

/** Material "emphasized decelerate" — page fade + rise, 220 ms. */
export const PAGE_EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Wraps every route in a page transition. Splash paints without AnimatePresence
 * so the exit wait does not fight first paint. Other routes use `mode="wait"`.
 * With prefers-reduced-motion the transition collapses to an instant swap.
 */
export function AppFrame({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const reduce = useReducedMotion();
  const isSplash = pathname === "/splash";

  return (
    <div className={isSplash ? "cloth-bg splash-dusk" : "cloth-bg"}>
      {isSplash ? (
        <div className="min-h-screen">{children}</div>
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={pathname}
            className="page-shell"
            initial={reduce ? { opacity: 1 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 1 } : { opacity: 0, y: -6 }}
            transition={reduce ? { duration: 0 } : { duration: 0.22, ease: [...PAGE_EASE] }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
