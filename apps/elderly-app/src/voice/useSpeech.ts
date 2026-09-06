import { useCallback, useEffect, useRef, useState } from "react";

import type { Language } from "../i18n";

/** Web Speech language tags — Assamese often falls back to English in browsers. */
const VOICE_LANG: Record<Language, string[]> = {
  en: ["en-IN", "en-US", "en-GB"],
  as: ["as-IN", "bn-IN", "hi-IN", "en-IN"],
};

export type SpeakOptions = {
  language?: Language;
  rate?: number;
  pitch?: number;
};

function synthAvailable(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/** Scripts a voice must understand to read Assamese text sensibly (Bengali script). */
const ASSAMESE_CAPABLE_PREFIXES = ["as", "bn", "hi"];

function pickVoice(langTags: string[], strictPrefixes?: string[]): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  for (const tag of langTags) {
    const exact = voices.find((voice) => voice.lang.toLowerCase() === tag.toLowerCase());
    if (exact) {
      return exact;
    }
  }
  for (const tag of langTags) {
    const prefix = tag.split("-")[0]?.toLowerCase();
    const partial = voices.find((voice) => voice.lang.toLowerCase().startsWith(prefix ?? ""));
    if (partial) {
      return partial;
    }
  }
  if (strictPrefixes) {
    const capable = voices.find((voice) =>
      strictPrefixes.some((prefix) => voice.lang.toLowerCase().startsWith(prefix)),
    );
    return capable ?? null;
  }
  return voices[0] ?? null;
}

/**
 * Whether Web Speech on this device can plausibly read the given language.
 * English always works; Assamese needs an as/bn/hi voice or it comes out as
 * gibberish — callers then wait for Bhashini instead of speaking nonsense.
 */
export function canWebSpeechSay(language: Language): boolean {
  if (!synthAvailable()) {
    return false;
  }
  if (language === "en") {
    return true;
  }
  const voices = window.speechSynthesis.getVoices();
  return voices.some((voice) =>
    ASSAMESE_CAPABLE_PREFIXES.some((prefix) => voice.lang.toLowerCase().startsWith(prefix)),
  );
}

export function useSpeech(enabled: boolean) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isAvailable] = useState(() => synthAvailable());
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null);
  const enabledRef = useRef(enabled);
  const genRef = useRef(0);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  useEffect(() => {
    if (!isAvailable) {
      return undefined;
    }
    const prime = () => {
      window.speechSynthesis.getVoices();
    };
    prime();
    window.speechSynthesis.addEventListener("voiceschanged", prime);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", prime);
      genRef.current += 1;
      window.speechSynthesis.cancel();
      utterRef.current = null;
      setIsSpeaking(false);
    };
  }, [isAvailable]);

  const cancel = useCallback(() => {
    if (!isAvailable) {
      return;
    }
    genRef.current += 1;
    window.speechSynthesis.cancel();
    utterRef.current = null;
    setIsSpeaking(false);
  }, [isAvailable]);

  useEffect(() => {
    if (!enabled) {
      cancel();
    }
  }, [cancel, enabled]);

  const speak = useCallback(
    (text: string, options: SpeakOptions = {}) => {
      if (!enabledRef.current || !isAvailable || !text.trim()) {
        return Promise.resolve(false);
      }

      cancel();
      const gen = genRef.current;

      return new Promise<boolean>((resolve) => {
        const utter = new SpeechSynthesisUtterance(text);
        const lang = options.language ?? "en";
        const tags = VOICE_LANG[lang];
        const voice = pickVoice(tags, lang === "as" ? ASSAMESE_CAPABLE_PREFIXES : undefined);
        if (lang === "as" && !voice) {
          // No voice on this device can read Bengali script: stay silent rather than babble.
          resolve(false);
          return;
        }
        utter.lang = voice?.lang ?? tags[0] ?? "en-IN";
        if (voice) {
          utter.voice = voice;
        }
        utter.rate = options.rate ?? 0.92;
        utter.pitch = options.pitch ?? 1.05;

        const finish = (ok: boolean) => {
          if (gen !== genRef.current) {
            resolve(false);
            return;
          }
          setIsSpeaking(false);
          utterRef.current = null;
          resolve(ok);
        };

        utter.onstart = () => {
          if (enabledRef.current && gen === genRef.current) {
            setIsSpeaking(true);
          }
        };
        utter.onend = () => finish(true);
        utter.onerror = () => finish(false);

        // Chrome: cancel() then speak() in the same tick can drop the new
        // utterance and leave the old one running — wait one frame.
        window.setTimeout(() => {
          if (gen !== genRef.current || !enabledRef.current) {
            resolve(false);
            return;
          }
          utterRef.current = utter;
          window.speechSynthesis.speak(utter);
        }, 50);
      });
    },
    [cancel, isAvailable],
  );

  return { speak, cancel, isSpeaking, isAvailable };
}

/** Documented fallback note for Assamese TTS in integrations doc. */
export const ASSAMESE_TTS_NOTE =
  "Web Speech may not ship an Assamese voice; we try as-IN then bn-IN/hi-IN, then en-IN.";
