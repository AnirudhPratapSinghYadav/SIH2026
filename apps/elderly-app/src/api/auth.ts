import { readAccessToken as readStoredToken, readPairedFlag, readUserId } from "../lib/authStorage";
import { readApiError } from "../lib/apiErrors";
import { normalizePhone } from "../lib/phone";

export const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8000/api/v1";

export type ElderlyLoginOk = {
  ok: true;
  accessToken: string;
  userId?: string;
  offline: boolean;
};

export type ElderlyLoginFail = {
  ok: false;
  reason: "pin" | "rejected" | "offline_unpaired";
  message?: string;
};

export type ElderlyLoginResult = ElderlyLoginOk | ElderlyLoginFail;

function parseAccessToken(data: unknown): string | undefined {
  if (typeof data !== "object" || data === null) {
    return undefined;
  }
  if (!("access_token" in data)) {
    return undefined;
  }
  const token = data.access_token;
  return typeof token === "string" ? token : undefined;
}

async function readUserIdFromMe(token: string): Promise<string | undefined> {
  try {
    const response = await fetch(`${API_BASE}/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      return undefined;
    }
    const data: unknown = await response.json();
    if (typeof data === "object" && data !== null && "id" in data && typeof data.id === "string") {
      return data.id;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export async function elderlyLogin(phone: string, pin: string): Promise<ElderlyLoginResult> {
  if (pin.length !== 4) {
    return { ok: false, reason: "pin", message: "PIN must be four digits." };
  }
  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone || normalizedPhone.length < 10) {
    return { ok: false, reason: "pin", message: "Enter a valid 10-digit phone number." };
  }
  try {
    const response = await fetch(`${API_BASE}/auth/user/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: normalizedPhone, pin }),
    });
    if (!response.ok) {
      return { ok: false, reason: "rejected", message: await readApiError(response) };
    }
    const data: unknown = await response.json();
    const accessToken = parseAccessToken(data);
    if (!accessToken) {
      return { ok: false, reason: "rejected", message: "Server did not return a session token." };
    }
    const userId = await readUserIdFromMe(accessToken);
    return { ok: true, accessToken, userId, offline: false };
  } catch {
    const storedUser = readUserId();
    const storedToken = readStoredToken();
    if (readPairedFlag() && storedUser && storedToken) {
      return { ok: true, accessToken: storedToken, userId: storedUser, offline: true };
    }
    return {
      ok: false,
      reason: "offline_unpaired",
      message: "You are offline and this device is not paired yet. Connect to Wi‑Fi first.",
    };
  }
}
