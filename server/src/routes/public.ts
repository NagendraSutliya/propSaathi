import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { serializePropertyForCustomer } from "../services/visibility.js";

export const publicRouter = Router();

const inquirySchema = z.object({
  customerName: z.string().min(2).max(80),
  customerPhone: z.string().min(8).max(20),
  message: z.string().max(500).optional(),
});

publicRouter.get("/:token", async (req, res) => {
  const { token } = req.params;
  const link = await prisma.customerShareLink.findUnique({
    where: { token },
    include: {
      property: true,
      sharingAgent: {
        select: {
          id: true,
          name: true,
          agencyName: true,
          avatarInitials: true,
          phone: true,
          whatsapp: true,
        },
      },
      viaAgentShare: {
        select: { id: true, status: true },
      },
    },
  });

  if (!link) {
    return res.status(404).json({
      token,
      status: "UNAVAILABLE",
      statusMessage: "This property link does not exist or has expired.",
    });
  }

  const dto = serializePropertyForCustomer({ link });

  if (dto.status === "ACTIVE") {
    await prisma.customerShareLink.update({
      where: { id: link.id },
      data: {
        viewCount: { increment: 1 },
        lastViewedAt: new Date(),
      },
    });
  }

  return res.json(dto);
});

publicRouter.post("/:token/inquire", async (req, res) => {
  const { token } = req.params;
  const parsed = inquirySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  const link = await prisma.customerShareLink.findUnique({
    where: { token },
    include: {
      viaAgentShare: { select: { status: true } },
      property: { select: { id: true, availability: true } },
    },
  });

  if (
    !link ||
    link.status !== "ACTIVE" ||
    (link.viaAgentShareId !== null && link.viaAgentShare?.status !== "ACTIVE") ||
    ["SOLD", "RENTED", "WITHDRAWN"].includes(link.property.availability)
  ) {
    return res
      .status(410)
      .json({ error: "This shared property is no longer accepting inquiries" });
  }

  // B-as-contact rule: Route inquiry strictly to sharingAgentId (Agent B)
  const inquiry = await prisma.customerInquiry.create({
    data: {
      shareLinkId: link.id,
      propertyId: link.propertyId,
      targetAgentId: link.sharingAgentId,
      customerName: parsed.data.customerName.trim(),
      customerPhone: parsed.data.customerPhone.trim(),
      message: parsed.data.message?.trim() || null,
    },
  });

  return res.status(201).json({
    ok: true,
    inquiryId: inquiry.id,
    message: "Your inquiry has been sent to the property advisor.",
  });
});

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatInrShort(price: number): string {
  if (price >= 10_000_000) {
    return `₹${(price / 10_000_000).toFixed(2).replace(/\.00$/, "")} Cr`;
  }
  if (price >= 100_000) {
    return `₹${(price / 100_000).toFixed(1).replace(/\.0$/, "")} L`;
  }
  return `₹${price.toLocaleString("en-IN")}`;
}

/**
 * Crawler-friendly OpenGraph preview route for WhatsApp/Telegram/Facebook bots.
 * Strictly enforces visibility rules so A's name and private details never leak into OG metadata.
 */
export async function handlePublicOgPreview(
  token: string,
  baseUrl: string,
): Promise<string> {
  const link = await prisma.customerShareLink.findUnique({
    where: { token },
    include: {
      property: true,
      sharingAgent: {
        select: {
          id: true,
          name: true,
          agencyName: true,
          avatarInitials: true,
          phone: true,
          whatsapp: true,
        },
      },
      viaAgentShare: { select: { id: true, status: true } },
    },
  });

  if (!link) {
    return `<!doctype html><html><head><title>PropSaathi — Link Unavailable</title><meta property="og:title" content="Property Unavailable — PropSaathi" /><meta property="og:description" content="This shared property link is no longer active." /></head><body><p>Link unavailable.</p></body></html>`;
  }

  const dto = serializePropertyForCustomer({ link });
  if (dto.status !== "ACTIVE" || !dto.property || !dto.contactAgent) {
    return `<!doctype html><html><head><title>PropSaathi — Listing Unavailable</title><meta property="og:title" content="Property Unavailable — PropSaathi" /><meta property="og:description" content="${escapeHtml(dto.statusMessage || "Listing unavailable")}" /></head><body><p>Listing unavailable.</p></body></html>`;
  }

  const p = dto.property;
  const title = `${p.title} • ${formatInrShort(p.priceInr)} (${p.locality})`;
  const desc = `${p.bedrooms ? `${p.bedrooms} BHK ` : ""}${p.propertyType.toLowerCase()} • ${p.areaSqFt} ${p.areaUnit} in ${p.locality}. Shared via ${dto.contactAgent.name} (${dto.contactAgent.agencyName}).`;
  const firstImg = p.photos[0]?.url
    ? p.photos[0].url.startsWith("http")
      ? p.photos[0].url
      : `${baseUrl}${p.photos[0].url}`
    : "";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(desc)}" />
  ${firstImg ? `<meta property="og:image" content="${escapeHtml(firstImg)}" />` : ""}
  <meta name="twitter:card" content="summary_large_image" />
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <p>${escapeHtml(desc)}</p>
</body>
</html>`;
}
