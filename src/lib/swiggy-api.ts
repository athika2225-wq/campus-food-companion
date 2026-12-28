// Browser-side calls to this app's own /api/swiggy routes. Tokens never reach this file.

export class ApiError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
  }
}

export async function api<T>(path: string, init?: { method: string; body?: unknown }): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/swiggy/${path}`, {
      method: init?.method,
      headers: init?.body ? { "Content-Type": "application/json" } : undefined,
      body: init?.body ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new ApiError("offline", "Could not reach the app server. Check your connection and try again.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || data === null) {
    throw new ApiError(data?.error?.code ?? "unavailable", data?.error?.message ?? "Something went wrong. Please try again.");
  }
  return data as T;
}
