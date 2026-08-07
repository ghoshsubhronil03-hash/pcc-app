import { apiFetch } from "./httpClient";

export interface AuthStatus {
  isSetUp: boolean;
  isAuthenticated: boolean;
}

export async function getAuthStatus(): Promise<AuthStatus> {
  return apiFetch<AuthStatus>("/auth/status");
}

export async function setupPassword(password: string): Promise<void> {
  await apiFetch<void>("/auth/setup", {
    method: "POST",
    body: JSON.stringify({ password }),
  });
}

export async function login(password: string): Promise<void> {
  await apiFetch<void>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ password }),
  });
}

export async function logout(): Promise<void> {
  await apiFetch<void>("/auth/logout", { method: "POST" });
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await apiFetch<void>("/auth/password", {
    method: "PATCH",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}
