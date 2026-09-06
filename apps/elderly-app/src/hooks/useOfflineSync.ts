import { useEffect, useState } from "react";

import { failedOutboxCount, pendingOutboxCount } from "../db/syncOutbox";
import { captureAuthScopedSnapshot, isAuthScopedSnapshotCurrent } from "../lib/authLoadScope";
import { readAccessToken } from "../lib/authStorage";
import { whenSplashComplete } from "../lib/splashGate";
import { AUTH_SESSION_CHANGED_EVENT, runSyncCycle } from "../lib/syncCycle";

const RETRY_MS = [5000, 15000, 45000, 120000];

export { readAccessToken } from "../lib/authStorage";

export function useOfflineSync() {
  const [online, setOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );
  const [lastFlush, setLastFlush] = useState(0);
  const [pending, setPending] = useState(0);
  const [failed, setFailed] = useState(0);

  useEffect(() => {
    let retryTimer: number | undefined;
    let attempt = 0;

    async function refreshCounts() {
      const snapshot = captureAuthScopedSnapshot();
      const [nextPending, nextFailed] = await Promise.all([
        pendingOutboxCount(),
        failedOutboxCount(),
      ]);
      if (!isAuthScopedSnapshotCurrent(snapshot)) {
        return;
      }
      setPending(nextPending);
      setFailed(nextFailed);
    }

    async function runCycle(force = false) {
      const snapshot = captureAuthScopedSnapshot();
      const { flushed } = await runSyncCycle({ force });
      if (!isAuthScopedSnapshotCurrent(snapshot)) {
        return flushed;
      }
      await refreshCounts();
      if (flushed > 0) {
        setLastFlush(Date.now());
        attempt = 0;
      }
      return flushed;
    }

    function scheduleRetry() {
      const delay = RETRY_MS[Math.min(attempt, RETRY_MS.length - 1)];
      retryTimer = window.setTimeout(async () => {
        attempt += 1;
        const flushed = await runCycle();
        if (flushed === 0 && navigator.onLine && (await pendingOutboxCount()) > 0) {
          scheduleRetry();
        }
      }, delay);
    }

    function onOnline() {
      setOnline(true);
      // Coming back online is the one moment worth ignoring per-item backoff.
      void runCycle(true).then(async (flushed) => {
        if (flushed === 0 && (await pendingOutboxCount()) > 0) {
          scheduleRetry();
        }
      });
    }

    function onOffline() {
      setOnline(false);
      if (retryTimer) {
        window.clearTimeout(retryTimer);
      }
    }

    function onAuthSessionChanged() {
      setPending(0);
      setFailed(0);
      void refreshCounts();
      if (navigator.onLine && readAccessToken()) {
        void runCycle();
      }
    }

    function onVisible() {
      if (typeof document !== "undefined" && document.visibilityState === "visible" && navigator.onLine) {
        void runCycle();
      }
    }

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener(AUTH_SESSION_CHANGED_EVENT, onAuthSessionChanged);

    const stopWaiting = whenSplashComplete(() => {
      void runCycle().then(async (flushed) => {
        if (flushed === 0 && navigator.onLine && (await pendingOutboxCount()) > 0) {
          scheduleRetry();
        }
      });
    });

    const interval = window.setInterval(() => {
      if (navigator.onLine) {
        void runCycle();
      }
    }, 60000);

    return () => {
      stopWaiting();
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener(AUTH_SESSION_CHANGED_EVENT, onAuthSessionChanged);
      if (retryTimer) {
        window.clearTimeout(retryTimer);
      }
      window.clearInterval(interval);
    };
  }, []);

  return { online, lastFlush, pending, failed };
}
