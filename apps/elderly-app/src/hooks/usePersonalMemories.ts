import { useCallback, useEffect, useState } from "react";

import { loadFamilyMemories, type ApiMemoryItem } from "../api/memories";
import { readCachedFamilyMemories } from "../db/memoryCache";
import { useI18n } from "../context/LanguageContext";
import { captureAuthScopedSnapshot, isAuthScopedSnapshotCurrent } from "../lib/authLoadScope";
import { useAuthScopedLoader } from "./useAuthScopedLoader";

const EMPTY: ApiMemoryItem[] = [];

export function usePersonalMemories() {
  const { language, tx } = useI18n();
  const [offline, setOffline] = useState(!navigator.onLine);

  const loadCache = useCallback(async (snapshot: { userId: string | null }) => {
    setOffline(!navigator.onLine);
    if (!snapshot.userId) {
      return EMPTY;
    }
    return readCachedFamilyMemories(snapshot.userId);
  }, []);

  const { data: rows, loading, reload } = useAuthScopedLoader(loadCache, { initial: EMPTY });

  // Fresh caregiver uploads should appear here first, not only after the next sync pull:
  // fetch on mount, when we come back online, and when the tab is focused again.
  useEffect(() => {
    function refreshFromNetwork() {
      setOffline(!navigator.onLine);
      if (!navigator.onLine) {
        return;
      }
      const snapshot = captureAuthScopedSnapshot();
      if (!snapshot.userId) {
        return;
      }
      void loadFamilyMemories().then(() => {
        if (isAuthScopedSnapshotCurrent(snapshot)) {
          void reload();
        }
      });
    }
    refreshFromNetwork();
    const onVisible = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        refreshFromNetwork();
      }
    };
    window.addEventListener("online", refreshFromNetwork);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", refreshFromNetwork);
    return () => {
      window.removeEventListener("online", refreshFromNetwork);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", refreshFromNetwork);
    };
  }, [reload]);

  const pickTitle = (item: ApiMemoryItem): string => {
    return item.title[language] ?? item.title.en ?? item.title.as ?? tx("memoryFallback");
  };

  const pickPrompt = (item: ApiMemoryItem): string | undefined => {
    if (!item.prompt_text) {
      return undefined;
    }
    return item.prompt_text[language] ?? item.prompt_text.en ?? item.prompt_text.as;
  };

  return { rows, loading, offline, refresh: reload, pickTitle, pickPrompt };
}
