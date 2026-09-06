import { useCallback, useEffect, useRef, useState } from "react";

import {
  captureAuthScopedSnapshot,
  isAuthScopedSnapshotCurrent,
  type AuthScopedSnapshot,
} from "../lib/authLoadScope";
import { AUTH_SESSION_CHANGED_EVENT, readUserId } from "../lib/authStorage";
import { onServerPullComplete } from "../lib/syncEvents";

export function shouldRefreshForPullEvent(eventUserId: string, currentUserId: string | null): boolean {
  return !!currentUserId && eventUserId === currentUserId;
}

type Options<T> = {
  /** Value shown before the first load and immediately after the account changes. */
  initial: T;
  /** Re-run the loader after every incremental server pull for this user (default true). */
  refreshOnPull?: boolean;
};

/**
 * Cache-first loader whose result is scoped to the signed-in account.
 *
 * Handles the three things every Dexie-backed screen hook used to re-implement:
 *   1. load on mount (and whenever `load` identity changes, e.g. language),
 *   2. reset + reload when the auth session changes,
 *   3. reload after `smriti:server-pull-complete` for the current user,
 * and drops any result that resolves after the account it was captured for is gone.
 */
export function useAuthScopedLoader<T>(
  load: (snapshot: AuthScopedSnapshot) => Promise<T>,
  { initial, refreshOnPull = true }: Options<T>,
) {
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(true);
  const initialRef = useRef(initial);
  initialRef.current = initial;

  const reload = useCallback(async () => {
    const snapshot = captureAuthScopedSnapshot();
    setLoading(true);
    let next: T;
    try {
      next = await load(snapshot);
    } catch {
      if (isAuthScopedSnapshotCurrent(snapshot)) {
        setLoading(false);
      }
      return;
    }
    if (!isAuthScopedSnapshotCurrent(snapshot)) {
      return;
    }
    setData(next);
    setLoading(false);
  }, [load]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    function onAuthSessionChanged() {
      setData(initialRef.current);
      setLoading(true);
      void reload();
    }
    window.addEventListener(AUTH_SESSION_CHANGED_EVENT, onAuthSessionChanged);
    return () => window.removeEventListener(AUTH_SESSION_CHANGED_EVENT, onAuthSessionChanged);
  }, [reload]);

  useEffect(() => {
    if (!refreshOnPull) {
      return;
    }
    return onServerPullComplete((detail) => {
      if (!shouldRefreshForPullEvent(detail.userId, readUserId())) {
        return;
      }
      void reload();
    });
  }, [reload, refreshOnPull]);

  return { data, setData, loading, reload };
}
