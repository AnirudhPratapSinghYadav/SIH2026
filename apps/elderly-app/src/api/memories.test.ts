import { afterEach, describe, expect, it, vi } from "vitest";

import { apiFileOrigin, resolveMediaUrl } from "./memories";

describe("resolveMediaUrl", () => {
  it("returns empty when the URL is missing", () => {
    expect(resolveMediaUrl("")).toBe("");
  });

  it("keeps an absolute upload URL on the API origin", () => {
    expect(resolveMediaUrl("https://smriti-api.onrender.com/uploads/family.jpg")).toBe(
      "https://smriti-api.onrender.com/uploads/family.jpg",
    );
  });

  it("strips a mistaken /api/v1 prefix from an absolute upload URL", () => {
    expect(resolveMediaUrl("https://smriti-api.onrender.com/api/v1/uploads/family.jpg")).toBe(
      "https://smriti-api.onrender.com/uploads/family.jpg",
    );
  });

  it("joins a relative /uploads path to the API origin, not Vercel", () => {
    const resolved = resolveMediaUrl("/uploads/memories/user-1/demo-family.jpg");
    expect(resolved.endsWith("/uploads/memories/user-1/demo-family.jpg")).toBe(true);
    expect(resolved.includes("/api/v1/uploads/")).toBe(false);
    expect(apiFileOrigin()).not.toContain("vercel.app");
  });

  it("joins /api/v1/uploads to the file origin without keeping /api/v1", () => {
    const resolved = resolveMediaUrl("/api/v1/uploads/family.jpg");
    expect(resolved.endsWith("/uploads/family.jpg")).toBe(true);
    expect(resolved.includes("/api/v1/uploads/")).toBe(false);
  });
});

describe("apiFileOrigin", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("drops a trailing /api/v1", () => {
    expect(apiFileOrigin().endsWith("/api/v1")).toBe(false);
  });
});
