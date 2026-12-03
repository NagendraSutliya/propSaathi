import crypto from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import { prisma } from "../lib/prisma.js";

const SESSION_COOKIE = "ps_session";
const SECRET =
  process.env.SESSION_SECRET || "propsaathi-local-dev-secret-2026";

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function signSessionToken(agentId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ agentId, iat: Date.now() }),
    "utf8",
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", SECRET)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): { agentId: string } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", SECRET)
    .update(payload)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    );
    if (typeof parsed?.agentId === "string" && parsed.agentId.length > 0) {
      return { agentId: parsed.agentId };
    }
  } catch {
    return null;
  }
  return null;
}

export function setSessionCookie(res: Response, agentId: string) {
  const token = signSessionToken(agentId);
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 30 * 24 * 60 * 60 * 1000,
    path: "/",
  });
  return token;
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(SESSION_COOKIE, { path: "/" });
}

export interface AuthedRequest extends Request {
  agentId?: string;
}

export function extractTokenFromRequest(req: Request): string | null {
  const cookieToken = req.cookies?.[SESSION_COOKIE];
  if (typeof cookieToken === "string" && cookieToken.length > 0) {
    return cookieToken;
  }
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export async function requireAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
) {
  const token = extractTokenFromRequest(req);
  if (!token) {
    return res.status(401).json({ error: "Authentication required" });
  }
  const verified = verifySessionToken(token);
  if (!verified) {
    return res.status(401).json({ error: "Invalid or expired session" });
  }
  const agent = await prisma.agent.findUnique({
    where: { id: verified.agentId },
    select: { id: true },
  });
  if (!agent) {
    return res.status(401).json({ error: "Agent account not found" });
  }
  req.agentId = agent.id;
  next();
}
