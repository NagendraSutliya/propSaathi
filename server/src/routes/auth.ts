import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import {
  type AuthedRequest,
  clearSessionCookie,
  extractTokenFromRequest,
  hashPassword,
  requireAuth,
  setSessionCookie,
  verifyPassword,
  verifySessionToken,
} from "../services/auth.js";

export const authRouter = Router();

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(6).max(100),
  phone: z.string().min(8).max(20),
  whatsapp: z.string().min(8).max(20).optional(),
  agencyName: z.string().min(2).max(100),
  city: z.string().min(2).max(60).default("Jaipur"),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

authRouter.post("/register", async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  const { name, email, password, phone, whatsapp, agencyName, city } =
    parsed.data;

  const existing = await prisma.agent.findUnique({
    where: { email: email.toLowerCase() },
  });
  if (existing) {
    return res.status(409).json({ error: "Email already registered" });
  }

  const agent = await prisma.agent.create({
    data: {
      name: name.trim(),
      email: email.toLowerCase(),
      passwordHash: hashPassword(password),
      phone: phone.trim(),
      whatsapp: (whatsapp || phone).trim(),
      agencyName: agencyName.trim(),
      city: city.trim(),
      avatarInitials: makeInitials(name),
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      whatsapp: true,
      agencyName: true,
      city: true,
      avatarInitials: true,
    },
  });

  const token = setSessionCookie(res, agent.id);
  return res.status(201).json({ agent, token });
});

authRouter.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid email or password format" });
  }
  const { email, password } = parsed.data;
  const agent = await prisma.agent.findUnique({
    where: { email: email.toLowerCase() },
  });
  if (!agent || !verifyPassword(password, agent.passwordHash)) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  const token = setSessionCookie(res, agent.id);
  return res.json({
    agent: {
      id: agent.id,
      name: agent.name,
      email: agent.email,
      phone: agent.phone,
      whatsapp: agent.whatsapp,
      agencyName: agent.agencyName,
      city: agent.city,
      avatarInitials: agent.avatarInitials,
    },
    token,
  });
});

authRouter.post("/logout", (_req, res) => {
  clearSessionCookie(res);
  return res.json({ ok: true });
});

authRouter.get("/session", async (req, res) => {
  const token = extractTokenFromRequest(req);
  const verified = token ? verifySessionToken(token) : null;
  if (!verified) {
    return res.json({ agent: null });
  }
  const agent = await prisma.agent.findUnique({
    where: { id: verified.agentId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      whatsapp: true,
      agencyName: true,
      city: true,
      avatarInitials: true,
    },
  });
  return res.json({ agent: agent ?? null });
});

authRouter.get("/me", requireAuth, async (req: AuthedRequest, res) => {
  const agent = await prisma.agent.findUnique({
    where: { id: req.agentId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      whatsapp: true,
      agencyName: true,
      city: true,
      avatarInitials: true,
    },
  });
  if (!agent) {
    return res.status(404).json({ error: "Agent not found" });
  }
  return res.json({ agent });
});

authRouter.get("/agents", requireAuth, async (req: AuthedRequest, res) => {
  const agents = await prisma.agent.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      agencyName: true,
      city: true,
      avatarInitials: true,
    },
    orderBy: { name: "asc" },
  });
  return res.json({
    agents,
    currentAgentId: req.agentId,
  });
});

/**
 * Convenience endpoint for local testing/demo switching between seeded agents
 * (Raj Mehta, Anita Shah, Vikram Rathore) when testing A -> B -> Customer flows.
 */
authRouter.post("/demo-switch", async (req, res) => {
  const agentId = typeof req.body?.agentId === "string" ? req.body.agentId : "";
  if (!agentId) {
    return res.status(400).json({ error: "agentId is required" });
  }
  const agent = await prisma.agent.findUnique({
    where: { id: agentId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      whatsapp: true,
      agencyName: true,
      city: true,
      avatarInitials: true,
    },
  });
  if (!agent) {
    return res.status(404).json({ error: "Agent not found" });
  }
  const token = setSessionCookie(res, agent.id);
  return res.json({ agent, token });
});
