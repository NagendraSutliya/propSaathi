import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { type AuthedRequest, requireAuth } from "../services/auth.js";
import {
  findLocalityByName,
  getBoundingBox,
  haversineDistanceKm,
} from "../services/geo.js";
import {
  type AgentPropertyDTO,
  serializePropertyForAgent,
} from "../services/visibility.js";

export const propertiesRouter = Router();

const photoSchema = z.object({
  id: z.string(),
  url: z.string().min(1),
  caption: z.string().optional(),
});

const privateDetailsSchema = z.object({
  ownerName: z.string().max(120).optional().nullable(),
  ownerPhone: z.string().max(30).optional().nullable(),
  acquisitionSource: z.string().max(120).optional().nullable(),
  negotiationNotes: z.string().max(1000).optional().nullable(),
  internalNotes: z.string().max(1000).optional().nullable(),
  minAcceptableInr: z.number().nonnegative().optional().nullable(),
});

const createPropertySchema = z.object({
  title: z.string().min(3).max(160),
  description: z.string().min(5).max(3000),
  listingType: z.enum(["SALE", "RENT"]).default("SALE"),
  propertyType: z
    .enum([
      "APARTMENT",
      "VILLA",
      "PLOT",
      "COMMERCIAL",
      "INDEPENDENT_HOUSE",
      "STUDIO",
    ])
    .default("APARTMENT"),
  priceInr: z.number().positive(),
  areaSqFt: z.number().int().positive(),
  areaUnit: z.enum(["sq ft", "sq yd", "sq m"]).default("sq ft"),
  bedrooms: z.number().int().min(0).max(20).optional().nullable(),
  bathrooms: z.number().int().min(0).max(20).optional().nullable(),
  furnishing: z
    .enum(["UNFURNISHED", "SEMI_FURNISHED", "FURNISHED"])
    .optional()
    .nullable(),
  amenities: z.array(z.string()).default([]),
  locality: z.string().min(2).max(120),
  city: z.string().min(2).max(80).default("Jaipur"),
  addressLine: z.string().max(250).optional().nullable(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  locationPrivacy: z.enum(["EXACT", "APPROXIMATE"]).default("EXACT"),
  availability: z
    .enum(["AVAILABLE", "UNDER_OFFER", "SOLD", "RENTED", "WITHDRAWN"])
    .default("AVAILABLE"),
  allowOnwardShare: z.boolean().default(true),
  photos: z.array(photoSchema).default([]),
  privateDetails: privateDetailsSchema.optional(),
});

const updatePropertySchema = createPropertySchema.partial();

propertiesRouter.use(requireAuth);

propertiesRouter.get("/", async (req: AuthedRequest, res) => {
  const agentId = req.agentId!;
  const q = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";
  const localityQuery =
    typeof req.query.locality === "string" ? req.query.locality.trim() : "";
  const listingType =
    typeof req.query.listingType === "string" ? req.query.listingType : "";
  const propertyType =
    typeof req.query.propertyType === "string" ? req.query.propertyType : "";
  const bedroomsParam =
    typeof req.query.bedrooms === "string" ? Number(req.query.bedrooms) : NaN;
  const minPrice =
    typeof req.query.minPrice === "string" ? Number(req.query.minPrice) : NaN;
  const maxPrice =
    typeof req.query.maxPrice === "string" ? Number(req.query.maxPrice) : NaN;
  const minArea =
    typeof req.query.minArea === "string" ? Number(req.query.minArea) : NaN;
  const availabilityParam =
    typeof req.query.availability === "string" ? req.query.availability : "";
  const includeUnavailable = req.query.includeUnavailable === "true";
  const source =
    typeof req.query.source === "string" ? req.query.source : "all"; // all | own | network
  const presentationMode = req.query.presentationMode === "true";

  // Geospatial center + radius resolution
  let centerLat =
    typeof req.query.centerLat === "string" ? Number(req.query.centerLat) : NaN;
  let centerLng =
    typeof req.query.centerLng === "string" ? Number(req.query.centerLng) : NaN;
  const radiusKm =
    typeof req.query.radiusKm === "string" ? Number(req.query.radiusKm) : NaN;
  let centerLabel =
    typeof req.query.centerLabel === "string"
      ? req.query.centerLabel
      : localityQuery || "Custom pin";

  if (
    (Number.isNaN(centerLat) || Number.isNaN(centerLng)) &&
    localityQuery
  ) {
    const preset = findLocalityByName(localityQuery);
    if (preset) {
      centerLat = preset.latitude;
      centerLng = preset.longitude;
      centerLabel = preset.name;
    }
  }

  const hasGeoRadius =
    Number.isFinite(centerLat) &&
    Number.isFinite(centerLng) &&
    Number.isFinite(radiusKm) &&
    radiusKm > 0;

  // Build DB where filter for accessible properties (own OR saved network)
  const accessConditions = [];
  if (source === "own") {
    accessConditions.push({ originalAgentId: agentId });
  } else if (source === "network") {
    accessConditions.push({
      savedByAgents: {
        some: {
          agentId,
          viaShare: { status: "ACTIVE" },
        },
      },
    });
  } else {
    accessConditions.push(
      { originalAgentId: agentId },
      {
        savedByAgents: {
          some: {
            agentId,
            viaShare: { status: "ACTIVE" },
          },
        },
      },
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = {
    OR: accessConditions,
  };

  if (listingType && listingType !== "ALL") {
    where.listingType = listingType;
  }
  if (propertyType && propertyType !== "ALL") {
    where.propertyType = propertyType;
  }
  if (Number.isFinite(bedroomsParam) && bedroomsParam > 0) {
    if (bedroomsParam >= 4) {
      where.bedrooms = { gte: 4 };
    } else {
      where.bedrooms = bedroomsParam;
    }
  }
  if (Number.isFinite(minPrice) && minPrice > 0) {
    where.priceInr = { ...(where.priceInr || {}), gte: minPrice };
  }
  if (Number.isFinite(maxPrice) && maxPrice > 0) {
    where.priceInr = { ...(where.priceInr || {}), lte: maxPrice };
  }
  if (Number.isFinite(minArea) && minArea > 0) {
    where.areaSqFt = { gte: minArea };
  }

  if (availabilityParam && availabilityParam !== "ALL") {
    where.availability = availabilityParam;
  } else if (!includeUnavailable) {
    where.availability = { in: ["AVAILABLE", "UNDER_OFFER"] };
  }

  // Fast SQL bounding-box pre-filter when radius search is active
  // (Slightly padded by +0.6 km so approximate locality offsets near edge aren't prematurely dropped)
  if (hasGeoRadius) {
    const bbox = getBoundingBox(centerLat, centerLng, radiusKm + 0.6);
    where.latitude = { gte: bbox.minLat, lte: bbox.maxLat };
    where.longitude = { gte: bbox.minLng, lte: bbox.maxLng };
  }

  const rows = await prisma.property.findMany({
    where,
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
      privateDetails: true,
      savedByAgents: {
        where: { agentId },
        include: {
          viaShare: {
            include: {
              fromAgent: {
                select: {
                  id: true,
                  name: true,
                  agencyName: true,
                  avatarInitials: true,
                },
              },
            },
          },
        },
      },
    },
    orderBy: { updatedAt: "desc" },
    take: 250,
  });

  const serialized: AgentPropertyDTO[] = [];

  for (const row of rows) {
    const savedEntry = row.savedByAgents[0] ?? null;
    const activeShare = savedEntry?.viaShare ?? null;

    if (!hasGeoRadius && localityQuery) {
      if (!row.locality.toLowerCase().includes(localityQuery.toLowerCase())) {
        continue;
      }
    }

    if (q) {
      const haystack =
        `${row.title} ${row.locality} ${row.city} ${row.propertyType} ${row.description}`.toLowerCase();
      if (!haystack.includes(q)) continue;
    }

    const dto = serializePropertyForAgent({
      property: row,
      viewerAgentId: agentId,
      activeShare,
      savedEntry,
      presentationMode,
    });
    if (!dto) continue;

    if (hasGeoRadius) {
      const dist = haversineDistanceKm(
        centerLat,
        centerLng,
        dto.latitude,
        dto.longitude,
      );
      if (dist > radiusKm) continue;
      dto.distanceKm = dist;
    }

    serialized.push(dto);
  }

  if (hasGeoRadius) {
    serialized.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
  }

  const totalMatches = serialized.length;
  const avgPricePerSqFt =
    totalMatches > 0
      ? Math.round(
          serialized.reduce(
            (acc, item) => acc + item.priceInr / Math.max(1, item.areaSqFt),
            0,
          ) / totalMatches,
        )
      : 0;
  const prices = serialized.map((s) => s.priceInr);

  return res.json({
    properties: serialized,
    geo: hasGeoRadius
      ? {
          active: true,
          centerLat,
          centerLng,
          centerLabel,
          radiusKm,
        }
      : { active: false },
    summary: {
      totalMatches,
      ownCount: serialized.filter((s) => s.sourceType === "OWN").length,
      networkCount: serialized.filter((s) => s.sourceType !== "OWN").length,
      avgPricePerSqFt,
      minPriceInr: prices.length ? Math.min(...prices) : 0,
      maxPriceInr: prices.length ? Math.max(...prices) : 0,
    },
  });
});

propertiesRouter.get("/:id", async (req: AuthedRequest, res) => {
  const agentId = req.agentId!;
  const { id } = req.params;
  const presentationMode = req.query.presentationMode === "true";

  const property = await prisma.property.findUnique({
    where: { id },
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
      privateDetails: true,
      savedByAgents: {
        where: { agentId },
      },
      agentShares: {
        where: {
          status: "ACTIVE",
          OR: [{ toAgentId: agentId }, { toAgentId: null }],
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
        },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  if (!property) {
    return res.status(404).json({ error: "Property not found" });
  }

  const dto = serializePropertyForAgent({
    property,
    viewerAgentId: agentId,
    activeShare: property.agentShares[0] ?? null,
    savedEntry: property.savedByAgents[0] ?? null,
    presentationMode,
  });

  if (!dto) {
    return res
      .status(403)
      .json({ error: "You do not have access to this private listing" });
  }

  return res.json({ property: dto });
});

propertiesRouter.post("/", async (req: AuthedRequest, res) => {
  const parsed = createPropertySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  const data = parsed.data;
  const created = await prisma.property.create({
    data: {
      originalAgentId: req.agentId!,
      title: data.title.trim(),
      description: data.description.trim(),
      listingType: data.listingType,
      propertyType: data.propertyType,
      priceInr: data.priceInr,
      areaSqFt: data.areaSqFt,
      areaUnit: data.areaUnit,
      bedrooms: data.bedrooms ?? null,
      bathrooms: data.bathrooms ?? null,
      furnishing: data.furnishing ?? null,
      amenities: JSON.stringify(data.amenities),
      locality: data.locality.trim(),
      city: data.city.trim(),
      addressLine: data.addressLine?.trim() || null,
      latitude: data.latitude,
      longitude: data.longitude,
      locationPrivacy: data.locationPrivacy,
      availability: data.availability,
      allowOnwardShare: data.allowOnwardShare,
      photos: JSON.stringify(data.photos),
      privateDetails: {
        create: {
          ownerName: data.privateDetails?.ownerName?.trim() || null,
          ownerPhone: data.privateDetails?.ownerPhone?.trim() || null,
          acquisitionSource:
            data.privateDetails?.acquisitionSource?.trim() || null,
          negotiationNotes:
            data.privateDetails?.negotiationNotes?.trim() || null,
          internalNotes: data.privateDetails?.internalNotes?.trim() || null,
          minAcceptableInr: data.privateDetails?.minAcceptableInr ?? null,
        },
      },
    },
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
      privateDetails: true,
    },
  });

  const dto = serializePropertyForAgent({
    property: created,
    viewerAgentId: req.agentId!,
  });
  return res.status(201).json({ property: dto });
});

propertiesRouter.patch("/:id", async (req: AuthedRequest, res) => {
  const { id } = req.params;
  const existing = await prisma.property.findUnique({
    where: { id },
    include: { privateDetails: true },
  });

  if (!existing) {
    return res.status(404).json({ error: "Property not found" });
  }
  if (existing.originalAgentId !== req.agentId) {
    return res.status(403).json({
      error: "Only the original listing agent can edit property facts or availability",
    });
  }

  const parsed = updatePropertySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  const d = parsed.data;

  const updated = await prisma.property.update({
    where: { id },
    data: {
      ...(d.title !== undefined ? { title: d.title.trim() } : {}),
      ...(d.description !== undefined
        ? { description: d.description.trim() }
        : {}),
      ...(d.listingType !== undefined ? { listingType: d.listingType } : {}),
      ...(d.propertyType !== undefined ? { propertyType: d.propertyType } : {}),
      ...(d.priceInr !== undefined ? { priceInr: d.priceInr } : {}),
      ...(d.areaSqFt !== undefined ? { areaSqFt: d.areaSqFt } : {}),
      ...(d.areaUnit !== undefined ? { areaUnit: d.areaUnit } : {}),
      ...(d.bedrooms !== undefined ? { bedrooms: d.bedrooms } : {}),
      ...(d.bathrooms !== undefined ? { bathrooms: d.bathrooms } : {}),
      ...(d.furnishing !== undefined ? { furnishing: d.furnishing } : {}),
      ...(d.amenities !== undefined
        ? { amenities: JSON.stringify(d.amenities) }
        : {}),
      ...(d.locality !== undefined ? { locality: d.locality.trim() } : {}),
      ...(d.city !== undefined ? { city: d.city.trim() } : {}),
      ...(d.addressLine !== undefined
        ? { addressLine: d.addressLine?.trim() || null }
        : {}),
      ...(d.latitude !== undefined ? { latitude: d.latitude } : {}),
      ...(d.longitude !== undefined ? { longitude: d.longitude } : {}),
      ...(d.locationPrivacy !== undefined
        ? { locationPrivacy: d.locationPrivacy }
        : {}),
      ...(d.availability !== undefined ? { availability: d.availability } : {}),
      ...(d.allowOnwardShare !== undefined
        ? { allowOnwardShare: d.allowOnwardShare }
        : {}),
      ...(d.photos !== undefined ? { photos: JSON.stringify(d.photos) } : {}),
      ...(d.privateDetails !== undefined
        ? {
            privateDetails: {
              upsert: {
                create: {
                  ownerName: d.privateDetails.ownerName ?? null,
                  ownerPhone: d.privateDetails.ownerPhone ?? null,
                  acquisitionSource: d.privateDetails.acquisitionSource ?? null,
                  negotiationNotes: d.privateDetails.negotiationNotes ?? null,
                  internalNotes: d.privateDetails.internalNotes ?? null,
                  minAcceptableInr: d.privateDetails.minAcceptableInr ?? null,
                },
                update: {
                  ...(d.privateDetails.ownerName !== undefined
                    ? { ownerName: d.privateDetails.ownerName }
                    : {}),
                  ...(d.privateDetails.ownerPhone !== undefined
                    ? { ownerPhone: d.privateDetails.ownerPhone }
                    : {}),
                  ...(d.privateDetails.acquisitionSource !== undefined
                    ? { acquisitionSource: d.privateDetails.acquisitionSource }
                    : {}),
                  ...(d.privateDetails.negotiationNotes !== undefined
                    ? { negotiationNotes: d.privateDetails.negotiationNotes }
                    : {}),
                  ...(d.privateDetails.internalNotes !== undefined
                    ? { internalNotes: d.privateDetails.internalNotes }
                    : {}),
                  ...(d.privateDetails.minAcceptableInr !== undefined
                    ? { minAcceptableInr: d.privateDetails.minAcceptableInr }
                    : {}),
                },
              },
            },
          }
        : {}),
    },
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
      privateDetails: true,
    },
  });

  const dto = serializePropertyForAgent({
    property: updated,
    viewerAgentId: req.agentId!,
  });
  return res.json({ property: dto });
});

propertiesRouter.delete("/:id", async (req: AuthedRequest, res) => {
  const { id } = req.params;
  const existing = await prisma.property.findUnique({
    where: { id },
    select: { originalAgentId: true },
  });
  if (!existing) {
    return res.status(404).json({ error: "Property not found" });
  }
  if (existing.originalAgentId !== req.agentId) {
    return res
      .status(403)
      .json({ error: "Only the original listing agent can delete this record" });
  }

  await prisma.property.delete({ where: { id } });
  return res.json({ ok: true });
});

/**
 * Save shared property reference to receiving agent B's inventory.
 * Idempotent: saving again does not create duplicate inventory rows.
 */
propertiesRouter.post("/:id/save", async (req: AuthedRequest, res) => {
  const agentId = req.agentId!;
  const { id: propertyId } = req.params;

  const property = await prisma.property.findUnique({
    where: { id: propertyId },
    select: { id: true, originalAgentId: true },
  });

  if (!property) {
    return res.status(404).json({ error: "Property not found" });
  }
  if (property.originalAgentId === agentId) {
    return res.json({
      alreadyOwned: true,
      message: "This is already your own listing",
    });
  }

  const activeShare = await prisma.agentShare.findFirst({
    where: {
      propertyId,
      status: "ACTIVE",
      OR: [{ toAgentId: agentId }, { toAgentId: null }],
    },
    orderBy: { createdAt: "desc" },
  });

  if (!activeShare) {
    return res
      .status(403)
      .json({ error: "No active share grants you access to save this property" });
  }

  // If it was an open link (toAgentId: null), bind a personal share or reuse
  const saved = await prisma.savedInventory.upsert({
    where: {
      agentId_propertyId: { agentId, propertyId },
    },
    create: {
      agentId,
      propertyId,
      viaShareId: activeShare.id,
    },
    update: {
      viaShareId: activeShare.id,
    },
  });

  return res.status(201).json({ saved });
});

/**
 * Remove shared property from B's inventory (does NOT delete A's record).
 */
propertiesRouter.delete("/:id/save", async (req: AuthedRequest, res) => {
  const agentId = req.agentId!;
  const { id: propertyId } = req.params;

  await prisma.savedInventory.deleteMany({
    where: { agentId, propertyId },
  });
  return res.json({ ok: true });
});

/**
 * Receiving agent B saves/updates their own private personal notes on a saved property.
 */
propertiesRouter.patch("/:id/notes", async (req: AuthedRequest, res) => {
  const agentId = req.agentId!;
  const { id: propertyId } = req.params;
  const personalNotes =
    typeof req.body?.personalNotes === "string"
      ? req.body.personalNotes.slice(0, 2000)
      : "";

  const existing = await prisma.savedInventory.findUnique({
    where: {
      agentId_propertyId: { agentId, propertyId },
    },
  });

  if (!existing) {
    return res
      .status(404)
      .json({ error: "Save this property to your inventory before adding personal notes" });
  }

  const updated = await prisma.savedInventory.update({
    where: { id: existing.id },
    data: { personalNotes },
  });

  return res.json({ personalNotes: updated.personalNotes });
});
