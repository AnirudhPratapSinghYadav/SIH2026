import { API_BASE } from "../auth/session";

export type CaregiverLoginResult =
  | { ok: true; accessToken: string }
  | { ok: false; message: string };

function normalizeIdentity(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    return "";
  }
  if (trimmed.includes("@")) {
    return trimmed.toLowerCase();
  }
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits || trimmed;
}

function readAccessToken(data: unknown): string | undefined {
  if (typeof data !== "object" || data === null || !("access_token" in data)) {
    return undefined;
  }
  return typeof data.access_token === "string" ? data.access_token : undefined;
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
  if (response.status === 0) {
    return `Cannot reach API at ${API_BASE}.`;
  }
  return "Phone, email, or password is not correct.";
}

export async function caregiverLogin(
  phoneOrEmail: string,
  password: string,
): Promise<CaregiverLoginResult> {
  const identity = normalizeIdentity(phoneOrEmail);
  if (!identity || password.length < 8) {
    return { ok: false, message: "Enter phone/email and password (8+ characters)." };
  }
  try {
    const response = await fetch(`${API_BASE}/auth/caregiver/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ phone_or_email: identity, password }),
    });
    if (!response.ok) {
      return { ok: false, message: await readApiMessage(response) };
    }
    const data: unknown = await response.json();
    const accessToken = readAccessToken(data);
    if (!accessToken) {
      return { ok: false, message: "Server did not return a session token." };
    }
    return { ok: true, accessToken };
  } catch {
    return {
      ok: false,
      message: `Cannot reach API at ${API_BASE}. Is the backend running on port 8000?`,
    };
  }
}
