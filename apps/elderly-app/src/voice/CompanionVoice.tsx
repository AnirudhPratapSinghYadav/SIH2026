import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { useI18n } from "../context/LanguageContext";
import { t, type MessageKey } from "../i18n";
import { whenSplashComplete } from "../lib/splashGate";
import { useListening } from "./useListening";
import {
  checkBhashiniTts,
  fetchAssameseClip,
  getCachedAssameseClip,
  isBhashiniCurrentlyAvailable,
  isBhashiniKnownDown,
  playBhashiniBlob,
  prefetchAssamesePrompts,
  stopBhashini,
  warmAssameseClip,
} from "./bhashiniTts";
import { useSpeech } from "./useSpeech";

const voiceKey = "smriti.voice";
const rateKey = "smriti.voiceRate";

const NORMAL_RATE = 0.92;
const SLOW_RATE = 0.8;
/** Don't block the UI waiting for first audio; Assamese never falls back to English TTS. */
export const ASSAMESE_MISS_GRACE_MS = 2500;

/**
 * Next-screen lines only. Splash never downloads the full demo catalogue.
 */
export const PREFETCH_SOON_KEYS: MessageKey[] = [
  "loginCompanion",
  "pinRetry",
  "greetMorning",
  "greetAfternoon",
  "greetEvening",
];

/** Game / result lines — idle after splash, never on first paint. */
export const PREFETCH_LATER_KEYS: MessageKey[] = [
  "dayClear",
  "nextReminder",
  "markedDone",
  "chooseActivity",
  "memoryMatch",
  "attention",
  "sequencing",
  "pictureNaming",
  "simpleArithmetic",
  "pathMaze",
  "faceRecall",
  "memoryHint",
  "pairFound",
  "allPairs",
  "attentionHint",
  "waitTarget",
  "tapTarget",
  "sequenceHint",
  "namingHint",
  "arithmeticHint",
  "pathMazeHint",
  "pathHint",
  "pathWrongTurn",
  "pathComplete",
  "faceRecallHint",
  "whoIsThis",
  "tryAgainGentle",
  "gettingReady",
  "youDidWell",
  "resultSaved",
  "resultHint",
  "adaptiveEasier",
  "adaptiveHarder",
];

export const PREFETCH_KEYS: MessageKey[] = [...PREFETCH_SOON_KEYS, ...PREFETCH_LATER_KEYS];

type CompanionVoiceValue = {
  voiceEnabled: boolean;
  setVoiceEnabled: (on: boolean) => void;
  slowVoice: boolean;
  setSlowVoice: (on: boolean) => void;
  isSpeaking: boolean;
  isListening: boolean;
  speechAvailable: boolean;
  listenAvailable: boolean;
  bhashiniAvailable: boolean;
  speakKey: (key: MessageKey) => void;
  speakText: (text: string) => void;
  stopSpeaking: () => void;
  stopListening: () => void;
  listenOnce: () => Promise<string | null>;
};

const CompanionVoiceContext = createContext<CompanionVoiceValue | null>(null);

function readVoiceEnabled(): boolean {
  const stored = window.localStorage.getItem(voiceKey);
  return stored !== "off";
}

function readSlowVoice(): boolean {
  return window.localStorage.getItem(rateKey) === "slow";
}

function raceClip(text: string, graceMs: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    let done = false;
    const timer = window.setTimeout(() => {
      if (!done) {
        done = true;
        resolve(null);
      }
    }, graceMs);
    void fetchAssameseClip(text).then((blob) => {
      if (!done) {
        done = true;
        window.clearTimeout(timer);
        resolve(blob);
      }
    });
  });
}

