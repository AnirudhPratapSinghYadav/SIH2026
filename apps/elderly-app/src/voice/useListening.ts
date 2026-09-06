import { useCallback, useEffect, useRef, useState } from "react";

import type { Language } from "../i18n";

type SpeechRecognitionCtor = new () => SpeechRecognition;

/** Web Speech has no Assamese ASR — both UI languages use English India STT for MVP. */
const LISTEN_LANG: Record<Language, string> = {
  en: "en-IN",
  as: "en-IN",
};

function recognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") {
    return null;
  }
  const w = window as Window & {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export type ListenResult = {
  transcript: string;
  confidence: number;
};

export function useListening(enabled: boolean) {
  const [isListening, setIsListening] = useState(false);
  const [isAvailable] = useState(() => recognitionCtor() !== null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const enabledRef = useRef(enabled);
  const listenGen = useRef(0);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  useEffect(() => {
    const onHide = () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
      setIsListening(false);
    };
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      onHide();
    };
  }, []);

  const stop = useCallback(() => {
    try {
      recognitionRef.current?.abort();
    } catch {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
    }
    recognitionRef.current = null;
    setIsListening(false);
  }, []);

  useEffect(() => {
    if (!enabled) {
      stop();
    }
  }, [enabled, stop]);

  const listen = useCallback(
    (language: Language = "en", timeoutMs = 8000): Promise<ListenResult | null> => {
      if (!enabledRef.current || !isAvailable) {
        return Promise.resolve(null);
      }

      const Ctor = recognitionCtor();
      if (!Ctor) {
        return Promise.resolve(null);
      }

      listenGen.current += 1;
      const gen = listenGen.current;
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
      setIsListening(false);

      return new Promise((resolve) => {
        const recognition = new Ctor();
        recognitionRef.current = recognition;
        recognition.lang = LISTEN_LANG[language];
        recognition.interimResults = false;
        recognition.continuous = false;
        recognition.maxAlternatives = 3;

        let settled = false;
        const finish = (value: ListenResult | null) => {
          if (settled) {
            return;
          }
          settled = true;
          window.clearTimeout(timer);
          if (listenGen.current === gen) {
            setIsListening(false);
            if (recognitionRef.current === recognition) {
              recognitionRef.current = null;
            }
          }
          resolve(value);
        };

        const timer = window.setTimeout(() => {
          try {
            recognition.abort();
          } catch {
            try {
              recognition.stop();
            } catch {
              // ignore
            }
          }
          finish(null);
        }, timeoutMs);

        recognition.onstart = () => {
          if (listenGen.current === gen) {
            setIsListening(true);
          }
        };
        recognition.onresult = (event) => {
          const result = event.results[0];
          if (!result) {
            finish(null);
            return;
          }
          const said = Array.from({ length: result.length }, (_, index) => result[index]?.transcript?.trim() ?? "")
            .filter(Boolean)
            .join(" ");
          finish({
            transcript: said || result[0]?.transcript?.trim() || "",
            confidence: result[0]?.confidence ?? 0,
          });
        };
        recognition.onerror = () => finish(null);
        recognition.onend = () => {
          if (!settled) {
            finish(null);
          }
        };

        try {
          recognition.start();
        } catch {
          finish(null);
        }
      });
    },
    [isAvailable],
  );

  return { listen, stop, isListening, isAvailable };
}
