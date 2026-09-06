import { readAccessToken as readStoredToken, readPairedFlag, readUserId } from "../lib/authStorage";

export const API_BASE = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000/api/v1";

export type ElderlyLoginOk = {
  ok: true;
  accessToken: string;
  userId?: string;
  offline: boolean;
};

export type ElderlyLoginFail = {
  ok: false;
  reason: "pin" | "phone" | "rejected" | "offline_unpaired" | "network" | "no_token";
  message: string;
};

export function loginFailMessageKey(
  reason: ElderlyLoginFail["reason"],
): "loginPinShort" | "loginPhoneInvalid" | "loginCannotReach" | "loginNoSession" | "pinRetry" {
  if (reason === "pin") {
    return "loginPinShort";
  }
  if (reason === "phone") {
    return "loginPhoneInvalid";
  }
  if (reason === "network") {
    return "loginCannotReach";
  }
  if (reason === "no_token") {
    return "loginNoSession";
  }
  return "pinRetry";
}

export type ElderlyLoginResult = ElderlyLoginOk | ElderlyLoginFail;

function normalizePhone(value: string): string {
  const digits = value.trim().replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits;
}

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

async function readApiMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: { message?: string } };
    if (body.error?.message) {
      return body.error.message;
    }
  } catch {
    // ignore
  }
  if (response.status === 429) {
    return "Too many attempts. Restart the API or wait 15 minutes.";
  }
  return "Phone or PIN is not correct.";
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
  if (normalizedPhone.length < 10) {
    return { ok: false, reason: "phone", message: "Enter a valid 10-digit phone number." };
  }
  try {
    const response = await fetch(`${API_BASE}/auth/user/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ phone: normalizedPhone, pin }),
    });
    if (!response.ok) {
      return { ok: false, reason: "rejected", message: await readApiMessage(response) };
    }
    const data: unknown = await response.json();
    const accessToken = parseAccessToken(data);
    if (!accessToken) {
      return { ok: false, reason: "no_token", message: "Server did not return a session token." };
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
      reason: "network",
      message: `Cannot reach API at ${API_BASE}. Is the backend running?`,
    };
  }
}
