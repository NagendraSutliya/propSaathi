import crypto from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { type AuthedRequest, requireAuth } from "../services/auth.js";
import { revokeAgentShareCascade } from "../services/revocation.js";
import { serializePropertyForAgent } from "../services/visibility.js";

export const sharesRouter = Router();

sharesRouter.use(requireAuth);

const createAgentShareSchema = z.object({
  propertyId: z.string().min(1),
  toAgentId: z.string().optional().nullable(),
  note: z.string().max(400).optional(),
});

const createCustomerShareSchema = z.object({
  propertyId: z.string().min(1),
  customerName: z.string().max(80).optional(),
  customNote: z.string().max(500).optional(),
});

/**
 * List incoming shared properties for the logged-in receiving agent (B).
 */
sharesRouter.get("/received", async (req: AuthedRequest, res) => {
  const agentId = req.agentId!;

  const shares = await prisma.agentShare.findMany({
    where: {
      toAgentId: agentId,
      status: "ACTIVE",
    },
    include: {
      fromAgent: {
        select: {
          id: true,
          name: true,
          agencyName: true,
          avatarInitials: true,
        },
      },
      property: {
        include: {
          originalAgent: {
            select: {
              id: true,
              name: true,
              agencyName: true,
              avatarInitials: true,
              phone: true,
              whatsapp: true,
            },
          },
          savedByAgents: {
            where: { agentId },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const seenPropertyIds = new Set<string>();
  const items = [];

  for (const share of shares) {
    if (seenPropertyIds.has(share.propertyId)) continue;
    seenPropertyIds.add(share.propertyId);

    const savedEntry = share.property.savedByAgents[0] ?? null;
    const dto = serializePropertyForAgent({
      property: share.property,
      viewerAgentId: agentId,
      activeShare: share,
      savedEntry,
    });
    if (!dto) continue;

    items.push({
      shareId: share.id,
      shareNote: share.note,
      sharedAt: share.createdAt.toISOString(),
      sharedBy: share.fromAgent,
      property: dto,
    });
  }

  return res.json({ shares: items });
});

/**
 * Outgoing agent shares, active customer share links, and customer inquiries for current agent.
 */
sharesRouter.get("/outgoing", async (req: AuthedRequest, res) => {
  const agentId = req.agentId!;

  const [agentShares, customerLinks, inquiries] = await Promise.all([
    prisma.agentShare.findMany({
      where: {
        OR: [
          { fromAgentId: agentId },
          { property: { originalAgentId: agentId } },
        ],
      },
      include: {
        property: {
          select: { id: true, title: true, locality: true, priceInr: true },
        },
        fromAgent: {
          select: { id: true, name: true, agencyName: true },
        },
        toAgent: {
          select: { id: true, name: true, agencyName: true, email: true },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.customerShareLink.findMany({
      where: { sharingAgentId: agentId },
      include: {
        property: {
          select: {
            id: true,
            title: true,
            locality: true,
            priceInr: true,
            availability: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.customerInquiry.findMany({
      where: { targetAgentId: agentId },
      include: {
        property: { select: { id: true, title: true, locality: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return res.json({ agentShares, customerLinks, inquiries });
});

/**
 * Share a property with another agent (directly or via invite token).
 * Preserves A as original listing agent and tracks parentShareId for A -> B -> C chains.
 */
sharesRouter.post("/agent", async (req: AuthedRequest, res) => {
  const agentId = req.agentId!;
  const parsed = createAgentShareSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  const { propertyId, toAgentId, note } = parsed.data;
  const property = await prisma.property.findUnique({
    where: { id: propertyId },
  });
  if (!property) {
    return res.status(404).json({ error: "Property not found" });
  }

  const isOwner = property.originalAgentId === agentId;
  let parentShareId: string | null = null;

  if (!isOwner) {
    const incomingShare = await prisma.agentShare.findFirst({
      where: { propertyId, toAgentId: agentId, status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
    });
    if (!incomingShare) {
      return res
        .status(403)
        .json({ error: "You do not have permission to share this listing" });
    }
    if (!property.allowOnwardShare) {
      return res.status(403).json({
        error: "Original listing agent restricted onward broker sharing for this property",
      });
    }
    parentShareId = incomingShare.id;
  }

  if (toAgentId === agentId) {
    return res.status(400).json({ error: "Cannot share a property with yourself" });
  }

  if (toAgentId) {
    const existingActive = await prisma.agentShare.findFirst({
      where: { propertyId, toAgentId, status: "ACTIVE" },
    });
    if (existingActive) {
      return res.json({ share: existingActive, reused: true });
    }
  }

  const inviteToken = `ag_${crypto.randomBytes(8).toString("hex")}`;
  const share = await prisma.agentShare.create({
    data: {
      propertyId,
      fromAgentId: agentId,
      toAgentId: toAgentId || null,
      parentShareId,
      inviteToken,
      note: note?.trim() || null,
    },
    include: {
      toAgent: { select: { id: true, name: true, agencyName: true } },
    },
  });

  return res.status(201).json({ share });
});

/**
 * Inspect or claim an agent invite link (/invite/:token).
 */
sharesRouter.get("/invite/:token", async (req: AuthedRequest, res) => {
  const agentId = req.agentId!;
  const { token } = req.params;

  const share = await prisma.agentShare.findUnique({
    where: { inviteToken: token },
    include: {
      fromAgent: {
        select: { id: true, name: true, agencyName: true, avatarInitials: true },
      },
      property: {
        include: {
          originalAgent: {
            select: {
              id: true,
              name: true,
              agencyName: true,
              avatarInitials: true,
              phone: true,
              whatsapp: true,
            },
          },
          savedByAgents: {
            where: { agentId },
          },
        },
      },
    },
  });

  if (!share || share.status !== "ACTIVE") {
    return res
      .status(404)
      .json({ error: "Agent invite link is invalid or has been revoked" });
  }

  // If it was an open agent invite (toAgentId: null), assign to claiming agent if not owner
  let activeShare = share;
  if (share.toAgentId === null && share.property.originalAgentId !== agentId) {
    activeShare = await prisma.agentShare.update({
      where: { id: share.id },
      data: { toAgentId: agentId },
      include: {
        fromAgent: {
          select: { id: true, name: true, agencyName: true, avatarInitials: true },
        },
        property: {
          include: {
            originalAgent: {
              select: {
                id: true,
                name: true,
                agencyName: true,
                avatarInitials: true,
                phone: true,
                whatsapp: true,
              },
            },
            savedByAgents: {
              where: { agentId },
            },
          },
        },
      },
    });
  }

  const dto = serializePropertyForAgent({
    property: activeShare.property,
    viewerAgentId: agentId,
    activeShare,
    savedEntry: activeShare.property.savedByAgents[0] ?? null,
  });

  if (!dto) {
    return res.status(403).json({ error: "Not authorized for this agent invite" });
  }

  return res.json({ shareId: activeShare.id, property: dto });
});

/**
 * Revoke an agent share (cascades to saved references, onward C shares, and B's customer links).
 */
sharesRouter.post("/:shareId/revoke", async (req: AuthedRequest, res) => {
  const result = await revokeAgentShareCascade(req.params.shareId, req.agentId!);
  if ("error" in result) {
    return res.status(result.status).json({ error: result.error });
  }
  return res.json(result);
});

/**
 * Create a Customer Share Link (/p/:token).
 * B-as-contact rule: sharingAgentId is set to the logged-in sharing agent (B).
 */
sharesRouter.post("/customer", async (req: AuthedRequest, res) => {
  const agentId = req.agentId!;
  const parsed = createCustomerShareSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  const { propertyId, customerName, customNote } = parsed.data;
  const property = await prisma.property.findUnique({
    where: { id: propertyId },
  });
  if (!property) {
    return res.status(404).json({ error: "Property not found" });
  }

  let viaAgentShareId: string | null = null;
  if (property.originalAgentId !== agentId) {
    const activeShare = await prisma.agentShare.findFirst({
      where: { propertyId, toAgentId: agentId, status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
    });
    if (!activeShare) {
      return res
        .status(403)
        .json({ error: "You do not have active access to share this listing" });
    }
    viaAgentShareId = activeShare.id;
  }

  const token = `ps_${crypto.randomBytes(8).toString("hex")}`;
  const link = await prisma.customerShareLink.create({
    data: {
      token,
      propertyId,
      sharingAgentId: agentId,
      viaAgentShareId,
      customerName: customerName?.trim() || null,
      customNote: customNote?.trim() || null,
    },
  });

  return res.status(201).json({ link });
});

sharesRouter.post("/customer/:linkId/revoke", async (req: AuthedRequest, res) => {
  const agentId = req.agentId!;
  const { linkId } = req.params;

  const link = await prisma.customerShareLink.findUnique({
    where: { id: linkId },
    include: { property: { select: { originalAgentId: true } } },
  });

  if (!link) {
    return res.status(404).json({ error: "Customer link not found" });
  }

  const allowed =
    link.sharingAgentId === agentId || link.property.originalAgentId === agentId;
  if (!allowed) {
    return res.status(403).json({ error: "Not authorized to disable this link" });
  }

  const updated = await prisma.customerShareLink.update({
    where: { id: linkId },
    data: { status: "REVOKED", revokedAt: new Date() },
  });

  return res.json({ link: updated });
});
