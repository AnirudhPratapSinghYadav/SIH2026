import { cacheFamilyMemories, readCachedFamilyMemories } from "../db/memoryCache";
import { readAccessToken, readUserId } from "../lib/authStorage";
import { API_BASE } from "./auth";

export type ApiMemoryItem = {
  id: string;
  user_id: string;
  media_url: string;
  media_type: string;
  category: string;
  title: Record<string, string>;
  description: string | null;
  people_tagged: string[] | null;
  year: number | null;
  location: string | null;
  prompt_text: Record<string, string> | null;
  created_at: string;
};

export function apiFileOrigin(): string {
  return API_BASE.replace(/\/api\/v1\/?$/, "");
}

export function resolveMediaUrl(mediaUrl: string): string {
  if (!mediaUrl) {
    return "";
  }
  if (/^https?:\/\//i.test(mediaUrl)) {
    return mediaUrl.replace(/^(https?:\/\/[^/]+)\/api\/v1(\/uploads\/)/i, "$1$2");
  }
  const origin = apiFileOrigin();
  const normalized = mediaUrl.startsWith("/") ? mediaUrl : `/${mediaUrl}`;
  if (normalized.startsWith("/api/v1/uploads/")) {
    return `${origin}${normalized.slice("/api/v1".length)}`;
  }
  return `${origin}${normalized}`;
}

export async function loadFamilyMemories(): Promise<ApiMemoryItem[]> {
  const token = readAccessToken();
  const userId = readUserId();
  if (!userId) {
    return [];
  }
  if (!token || !navigator.onLine) {
    return readCachedFamilyMemories(userId);
  }
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch(
      `${API_BASE}/memory-items?user_id=${userId}&category=family`,
      { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" }, signal: controller.signal },
    );
    if (!response.ok) {
      return readCachedFamilyMemories(userId);
    }
    const items = (await response.json()) as ApiMemoryItem[];
    await cacheFamilyMemories(userId, items);
    return items;
  } catch {
    return readCachedFamilyMemories(userId);
  } finally {
    globalThis.clearTimeout(timer);
  }
}
