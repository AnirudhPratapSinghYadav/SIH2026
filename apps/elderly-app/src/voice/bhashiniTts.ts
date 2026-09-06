import { API_BASE } from "../api/auth";
import { prefetchPrompts, readTtsClip, writeTtsClip } from "./ttsCache";

const LANG = "as";
const PROBE_TTL_MS = 60_000;

type Probe = { value: boolean; at: number };

let probe: Probe | null = null;
let probeInFlight: Promise<boolean> | null = null;
const inflight = new Map<string, Promise<Blob | null>>();

let currentAudio: HTMLAudioElement | null = null;
let currentUrl: string | null = null;

if (typeof window !== "undefined") {
  // A stale "offline" probe must never survive connectivity returning.
  window.addEventListener("online", () => {
    probe = null;
  });
  window.addEventListener("offline", () => {
    probe = { value: false, at: Date.now() };
  });
}

export async function checkBhashiniTts(force = false): Promise<boolean> {
  if (!force && probe && Date.now() - probe.at < PROBE_TTL_MS) {
    return probe.value;
  }
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    probe = { value: false, at: Date.now() };
    return false;
  }
  if (probeInFlight) {
    return probeInFlight;
  }
  probeInFlight = (async () => {
    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 4000);
      const response = await fetch(`${API_BASE}/voice/status`, { signal: controller.signal });
      window.clearTimeout(timer);
      if (!response.ok) {
        probe = { value: false, at: Date.now() };
        return false;
      }
      const body = (await response.json()) as { bhashini_assamese_tts?: boolean };
      const value = Boolean(body.bhashini_assamese_tts);
      probe = { value, at: Date.now() };
      return value;
    } catch {
      // Short TTL on failure so a flaky start is retried soon.
      probe = { value: false, at: Date.now() - PROBE_TTL_MS + 10_000 };
      return false;
    } finally {
      probeInFlight = null;
    }
  })();
  return probeInFlight;
}

async function fetchClipFromNetwork(text: string): Promise<Blob | null> {
  try {
    const response = await fetch(`${API_BASE}/voice/assamese-tts`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "audio/wav" },
      body: JSON.stringify({ text }),
    });
    if (!response.ok) {
      return null;
    }
    const blob = await response.blob();
    return blob.size ? blob : null;
  } catch {
    return null;
  }
}

/** Cache-first clip lookup. On a miss this hits the network once (deduped) and stores the result. */
export async function fetchAssameseClip(text: string): Promise<Blob | null> {
  const trimmed = text.trim();
  if (!trimmed) {
    return null;
  }
  const cached = await readTtsClip(LANG, trimmed);
  if (cached) {
    return cached;
  }
  const pending = inflight.get(trimmed);
  if (pending) {
    return pending;
  }
  const task = (async () => {
    try {
      const blob = await fetchClipFromNetwork(trimmed);
      if (blob) {
        await writeTtsClip(LANG, trimmed, blob);
      }
      return blob;
    } finally {
      inflight.delete(trimmed);
    }
  })();
  inflight.set(trimmed, task);
  return task;
}

export function getCachedAssameseClip(text: string): Promise<Blob | null> {
  return readTtsClip(LANG, text.trim());
}

/** Fire-and-forget: make sure a clip is cached for next time. */
export function warmAssameseClip(text: string): void {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return;
  }
  void fetchAssameseClip(text);
}

export function prefetchAssamesePrompts(texts: string[]): Promise<void> {
  return prefetchPrompts(LANG, texts, fetchClipFromNetwork, 2);
}

/**
 * Actually halts playback: pause + rewind + release the object URL. Tracking
 * state alone would leave the previous line talking over the new one.
 */
export function stopBhashini(): void {
  const audio = currentAudio;
  currentAudio = null;
  if (audio) {
    try {
      audio.onended = null;
      audio.onerror = null;
      audio.onpause = null;
      audio.onplaying = null;
      audio.pause();
      audio.currentTime = 0;
      audio.removeAttribute("src");
      audio.load();
    } catch {
      // ignore
    }
  }
  if (currentUrl) {
    URL.revokeObjectURL(currentUrl);
    currentUrl = null;
  }
}

export type PlayOptions = {
  rate?: number;
  onStart?: () => void;
  onEnd?: () => void;
};

/** Plays a WAV blob. Resolves true when the clip finished, false when it was stopped or failed. */
export function playBhashiniBlob(blob: Blob, options: PlayOptions = {}): Promise<boolean> {
  stopBhashini();
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  currentAudio = audio;
  currentUrl = url;

  const rate = options.rate ?? 1;
  audio.playbackRate = Math.max(0.5, Math.min(1.5, rate));
  const withPitch = audio as HTMLAudioElement & { preservesPitch?: boolean };
  if ("preservesPitch" in withPitch) {
    withPitch.preservesPitch = true;
  }

  return new Promise<boolean>((resolve) => {
    let started = false;
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) {
        return;
      }
      settled = true;
      if (started) {
        options.onEnd?.();
      }
      if (currentAudio === audio) {
        currentAudio = null;
        currentUrl = null;
      }
      URL.revokeObjectURL(url);
      resolve(ok);
    };
    audio.onplaying = () => {
      if (!started) {
        started = true;
        options.onStart?.();
      }
    };
    audio.onended = () => finish(true);
    audio.onerror = () => finish(false);
    audio.onpause = () => {
      // pause() from stopBhashini, or the OS pausing media
      if (!audio.ended) {
        finish(false);
      }
    };
    audio.play().catch(() => finish(false));
  });
}

/** Convenience wrapper kept for callers that only need "say this if you can". */
export async function speakAssameseViaBhashini(text: string, options: PlayOptions = {}): Promise<boolean> {
  const blob = await fetchAssameseClip(text);
  if (!blob) {
    return false;
  }
  return playBhashiniBlob(blob, options);
}
