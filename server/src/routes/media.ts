import crypto from "node:crypto";
import path from "node:path";
import { Router } from "express";
import multer from "multer";
import { createArchitecturalSvg } from "../lib/fallbackSvg.js";
import { prisma } from "../lib/prisma.js";
import {
  type AuthedRequest,
  extractTokenFromRequest,
  requireAuth,
  verifySessionToken,
} from "../services/auth.js";
import { storageProvider } from "../storage/localStorage.js";

export const mediaRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024, // 8 MB per image
    files: 10,
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are permitted"));
    }
  },
});

mediaRouter.post(
  "/upload",
  requireAuth,
  upload.array("photos", 10),
  async (req: AuthedRequest, res) => {
    const propertyId =
      typeof req.body?.propertyId === "string" && req.body.propertyId.trim()
        ? req.body.propertyId.trim()
        : `draft_${req.agentId}`;

    if (!propertyId.startsWith(`draft_${req.agentId}`)) {
      const prop = await prisma.property.findUnique({
        where: { id: propertyId },
        select: { originalAgentId: true },
      });
      if (!prop || prop.originalAgentId !== req.agentId) {
        return res
          .status(403)
          .json({ error: "Only the original listing agent can upload photos" });
      }
    }

    const files = (req.files as Express.Multer.File[]) || [];
    if (files.length === 0) {
      return res.status(400).json({ error: "No photos provided" });
    }

    const isServerless = process.env.VERCEL === "1";
    const saved = files.map((file) => {
      if (isServerless) {
        return {
          id: crypto.randomUUID(),
          filename: file.originalname,
          url: `data:${file.mimetype};base64,${file.buffer.toString("base64")}`,
          mimeType: file.mimetype,
          size: file.buffer.length,
        };
      }
      return storageProvider.saveBuffer(
        propertyId,
        file.originalname,
        file.mimetype,
        file.buffer,
      );
    });

    return res.status(201).json({ photos: saved });
  },
);

/**
 * Permission-enforced media streaming:
 * Never expose uploaded photos anonymously.
 * Caller must be:
 *  - Original Agent or Receiving Agent with active share, OR
 *  - Holding a valid, active CustomerShareLink token (?shareToken=...) for this propertyId.
 */
mediaRouter.get("/:propertyId/:filename", async (req, res) => {
  const { propertyId, filename } = req.params;
  const shareToken =
    typeof req.query.shareToken === "string" ? req.query.shareToken : null;

  let authorized = false;

  if (shareToken) {
    const link = await prisma.customerShareLink.findUnique({
      where: { token: shareToken },
      include: {
        viaAgentShare: { select: { status: true } },
        property: { select: { availability: true } },
      },
    });
    if (
      link &&
      link.propertyId === propertyId &&
      link.status === "ACTIVE" &&
      (link.viaAgentShareId === null || link.viaAgentShare?.status === "ACTIVE") &&
      !["SOLD", "RENTED", "WITHDRAWN"].includes(link.property.availability)
    ) {
      authorized = true;
    }
  }

  if (!authorized) {
    const token = extractTokenFromRequest(req);
    const verified = token ? verifySessionToken(token) : null;
    if (verified) {
      const agentId = verified.agentId;
      if (propertyId === `draft_${agentId}`) {
        authorized = true;
      } else {
        const prop = await prisma.property.findUnique({
          where: { id: propertyId },
          select: { originalAgentId: true },
        });
        if (prop?.originalAgentId === agentId) {
          authorized = true;
        } else {
          const share = await prisma.agentShare.findFirst({
            where: {
              propertyId,
              status: "ACTIVE",
              OR: [{ toAgentId: agentId }, { toAgentId: null }],
            },
            select: { id: true },
          });
          if (share) authorized = true;
        }
      }
    }
  }

  if (!authorized) {
    return res.status(403).json({ error: "Access denied to property media" });
  }

  const filePath = storageProvider.resolveFilePath(propertyId, filename);
  if (!filePath) {
    if (filename === "cover.svg") {
      const prop = await prisma.property.findUnique({
        where: { id: propertyId },
        select: { title: true, locality: true, city: true, areaSqFt: true, areaUnit: true },
      });
      if (prop) {
        const svg = createArchitecturalSvg({
          title: prop.title,
          subtitle: `${prop.locality}, ${prop.city} • ${prop.areaSqFt} ${prop.areaUnit}`,
          badge: `${prop.locality} • Listing`,
        });
        res.setHeader("Content-Type", "image/svg+xml");
        res.setHeader("Content-Security-Policy", "sandbox");
        res.setHeader("Cache-Control", "private, max-age=300");
        return res.send(svg);
      }
    }
    return res.status(404).json({ error: "Media file not found" });
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType =
    ext === ".png"
      ? "image/png"
      : ext === ".webp"
        ? "image/webp"
        : ext === ".avif"
          ? "image/avif"
          : ext === ".svg"
            ? "image/svg+xml"
            : "image/jpeg";

  res.setHeader("Content-Type", contentType);
  if (ext === ".svg") {
    res.setHeader("Content-Security-Policy", "sandbox");
  }
  res.setHeader("Cache-Control", "private, max-age=300");
  return res.sendFile(filePath);
});
