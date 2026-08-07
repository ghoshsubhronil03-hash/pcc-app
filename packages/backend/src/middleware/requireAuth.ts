import jwt from "jsonwebtoken";
import type { NextFunction, Request, Response } from "express";

const JWT_SECRET = process.env.JWT_SECRET!;

// Runs before every protected route. Reads the signed session cookie set by /api/auth/login,
// verifies it hasn't been tampered with or expired, and either lets the request through
// (next()) or stops it here with a 401 — the route handler never even runs otherwise.
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.session;
  if (!token) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  try {
    jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Session expired or invalid" });
  }
}
