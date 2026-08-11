const STORAGE_KEY = "pcc_auth_token";

// Plain localStorage wrapper — the token now lives here instead of in an httpOnly cookie.
// Trade-off worth knowing: our own frontend JS can read this (unlike the old cookie), which
// is what makes header-based auth possible in the first place, but it also means an XSS bug
// would be able to steal it. Accepted trade-off for this app; the old cookie approach was
// silently failing on mobile browsers that block third-party cookies, which is worse.
export function getAuthToken(): string | null {
  return localStorage.getItem(STORAGE_KEY);
}

export function setAuthToken(token: string): void {
  localStorage.setItem(STORAGE_KEY, token);
}

export function clearAuthToken(): void {
  localStorage.removeItem(STORAGE_KEY);
}
