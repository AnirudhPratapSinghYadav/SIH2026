/**
 * Persistent TTS clip cache.
 *
 * Bhashini Assamese TTS costs ~4 s per line, so every clip we have ever played is
 * kept in the Cache API keyed by sha1(lang + text). A small in-memory map sits in
 * front of it so the second play on the same screen is instant, and so the cache
 * still works on insecure origins (LAN IP over http) where `caches` and
 * `crypto.subtle` are unavailable.
 */

const CACHE_NAME = "smriti-tts-v1";
const KEY_ORIGIN = "https://tts.smriti.local/clip/";

const memory = new Map<string, Blob>();
const keyCache = new Map<string, string>();

function fnv1a(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0") + input.length.toString(16);
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function ttsKey(lang: string, text: string): Promise<string> {
  const raw = `${lang}\u0000${text.trim()}`;
  const hit = keyCache.get(raw);
  if (hit) {
    return hit;
  }
  let key: string;
  if (typeof crypto !== "undefined" && crypto.subtle && typeof TextEncoder !== "undefined") {
    try {
      const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(raw));
      key = toHex(digest);
    } catch {
      key = fnv1a(raw);
    }
  } else {
    key = fnv1a(raw);
  }
  keyCache.set(raw, key);
  return key;
}

function cacheStorage(): CacheStorage | null {
  if (typeof window === "undefined" || !("caches" in window)) {
    return null;
  }
  return window.caches;
}

async function openStore(): Promise<Cache | null> {
  const storage = cacheStorage();
  if (!storage) {
    return null;
  }
  try {
    return await storage.open(CACHE_NAME);
  } catch {
    return null;
  }
}

export async function readTtsClip(lang: string, text: string): Promise<Blob | null> {
  const key = await ttsKey(lang, text);
  const inMemory = memory.get(key);
  if (inMemory) {
    return inMemory;
  }
  const store = await openStore();
  if (!store) {
    return null;
  }
  try {
    const response = await store.match(KEY_ORIGIN + key);
    if (!response) {
      return null;
    }
    const blob = await response.blob();
    if (!blob.size) {
      return null;
    }
    memory.set(key, blob);
    return blob;
  } catch {
    return null;
  }
}

export async function writeTtsClip(lang: string, text: string, blob: Blob): Promise<void> {
  if (!blob.size) {
    return;
  }
  const key = await ttsKey(lang, text);
  memory.set(key, blob);
  const store = await openStore();
  if (!store) {
    return;
  }
  try {
    await store.put(
      KEY_ORIGIN + key,
      new Response(blob, {
        headers: {
          "Content-Type": blob.type || "audio/wav",
          "Content-Length": String(blob.size),
        },
      }),
    );
  } catch {
    // Quota or private-mode failure: memory copy still serves this session.
  }
}

export async function hasTtsClip(lang: string, text: string): Promise<boolean> {
  return (await readTtsClip(lang, text)) !== null;
}

export type ClipFetcher = (text: string) => Promise<Blob | null>;

/**
 * Warms the cache for a list of prompts. Runs with small concurrency so the
 * first screens (passed first) are ready before the user reaches them and the
 * API is never hammered. Skips anything already cached.
 */
export async function prefetchPrompts(
  lang: string,
  texts: string[],
  fetcher: ClipFetcher,
  concurrency = 2,
): Promise<void> {
  const unique = Array.from(new Set(texts.map((value) => value.trim()).filter(Boolean)));
  const queue = unique.slice();
  let failures = 0;

  async function worker() {
    while (queue.length > 0) {
      if (failures >= 2) {
        return;
      }
      const text = queue.shift();
      if (!text) {
        return;
      }
      try {
        if (await hasTtsClip(lang, text)) {
          continue;
        }
        if (typeof navigator !== "undefined" && !navigator.onLine) {
          return;
        }
        const blob = await fetcher(text);
        if (blob) {
          failures = 0;
          await writeTtsClip(lang, text, blob);
        } else {
          failures += 1;
        }
      } catch {
        failures += 1;
      }
    }
  }

  await Promise.all(Array.from({ length: Math.max(1, concurrency) }, () => worker()));
}

/** Test-only helper. */
export function clearTtsMemoryCache(): void {
  memory.clear();
  keyCache.clear();
}