export function CompanionVoiceProvider({ children }: { children: ReactNode }) {
  const { language, tx } = useI18n();
  const [voiceEnabled, setVoiceEnabledState] = useState(readVoiceEnabled);
  const [slowVoice, setSlowVoiceState] = useState(readSlowVoice);
  const [bhashiniAvailable, setBhashiniAvailable] = useState(false);
  const [bhashiniSpeaking, setBhashiniSpeaking] = useState(false);
  const {
    speak,
    cancel: cancelWebSpeech,
    isSpeaking: webSpeaking,
    isAvailable: speechAvailable,
  } = useSpeech(voiceEnabled);
  const { listen, stop: stopListen, isListening, isAvailable: listenAvailable } = useListening(voiceEnabled);

  const voiceEnabledRef = useRef(voiceEnabled);
  const slowRef = useRef(slowVoice);
  const languageRef = useRef(language);
  const bhashiniRef = useRef(bhashiniAvailable);
  const speakSeq = useRef(0);
  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled;
  }, [voiceEnabled]);
  useEffect(() => {
    slowRef.current = slowVoice;
  }, [slowVoice]);
  useEffect(() => {
    languageRef.current = language;
  }, [language]);
  useEffect(() => {
    bhashiniRef.current = bhashiniAvailable;
  }, [bhashiniAvailable]);

  // Availability probe: TTL'd inside checkBhashiniTts, re-run when we come back online.
  useEffect(() => {
    let cancelled = false;
    const run = (force: boolean) => {
      void checkBhashiniTts(force).then((ok) => {
        if (!cancelled) {
          setBhashiniAvailable(ok);
        }
      });
    };
    run(false);
    const onOnline = () => run(true);
    const onOffline = () => setBhashiniAvailable(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      cancelled = true;
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  // Prefetch after splash only. Soon = login/home; later = games, on idle.
  // Uses `t("as")` (not `tx`) so text-size changes do not restart the queue.
  useEffect(() => {
    if (language !== "as" || !navigator.onLine) {
      return;
    }
    let cancelled = false;
    let idleHandle: number | undefined;
    let laterTimer: number | undefined;
    const idleWindow = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    const runLater = () => {
      if (cancelled) {
        return;
      }
      void prefetchAssamesePrompts(PREFETCH_LATER_KEYS.map((key) => t("as", key)));
    };

    const run = async (forceProbe: boolean) => {
      const ok = await checkBhashiniTts(forceProbe);
      if (cancelled || !ok) {
        return;
      }
      setBhashiniAvailable(true);
      await prefetchAssamesePrompts(PREFETCH_SOON_KEYS.map((key) => t("as", key)));
      if (cancelled) {
        return;
      }
      if (idleWindow.requestIdleCallback) {
        idleHandle = idleWindow.requestIdleCallback(runLater, { timeout: 8000 });
      } else {
        laterTimer = window.setTimeout(runLater, 2500);
      }
    };

    const stopWaiting = whenSplashComplete(() => {
      void run(false);
    });
    const onOnline = () => {
      void run(true);
    };
    window.addEventListener("online", onOnline);
    return () => {
      cancelled = true;
      stopWaiting();
      window.removeEventListener("online", onOnline);
      if (idleHandle !== undefined) {
        idleWindow.cancelIdleCallback?.(idleHandle);
      }
      if (laterTimer !== undefined) {
        window.clearTimeout(laterTimer);
      }
    };
  }, [language]);

  const cancel = useCallback(() => {
    speakSeq.current += 1;
    stopBhashini();
    setBhashiniSpeaking(false);
    cancelWebSpeech();
  }, [cancelWebSpeech]);

  const stopListening = useCallback(() => {
    stopListen();
  }, [stopListen]);

  useEffect(() => () => stopBhashini(), []);

  const speakHybrid = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!voiceEnabledRef.current || !trimmed) {
        return;
      }
      cancel();
      const seq = speakSeq.current;
      const lang = languageRef.current;
      const rate = slowRef.current ? SLOW_RATE : NORMAL_RATE;

      if (lang === "as") {
        let clip = await getCachedAssameseClip(trimmed);
        if (!clip && navigator.onLine && !isBhashiniKnownDown()) {
          clip = await raceClip(trimmed, ASSAMESE_MISS_GRACE_MS);
        }
        if (seq !== speakSeq.current) {
          return; // superseded while we were fetching
        }
        if (clip) {
          await playBhashiniBlob(clip, {
            rate: slowRef.current ? 0.88 : 1,
            onStart: () => {
              if (seq === speakSeq.current) {
                setBhashiniSpeaking(true);
              }
            },
            onEnd: () => setBhashiniSpeaking(false),
          });
          return;
        }
        // Miss or timeout: stay silent. English Web Speech turns Assamese into gibberish.
        if (navigator.onLine) {
          warmAssameseClip(trimmed);
        }
        if (!isBhashiniCurrentlyAvailable()) {
          setBhashiniAvailable(false);
          bhashiniRef.current = false;
        }
        return;
      }
      await speak(trimmed, { language: lang, rate });
    },
    [cancel, speak],
  );

  const setVoiceEnabled = useCallback(
    (on: boolean) => {
      window.localStorage.setItem(voiceKey, on ? "on" : "off");
      setVoiceEnabledState(on);
      if (!on) {
        cancel();
      }
    },
    [cancel],
  );

  const setSlowVoice = useCallback((on: boolean) => {
    window.localStorage.setItem(rateKey, on ? "slow" : "normal");
    setSlowVoiceState(on);
  }, []);

  const speakText = useCallback(
    (text: string) => {
      if (!voiceEnabledRef.current) {
        return;
      }
      void speakHybrid(text);
    },
    [speakHybrid],
  );

  const speakKey = useCallback(
    (key: MessageKey) => {
      speakText(tx(key));
    },
    [speakText, tx],
  );

  const listenOnce = useCallback(async () => {
    if (!voiceEnabledRef.current) {
      return null;
    }
    cancel();
    const result = await listen(languageRef.current);
    return result?.transcript ?? null;
  }, [cancel, listen]);

  const isSpeaking = webSpeaking || bhashiniSpeaking;

  const value = useMemo<CompanionVoiceValue>(
    () => ({
      voiceEnabled,
      setVoiceEnabled,
      slowVoice,
      setSlowVoice,
      isSpeaking,
      isListening,
      speechAvailable,
      listenAvailable,
      bhashiniAvailable,
      speakKey,
      speakText,
      stopSpeaking: cancel,
      stopListening,
      listenOnce,
    }),
    [
      voiceEnabled,
      setVoiceEnabled,
      slowVoice,
      setSlowVoice,
      isSpeaking,
      isListening,
      speechAvailable,
      listenAvailable,
      bhashiniAvailable,
      speakKey,
      speakText,
      cancel,
      stopListening,
      listenOnce,
    ],
  );

  return (
    <CompanionVoiceContext.Provider value={value}>{children}</CompanionVoiceContext.Provider>
  );
}

