import { useCallback, useEffect, useRef, useState } from "react";

export type FeedbackKind = "correct" | "wrong" | null;

const CORRECT_MS = 650;
const WRONG_MS = 420;

export function vibrate(pattern: number | number[]): void {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") {
    return;
  }
  try {
    navigator.vibrate(pattern);
  } catch {
    // Some browsers throw on vibrate without a user gesture; ignore.
  }
}

/**
 * Multi-sensory answer feedback shared by every game: a short-lived
 * `correct` / `wrong` flag (drive `.glow-correct` / `.nudge-wrong`) plus a
 * haptic pulse. Non-blocking — clears itself, never needs a dismiss tap.
 */
export function useFeedback() {
  const [feedback, setFeedback] = useState<FeedbackKind>(null);
  const [pulse, setPulse] = useState(0);
  const timer = useRef<number | null>(null);

  const clear = useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  useEffect(() => clear, [clear]);

  const fire = useCallback(
    (kind: Exclude<FeedbackKind, null>) => {
      clear();
      setFeedback(kind);
      setPulse((value) => value + 1);
      vibrate(kind === "correct" ? 30 : [20, 40, 20]);
      timer.current = window.setTimeout(
        () => {
          setFeedback(null);
          timer.current = null;
        },
        kind === "correct" ? CORRECT_MS : WRONG_MS,
      );
    },
    [clear],
  );

  const correct = useCallback(() => fire("correct"), [fire]);
  const wrong = useCallback(() => fire("wrong"), [fire]);

  return { feedback, pulse, correct, wrong };
}

/** Tailwind/CSS class for the current feedback state. */
export function feedbackClass(kind: FeedbackKind): string {
  if (kind === "correct") {
    return "glow-correct";
  }
  if (kind === "wrong") {
    return "nudge-wrong";
  }
  return "";
}
