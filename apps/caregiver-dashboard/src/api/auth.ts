import { API_BASE } from "../auth/session";

export type CaregiverLoginResult =
  | { ok: true; offline: false; accessToken: string }
  | { ok: false; message: string };

function normalizeIdentity(value: string): string {
  const trimmed = value.trim();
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

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: { message?: string } };
    if (body.error?.message) {
      return body.error.message;
    }
  } catch {
    // ignore
  }
  if (response.status === 429) {
    return "Too many attempts. Wait 15 minutes or restart the backend server.";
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
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone_or_email: identity, password }),
    });
    if (!response.ok) {
      return { ok: false, message: await readErrorMessage(response) };
    }
    const data: unknown = await response.json();
    const accessToken =
      typeof data === "object" && data !== null && "access_token" in data
        ? (data as { access_token?: string }).access_token
        : undefined;
    if (!accessToken) {
      return { ok: false, message: "Server did not return a session token." };
    }
    return { ok: true, offline: false, accessToken };
  } catch {
    return {
      ok: false,
      message:
        "Cannot reach the API at " +
        API_BASE +
        ". Start the backend on port 8000 and check VITE_API_URL in .env.",
    };
  }
}
