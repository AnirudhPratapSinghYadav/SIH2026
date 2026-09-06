import { describe, expect, it, vi } from "vitest";

import { isSplashComplete, markSplashComplete, SPLASH_STORAGE_KEY, whenSplashComplete } from "./splashGate";

describe("splashGate", () => {
  it("is incomplete until markSplashComplete writes the session flag", () => {
    expect(isSplashComplete()).toBe(false);
    markSplashComplete();
    expect(window.sessionStorage.getItem(SPLASH_STORAGE_KEY)).toBe("1");
    expect(isSplashComplete()).toBe(true);
  });

  it("defers work until splash finishes so first paint stays quiet", () => {
    const soon = vi.fn();
    const later = vi.fn();
    const cancelSoon = whenSplashComplete(soon);
    whenSplashComplete(later);
    expect(soon).not.toHaveBeenCalled();
    expect(later).not.toHaveBeenCalled();
    cancelSoon();
    markSplashComplete();
    expect(soon).not.toHaveBeenCalled();
    expect(later).toHaveBeenCalledOnce();
  });

  it("runs at once when splash already passed", () => {
    markSplashComplete();
    const ready = vi.fn();
    whenSplashComplete(ready);
    expect(ready).toHaveBeenCalledOnce();
  });
});
