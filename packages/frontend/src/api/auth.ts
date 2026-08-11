import { apiFetch } from "./httpClient";
import { clearAuthToken, setAuthToken } from "../lib/authToken";

export interface AuthStatus {
  isSetUp: boolean;
  isAuthenticated: boolean;
}

interface AuthResponse {
  status: "ok";
  token: string;
}

export async function getAuthStatus(): Promise<AuthStatus> {
  return apiFetch<AuthStatus>("/auth/status");
}

export async function setupPassword(password: string): Promise<void> {
  const { token } = await apiFetch<AuthResponse>("/auth/setup", {
    method: "POST",
    body: JSON.stringify({ password }),
  });
  setAuthToken(token);
}

export async function login(password: string): Promise<void> {
  const { token } = await apiFetch<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ password }),
  });
  setAuthToken(token);
}

export async function logout(): Promise<void> {
  await apiFetch<void>("/auth/logout", { method: "POST" });
  clearAuthToken();
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await apiFetch<void>("/auth/password", {
    method: "PATCH",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}
