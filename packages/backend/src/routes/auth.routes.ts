import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { extractBearerToken, signToken, verifyToken } from "../lib/token.js";

const router = Router();

// GET /api/auth/status — lets the frontend tell apart three states on load:
// "no admin password set yet" vs "set, but not logged in" vs "logged in" (i.e. has a
// valid token already stored from a previous visit).
router.get("/status", async (req, res) => {
  const settings = await prisma.adminSettings.findUnique({ where: { id: 1 } });
  const isSetUp = Boolean(settings);

  const token = extractBearerToken(req.headers.authorization);
  const isAuthenticated = Boolean(token && verifyToken(token));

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
  res.status(201).json({ status: "ok", token: signToken() });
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

  res.json({ status: "ok", token: signToken() });
});

// POST /api/auth/logout — the token is stateless (no server-side session store), so
// "logging out" is really just the frontend deleting its stored token. This endpoint
// exists mainly for API symmetry / as a hook if we ever add server-side token revocation.
router.post("/logout", (_req, res) => {
  res.json({ status: "ok" });
});

// PATCH /api/auth/password  { currentPassword, newPassword } — requires a valid token.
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
