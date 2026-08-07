import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

const JWT_SECRET = process.env.JWT_SECRET!;
const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const isProduction = process.env.NODE_ENV === "production";

function setSessionCookie(res: import("express").Response) {
  const token = jwt.sign({ admin: true }, JWT_SECRET, { expiresIn: "7d" });
  res.cookie("session", token, {
    httpOnly: true, // not readable by frontend JS at all — the whole point, mitigates XSS cookie theft
    // Locally, frontend/backend are same-site (both "localhost", different ports), so
    // SameSite=Lax + no Secure works over plain http. In production the frontend and
    // backend will likely be on different subdomains (e.g. pcc-frontend.onrender.com vs
    // pcc-backend.onrender.com) — browsers can treat those as different *sites*, which
    // requires SameSite=None, and SameSite=None is only honored by browsers when Secure
    // is also set (which needs real HTTPS, which Render provides automatically).
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    maxAge: SESSION_MAX_AGE_MS,
  });
}

// GET /api/auth/status — lets the frontend tell apart three states on load:
// "no admin password set yet" vs "set, but not logged in" vs "logged in".
router.get("/status", async (req, res) => {
  const settings = await prisma.adminSettings.findUnique({ where: { id: 1 } });
  const isSetUp = Boolean(settings);

  let isAuthenticated = false;
  const token = req.cookies?.session;
  if (token) {
    try {
      jwt.verify(token, JWT_SECRET);
      isAuthenticated = true;
    } catch {
      // expired/invalid cookie — treat as logged out, not an error
    }
  }

  res.json({ isSetUp, isAuthenticated });
});

// POST /api/auth/setup  { password } — one-time bootstrap. Only works while no
// AdminSettings row exists yet, so it can't be used to silently reset the password later.
router.post("/setup", async (req, res) => {
  const existing = await prisma.adminSettings.findUnique({ where: { id: 1 } });
  if (existing) {
    res.status(403).json({ error: "An admin password has already been set." });
    return;
  }

  const { password } = req.body;
  if (!password || password.length < 4) {
    res.status(400).json({ error: "Password must be at least 4 characters." });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.adminSettings.create({ data: { id: 1, passwordHash } });
  setSessionCookie(res);
  res.status(201).json({ status: "ok" });
});

// POST /api/auth/login  { password }
router.post("/login", async (req, res) => {
  const settings = await prisma.adminSettings.findUnique({ where: { id: 1 } });
  if (!settings) {
    res.status(400).json({ error: "No admin password has been set up yet." });
    return;
  }

  const { password } = req.body;
  const valid = await bcrypt.compare(password ?? "", settings.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Incorrect password." });
    return;
  }

  setSessionCookie(res);
  res.json({ status: "ok" });
});

// POST /api/auth/logout
router.post("/logout", (_req, res) => {
  res.clearCookie("session");
  res.json({ status: "ok" });
});

// PATCH /api/auth/password  { currentPassword, newPassword } — requires an existing session.
router.patch("/password", requireAuth, async (req, res) => {
  const settings = await prisma.adminSettings.findUnique({ where: { id: 1 } });
  if (!settings) {
    res.status(400).json({ error: "No admin password has been set up yet." });
    return;
  }

  const { currentPassword, newPassword } = req.body;
  const valid = await bcrypt.compare(currentPassword ?? "", settings.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Current password is incorrect." });
    return;
  }
  if (!newPassword || newPassword.length < 4) {
    res.status(400).json({ error: "New password must be at least 4 characters." });
    return;
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.adminSettings.update({ where: { id: 1 }, data: { passwordHash } });
  res.json({ status: "ok" });
});

export default router;
