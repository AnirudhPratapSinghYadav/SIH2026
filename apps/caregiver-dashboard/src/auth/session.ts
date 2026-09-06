const API_BASE = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000/api/v1";

const ACCESS_KEY = "smriti.caregiver.access";
const FLAG_KEY = "smriti.caregiver";
const PATIENT_KEY = "smriti.caregiver.patient";

export function isCaregiverSignedIn(): boolean {
  return Boolean(getCaregiverToken());
}

export function getCaregiverToken(): string | null {
  return (
    window.sessionStorage.getItem(ACCESS_KEY) ?? window.localStorage.getItem(ACCESS_KEY)
  );
}

export function getSelectedPatientId(): string | null {
  return (
    window.sessionStorage.getItem(PATIENT_KEY) ?? window.localStorage.getItem(PATIENT_KEY)
  );
}

export function setSelectedPatientId(id: string): void {
  window.sessionStorage.setItem(PATIENT_KEY, id);
  window.localStorage.setItem(PATIENT_KEY, id);
}

export function signInCaregiver(accessToken: string): void {
  window.sessionStorage.setItem(FLAG_KEY, "1");
  window.localStorage.setItem(FLAG_KEY, "1");
  window.sessionStorage.setItem(ACCESS_KEY, accessToken);
  window.localStorage.setItem(ACCESS_KEY, accessToken);
}

export function signOutCaregiver(): void {
  for (const key of [FLAG_KEY, ACCESS_KEY, PATIENT_KEY]) {
    window.sessionStorage.removeItem(key);
    window.localStorage.removeItem(key);
  }
}

export { API_BASE };
