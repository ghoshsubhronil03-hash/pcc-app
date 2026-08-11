import { clearAuthToken, getAuthToken } from "../lib/authToken";

// Vite bakes VITE_-prefixed env vars in at BUILD time (this is a static site, not a server) —
// set VITE_API_URL in Render's static site settings before building for production; locally
// it falls back to the backend dev server.
const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000/api";

export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...options,
  });
  if (!res.ok) {
    // A 401 means our token is missing/expired/invalid — clear it and force back to the
    // Login screen via a reload, rather than leaving the app stuck in a half-authenticated
    // state. (Skip this for /auth/login itself — a wrong password is a normal 401, not an
    // expired-session one, and we don't want that to also wipe/reload anything.)
    if (res.status === 401 && !path.startsWith("/auth/login")) {
      clearAuthToken();
      window.location.reload();
    }
    // The backend sends { error: "..." } for handled failures (e.g. a duplicate quarter
    // label) — surface that message when present instead of just the raw status code.
    const body = await res.json().catch(() => null);
    throw new Error(body?.error ?? `${options?.method ?? "GET"} ${path} failed: ${res.status} ${res.statusText}`);
  }
  // A 204 No Content response (e.g. the bulk attendance route) has no body to parse.
  if (res.status === 204) {
    return undefined as T;
  }
  return res.json();
}
