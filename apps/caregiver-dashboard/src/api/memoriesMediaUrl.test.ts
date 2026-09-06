import { describe, expect, it } from "vitest";

import { apiFileOrigin, mediaUrl, resolveMemoryMediaUrl } from "./memories";

const API = "http://127.0.0.1:8000/api/v1";
const RENDER_API = "https://smriti-api.onrender.com/api/v1";

describe("mediaUrl", () => {
  it("strips /api/v1 so uploads hit the static mount", () => {
    expect(apiFileOrigin(API)).toBe("http://127.0.0.1:8000");
    expect(
      mediaUrl(
        "/uploads/memories/7c44d1a9-f59a-41ea-bd21-c8e43ffe07ff/demo-assam-gathering.jpg",
        API,
      ),
    ).toBe(
      "http://127.0.0.1:8000/uploads/memories/7c44d1a9-f59a-41ea-bd21-c8e43ffe07ff/demo-assam-gathering.jpg",
    );
  });

  it("resolves Vercel-relative /uploads against the Render API origin", () => {
    expect(apiFileOrigin(RENDER_API)).toBe("https://smriti-api.onrender.com");
    expect(mediaUrl("/uploads/memories/u/a.jpg", RENDER_API)).toBe(
      "https://smriti-api.onrender.com/uploads/memories/u/a.jpg",
    );
  });

  it("falls back to local API origin when VITE_API_URL is empty", () => {
    expect(mediaUrl("/uploads/memories/u/a.jpg", "")).toBe(
      "http://127.0.0.1:8000/uploads/memories/u/a.jpg",
    );
  });

  it("repairs a mistaken /api/v1/uploads prefix", () => {
    expect(
      mediaUrl("http://127.0.0.1:8000/api/v1/uploads/memories/u/a.jpg", API),
    ).toBe("http://127.0.0.1:8000/uploads/memories/u/a.jpg");
    expect(mediaUrl("/api/v1/uploads/memories/u/a.jpg", API)).toBe(
      "http://127.0.0.1:8000/uploads/memories/u/a.jpg",
    );
    expect(
      mediaUrl(
        "https://smriti-api.onrender.com/api/v1/uploads/memories/u/a.jpg",
        RENDER_API,
      ),
    ).toBe("https://smriti-api.onrender.com/uploads/memories/u/a.jpg");
  });

  it("leaves already-correct absolute upload URLs alone", () => {
    const url = "http://127.0.0.1:8000/uploads/memories/u/a.jpg";
    expect(mediaUrl(url, API)).toBe(url);
    expect(resolveMemoryMediaUrl(url, API)).toBe(url);
  });
});
