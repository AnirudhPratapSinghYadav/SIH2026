export type ApiErrorBody = {
  error?: { code?: string; message?: string };
};

export async function readApiError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as ApiErrorBody;
    const message = body.error?.message;
    if (message) {
      return message;
    }
  } catch {
    // ignore
  }
  if (response.status === 429) {
    return "Too many attempts. Wait 15 minutes or restart the backend.";
  }
  if (response.status === 401 || response.status === 403) {
    return "Phone or PIN is not correct.";
  }
  return "Could not reach the server. Check the API is running on port 8000.";
}
