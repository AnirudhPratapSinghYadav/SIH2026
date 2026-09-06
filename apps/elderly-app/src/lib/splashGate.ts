export const SPLASH_DONE_EVENT = "smriti-splash-done";
export const SPLASH_STORAGE_KEY = "smriti.splash";

export function isSplashComplete(): boolean {
  if (typeof window === "undefined") {
    return true;
  }
  return window.sessionStorage.getItem(SPLASH_STORAGE_KEY) === "1";
}

export function markSplashComplete(): void {
  window.sessionStorage.setItem(SPLASH_STORAGE_KEY, "1");
  window.dispatchEvent(new Event(SPLASH_DONE_EVENT));
}

/** Run immediately after splash, or at once if the user already passed it. */
export function whenSplashComplete(callback: () => void): () => void {
  if (isSplashComplete()) {
    callback();
    return () => undefined;
  }
  let done = false;
  const run = () => {
    if (done) {
      return;
    }
    done = true;
    window.removeEventListener(SPLASH_DONE_EVENT, run);
    callback();
  };
  window.addEventListener(SPLASH_DONE_EVENT, run);
  return () => {
    done = true;
    window.removeEventListener(SPLASH_DONE_EVENT, run);
  };
}
