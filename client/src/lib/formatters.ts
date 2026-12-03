import type { AgentPropertyDTO, AgentSummary, GeoFilterState, LocalityPreset } from "../types/propsaathi";

export function formatInr(priceInr: number, listingType?: string): string {
  const suffix = listingType === "RENT" ? "/mo" : "";
  if (priceInr >= 10_000_000) {
    return `₹${(priceInr / 10_000_000).toFixed(2).replace(/\.00$/, "")} Cr${suffix}`;
  }
  if (priceInr >= 100_000) {
    return `₹${(priceInr / 100_000).toFixed(1).replace(/\.0$/, "")} L${suffix}`;
  }
  return `₹${Math.round(priceInr).toLocaleString("en-IN")}${suffix}`;
}

export function formatPropertyType(type: string): string {
  const map: Record<string, string> = {
    APARTMENT: "Apartment",
    VILLA: "Villa",
    PLOT: "Plot / Land",
    COMMERCIAL: "Commercial",
    INDEPENDENT_HOUSE: "Independent House",
    STUDIO: "Studio",
  };
  return map[type] || type;
}

export function formatAvailability(status: string): {
  label: string;
  tone: string;
} {
  switch (status) {
    case "AVAILABLE":
      return {
        label: "Available",
        tone: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
      };
    case "UNDER_OFFER":
      return {
        label: "Under Offer",
        tone: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
      };
    case "SOLD":
      return {
        label: "Sold",
        tone: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
      };
    case "RENTED":
      return {
        label: "Rented",
        tone: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
      };
    default:
      return {
        label: "Withdrawn",
        tone: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800",
      };
  }
}

/**
 * AI Natural-Language Requirement Parser:
 * Converts phrases like "3 BHK near Hathoj within 2 km under 90L"
 * into structured GeoFilterState filters.
 */
export function parseNaturalLanguageQuery(
  rawQuery: string,
  localities: LocalityPreset[],
): Partial<GeoFilterState> & { matchedTags: string[] } {
  const text = rawQuery.trim();
  const lower = text.toLowerCase();
  const patch: Partial<GeoFilterState> = {};
  const matchedTags: string[] = [];

  // 1. Radius extraction ("within 2 km", "2km", "5 km radius")
  const radiusMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:km|kms|kilometer|kilometers)\b/);
  if (radiusMatch) {
    const r = Number(radiusMatch[1]);
    if (r > 0 && r <= 50) {
      patch.radiusKm = r;
      matchedTags.push(`Radius: ${r} km`);
    }
  }

  // 2. Locality match
  for (const loc of localities) {
    const names = [loc.name, ...(loc.aliases || [])];
    if (names.some((n) => lower.includes(n.toLowerCase()))) {
      patch.locality = loc.name;
      patch.centerLat = loc.latitude;
      patch.centerLng = loc.longitude;
      patch.centerLabel = loc.name;
      if (!patch.radiusKm) {
        patch.radiusKm = 2; // Default smart 2 km ring when locality is specified
      }
      matchedTags.push(`Center: ${loc.name}`);
      break;
    }
  }

  // 3. Bedrooms ("3 bhk", "2bhk", "4 bed")
  const bhkMatch = lower.match(/(\d+)\s*(?:bhk|bed|beds|bedroom|bedrooms)\b/);
  if (bhkMatch) {
    const beds = Number(bhkMatch[1]);
    if (beds >= 1 && beds <= 6) {
      patch.bedrooms = String(beds >= 4 ? 4 : beds);
      matchedTags.push(`${beds} BHK`);
    }
  }

  // 4. Listing Type ("rent", "lease", "buy", "sale")
  if (/\b(rent|rental|lease|tenant)\b/.test(lower)) {
    patch.listingType = "RENT";
    matchedTags.push("For Rent");
  } else if (/\b(buy|sale|purchase)\b/.test(lower)) {
    patch.listingType = "SALE";
    matchedTags.push("For Sale");
  }

  // 5. Property Type
  if (/\bvilla\b/.test(lower)) {
    patch.propertyType = "VILLA";
    matchedTags.push("Villa");
  } else if (/\bplot|land\b/.test(lower)) {
    patch.propertyType = "PLOT";
    matchedTags.push("Plot");
  } else if (/\bcommercial|shop|office|showroom\b/.test(lower)) {
    patch.propertyType = "COMMERCIAL";
    matchedTags.push("Commercial");
  } else if (/\bstudio\b/.test(lower)) {
    patch.propertyType = "STUDIO";
    matchedTags.push("Studio");
  } else if (/\bapartment|flat\b/.test(lower)) {
    patch.propertyType = "APARTMENT";
    matchedTags.push("Apartment");
  }

  // 6. Budget ("under 90L", "below 1.5 cr", "under 25k")
  const crMatch = lower.match(/(?:under|below|max|upto|<)\s*₹?\s*(\d+(?:\.\d+)?)\s*(?:cr|crore)\b/);
  const lMatch = lower.match(/(?:under|below|max|upto|<)\s*₹?\s*(\d+(?:\.\d+)?)\s*(?:l|lac|lakh|lakhs)\b/);
  const kMatch = lower.match(/(?:under|below|max|upto|<)\s*₹?\s*(\d+(?:\.\d+)?)\s*(?:k)\b/);
  if (crMatch) {
    const val = Math.round(Number(crMatch[1]) * 10_000_000);
    patch.maxPriceInr = String(val);
    matchedTags.push(`Max ₹${crMatch[1]} Cr`);
  } else if (lMatch) {
    const val = Math.round(Number(lMatch[1]) * 100_000);
    patch.maxPriceInr = String(val);
    matchedTags.push(`Max ₹${lMatch[1]} L`);
  } else if (kMatch) {
    const val = Math.round(Number(kMatch[1]) * 1_000);
    patch.maxPriceInr = String(val);
    matchedTags.push(`Max ₹${kMatch[1]}k`);
  }

  if (matchedTags.length === 0 && text) {
    patch.q = text;
  } else {
    patch.q = "";
  }

  return { ...patch, matchedTags };
}

