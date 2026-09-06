import { afterEach, describe, expect, it, vi } from "vitest";

import {
  checkBhashiniTts,
  isBhashiniKnownDown,
  markBhashiniUnavailable,
  peekBhashiniProbeForTests,
  PROBE_FAIL_TTL_MS,
  resetBhashiniProbeForTests,
} from "./bhashiniTts";

describe("Bhashini probe TTL", () => {
  afterEach(() => {
    resetBhashiniProbeForTests();
    vi.unstubAllGlobals();
  });

  it("uses a short TTL after a failed status probe", async () => {
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("offline blip");
      }),
    );

    expect(await checkBhashiniTts(true)).toBe(false);
    const probe = peekBhashiniProbeForTests();
    expect(probe?.value).toBe(false);
    expect(probe?.ttl).toBe(PROBE_FAIL_TTL_MS);
    expect(isBhashiniKnownDown()).toBe(true);
  });

  it("treats a 503 clip as down so the next speak does not wait on the network", () => {
    markBhashiniUnavailable();
    expect(isBhashiniKnownDown()).toBe(true);
    expect(peekBhashiniProbeForTests()?.ttl).toBe(PROBE_FAIL_TTL_MS);
  });
});
