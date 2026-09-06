import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useCompanionVoice } from "../voice/CompanionVoice";

type Command = { to: string; words: string[] };

/**
 * Simple keyword router for Home. STT is English-only on Web Speech, so we
 * match English words plus common transliterations of the Assamese ones.
 */
const COMMANDS: Command[] = [
  { to: "/games", words: ["game", "games", "play", "khel", "khela", "kheli", "xel", "xhel"] },
  {
    to: "/reminders",
    words: ["reminder", "reminders", "medicine", "remind", "smarak", "smarok", "xarok", "osud", "ousud", "dawai", "dawa"],
  },
  { to: "/memories", words: ["memory", "memories", "photo", "photos", "picture", "smriti", "smrity", "family", "foto"] },
  { to: "/settings", words: ["setting", "settings", "language", "voice", "seting", "settiing"] },
];

export function matchVoiceCommand(transcript: string): string | null {
  const said = transcript.toLowerCase();
  for (const command of COMMANDS) {
    if (command.words.some((word) => said.includes(word))) {
      return command.to;
    }
  }
  return null;
}

export function useVoiceCommands() {
  const navigate = useNavigate();
  const { listenOnce, listenAvailable, voiceEnabled, isListening, stopListening } = useCompanionVoice();
  const [lastResult, setLastResult] = useState<"ok" | "miss" | null>(null);

  const listen = useCallback(async () => {
    setLastResult(null);
    const said = await listenOnce();
    const to = said ? matchVoiceCommand(said) : null;
    if (to) {
      setLastResult("ok");
      navigate(to);
      return true;
    }
    setLastResult("miss");
    return false;
  }, [listenOnce, navigate]);

  return {
    available: listenAvailable && voiceEnabled,
    isListening,
    lastResult,
    listen,
    stop: stopListening,
  };
}
