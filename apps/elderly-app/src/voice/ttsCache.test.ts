import { afterEach, describe, expect, it, vi } from "vitest";

import { clearTtsMemoryCache, prefetchPrompts, readTtsClip, writeTtsClip } from "./ttsCache";

describe("prefetchPrompts", () => {
  afterEach(() => {
    clearTtsMemoryCache();
  });

  it("skips texts already in the memory cache", async () => {
    const fetcher = vi.fn(async () => new Blob(["wav"], { type: "audio/wav" }));
    await writeTtsClip("as", "already", new Blob(["cached"], { type: "audio/wav" }));
    await prefetchPrompts("as", ["already", "already"], fetcher, 1);
    expect(fetcher).not.toHaveBeenCalled();
    expect(await readTtsClip("as", "already")).toBeTruthy();
  });

  it("stops after two consecutive network misses so a dead pipeline does not hang", async () => {
    const fetcher = vi.fn(async () => null);
    await prefetchPrompts("as", ["a", "b", "c", "d"], fetcher, 1);
    expect(fetcher.mock.calls.length).toBeLessThanOrEqual(2);
  });
});