export function generateAiListingDescription(input: {
  title: string;
  propertyType: string;
  listingType: string;
  bedrooms?: number | null;
  areaSqFt: number;
  areaUnit: string;
  locality: string;
  city: string;
  furnishing?: string | null;
}): string {
  const bhk = input.bedrooms ? `${input.bedrooms} BHK ` : "";
  const typeLabel = formatPropertyType(input.propertyType).toLowerCase();
  const mode = input.listingType === "RENT" ? "available for rent" : "available for sale";
  const furn = input.furnishing
    ? `, offered in ${input.furnishing.toLowerCase().replace("_", " ")} condition`
    : "";
  return `Well-positioned ${bhk}${typeLabel} ${mode} in ${input.locality}, ${input.city}. Spanning ${input.areaSqFt.toLocaleString("en-IN")} ${input.areaUnit}${furn}, "${input.title || "this property"}" delivers strong natural light, practical layout efficiency, and convenient access to daily transit corridors and neighborhood amenities.`;
}

export function generateWhatsAppShareMessage(params: {
  property: AgentPropertyDTO;
  shareUrl: string;
  sender: AgentSummary;
  audience: "CUSTOMER" | "AGENT";
  customNote?: string;
}): string {
  const { property, shareUrl, sender, audience, customNote } = params;
  const price = formatInr(property.priceInr, property.listingType);
  const specs = [
    property.bedrooms ? `${property.bedrooms} BHK` : null,
    formatPropertyType(property.propertyType),
    `${property.areaSqFt.toLocaleString("en-IN")} ${property.areaUnit}`,
  ]
    .filter(Boolean)
    .join(" • ");

  if (audience === "CUSTOMER") {
    return [
      `🏡 *${property.title}*`,
      `📍 ${property.locality}, ${property.city}`,
      `💰 *${price}* (${property.listingType === "RENT" ? "For Rent" : "For Sale"})`,
      `📐 ${specs}`,
      customNote ? `\n💬 Note: ${customNote}` : null,
      `\n🔗 View full photos, details & location:\n${shareUrl}`,
      `\n— Shared by *${sender.name}* (${sender.agencyName})`,
    ]
      .filter(Boolean)
      .join("\n");
  }

  return [
    `🤝 *Co-Broker Property Share — ${property.title}*`,
    `📍 ${property.locality}, ${property.city}`,
    `💰 ${price} | ${specs}`,
    customNote ? `📝 ${customNote}` : null,
    `\n🔗 Inspect permitted profile & save to your PropSaathi inventory:\n${shareUrl}`,
    `\n— From ${sender.name} (${sender.agencyName})`,
  ]
    .filter(Boolean)
    .join("\n");
}