export function useCompanionVoice(): CompanionVoiceValue {
  const context = useContext(CompanionVoiceContext);
  if (!context) {
    throw new Error("CompanionVoiceProvider is missing");
  }
  return context;
}

/** Speaks a prompt once when the screen mounts (respects voice toggle). */
export function useSpeakOnMount(key: MessageKey, delayMs = 600) {
  const { voiceEnabled, speakKey } = useCompanionVoice();
  const spokeRef = useRef(false);

  useEffect(() => {
    spokeRef.current = false;
  }, [key]);

  useEffect(() => {
    if (!voiceEnabled) {
      return undefined;
    }
    if (spokeRef.current) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      spokeRef.current = true;
      speakKey(key);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs, key, speakKey, voiceEnabled]);
}

/**
 * Speaks once per browser tab session for a stable id (stops Home/Splash spam).
 * Does not re-speak on remounts or language flicker within the same session.
 */
export function useSpeakOncePerSession(id: string, text: string, delayMs = 400) {
  const { voiceEnabled, speakText, stopSpeaking } = useCompanionVoice();
  const speakTextRef = useRef(speakText);
  const stopSpeakingRef = useRef(stopSpeaking);
  speakTextRef.current = speakText;
  stopSpeakingRef.current = stopSpeaking;

  useEffect(() => {
    if (!voiceEnabled || !text.trim()) {
      return undefined;
    }
    const storageKey = `smriti.spoke.${id}`;
    if (window.sessionStorage.getItem(storageKey) === "1") {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      window.sessionStorage.setItem(storageKey, "1");
      speakTextRef.current(text);
    }, delayMs);
    return () => {
      window.clearTimeout(timer);
      stopSpeakingRef.current();
    };
  }, [delayMs, id, text, voiceEnabled]);
}

/** Speaks when visible instruction/nudge text changes (pair found, gentle retry, etc.). */
export function useSpeakText(text: string, enabled = true, delayMs = 350) {
  const { voiceEnabled, speakText } = useCompanionVoice();
  const lastSpokenRef = useRef("");
  const speakTextRef = useRef(speakText);
  speakTextRef.current = speakText;

  useEffect(() => {
    if (!voiceEnabled || !enabled || !text.trim()) {
      return undefined;
    }
    if (lastSpokenRef.current === text) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      lastSpokenRef.current = text;
      speakTextRef.current(text);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs, enabled, text, voiceEnabled]);
}

/** Stops any speech when the screen unmounts (route change). */
export function useStopSpeechOnUnmount() {
  const { stopSpeaking } = useCompanionVoice();
  useEffect(() => () => stopSpeaking(), [stopSpeaking]);
}
