import type { NextFunction, Request, Response } from "express";
import { extractBearerToken, verifyToken } from "../lib/token.js";

// Runs before every protected route. Reads the token from the Authorization header (sent
// by the frontend on every request — see api/httpClient.ts), verifies it hasn't been
// tampered with or expired, and either lets the request through (next()) or stops it here
// with a 401 — the route handler never even runs otherwise.
//
// This used to read a session cookie instead. Switched to a header because a cookie set by
// pcc-backend.onrender.com while browsing pcc-frontend.onrender.com is a *third-party*
// cookie from the browser's perspective — exactly the category mobile Safari and, increasingly,
// mobile Chrome block by default for privacy reasons, regardless of SameSite/Secure settings.
// A header the frontend attaches itself isn't subject to any cookie policy at all.
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = extractBearerToken(req.headers.authorization);
  if (!token || !verifyToken(token)) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  next();
}
