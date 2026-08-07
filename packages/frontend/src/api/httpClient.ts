// Vite bakes VITE_-prefixed env vars in at BUILD time (this is a static site, not a server) —
// set VITE_API_URL in Render's static site settings before building for production; locally
// it falls back to the backend dev server.
const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000/api";

export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    credentials: "include", // send/accept the session cookie on cross-origin requests to :4000
    ...options,
  });
  if (!res.ok) {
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
