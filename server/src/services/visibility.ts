import type {
  Agent,
  AgentShare,
  CustomerShareLink,
  Property,
  PropertyPrivateDetails,
  SavedInventory,
} from "@prisma/client";
import { obfuscateCoordinates } from "./geo.js";

export interface PhotoItem {
  id: string;
  url: string;
  caption?: string;
}

export interface AgentSummaryDTO {
  id: string;
  name: string;
  agencyName: string;
  avatarInitials: string;
  phone?: string;
  whatsapp?: string;
}

export interface PropertyPrivateDTO {
  ownerName: string | null;
  ownerPhone: string | null;
  acquisitionSource: string | null;
  negotiationNotes: string | null;
  internalNotes: string | null;
  minAcceptableInr: number | null;
}

export interface AgentPropertyDTO {
  id: string;
  title: string;
  description: string;
  listingType: string;
  propertyType: string;
  priceInr: number;
  areaSqFt: number;
  areaUnit: string;
  bedrooms: number | null;
  bathrooms: number | null;
  furnishing: string | null;
  amenities: string[];
  locality: string;
  city: string;
  addressLine: string | null;
  latitude: number;
  longitude: number;
  locationPrivacy: string;
  isApproximateLocation: boolean;
  availability: string;
  allowOnwardShare: boolean;
  photos: PhotoItem[];
  createdAt: string;
  updatedAt: string;

  // Context-dependent metadata
  distanceKm?: number;
  sourceType: "OWN" | "SAVED_NETWORK" | "SHARED_INBOX";
  canEdit: boolean;
  canShareOnward: boolean;
  isSaved: boolean;

  // Attribution: hidden in presentationMode
  originalAgent: AgentSummaryDTO | null;
  sharedByAgent: AgentSummaryDTO | null;
  shareId: string | null;

  // Strictly only populated for Original Listing Agent when NOT in presentationMode
  privateDetails: PropertyPrivateDTO | null;

  // Strictly only populated for Receiving Agent B's own notes when NOT in presentationMode
  personalNotes: string | null;
}

export interface CustomerPropertyDTO {
  token: string;
  status: "ACTIVE" | "UNAVAILABLE";
  statusMessage?: string;
  property?: {
    id: string;
    title: string;
    description: string;
    listingType: string;
    propertyType: string;
    priceInr: number;
    areaSqFt: number;
    areaUnit: string;
    bedrooms: number | null;
    bathrooms: number | null;
    furnishing: string | null;
    amenities: string[];
    locality: string;
    city: string;
    addressLine: string | null;
    latitude: number;
    longitude: number;
    isApproximateLocation: boolean;
    availability: string;
    photos: PhotoItem[];
    updatedAt: string;
  };
  customNote?: string | null;
  // B-as-contact rule: Customer sees ONLY the sharing agent (B), NEVER Original Agent A!
  contactAgent?: AgentSummaryDTO;
}

export type HydratedProperty = Property & {
  originalAgent: Pick<
    Agent,
    "id" | "name" | "agencyName" | "avatarInitials" | "phone" | "whatsapp"
  >;
  privateDetails?: PropertyPrivateDetails | null;
};

export function parseJsonArray<T>(raw: string, fallback: T[] = []): T[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function appendShareTokenToPhotos(
  photos: PhotoItem[],
  shareToken?: string,
): PhotoItem[] {
  if (!shareToken) return photos;
  return photos.map((p) => {
    if (p.url.startsWith("/api/media/")) {
      const sep = p.url.includes("?") ? "&" : "?";
      return { ...p, url: `${p.url}${sep}shareToken=${encodeURIComponent(shareToken)}` };
    }
    return p;
  });
}

export function serializePropertyForAgent(params: {
  property: HydratedProperty;
  viewerAgentId: string;
  activeShare?: (AgentShare & {
    fromAgent: Pick<Agent, "id" | "name" | "agencyName" | "avatarInitials">;
  }) | null;
  savedEntry?: SavedInventory | null;
  presentationMode?: boolean;
  distanceKm?: number;
}): AgentPropertyDTO | null {
  const {
    property,
    viewerAgentId,
    activeShare,
    savedEntry,
    presentationMode = false,
    distanceKm,
  } = params;

  const isOwner = property.originalAgentId === viewerAgentId;
  const hasActiveShare =
    Boolean(activeShare) &&
    activeShare?.status === "ACTIVE" &&
    (activeShare.toAgentId === viewerAgentId || activeShare.toAgentId === null);

  // Server-enforced authorization boundary
  if (!isOwner && !hasActiveShare) {
    return null;
  }

  const photos = parseJsonArray<PhotoItem>(property.photos, []);
  const amenities = parseJsonArray<string>(property.amenities, []);

  // Determine effective location precision
  const enforceApproximate =
    property.locationPrivacy === "APPROXIMATE" && (!isOwner || presentationMode);

  const coords = enforceApproximate
    ? obfuscateCoordinates(
        property.id,
        property.latitude,
        property.longitude,
        property.locality,
      )
    : { latitude: property.latitude, longitude: property.longitude };

  const sourceType: AgentPropertyDTO["sourceType"] = isOwner
    ? "OWN"
    : savedEntry
      ? "SAVED_NETWORK"
      : "SHARED_INBOX";

  // In Presentation Mode, hide internal privateDetails, personalNotes, and original-broker attribution
  const privateDetails: PropertyPrivateDTO | null =
    isOwner && !presentationMode && property.privateDetails
      ? {
          ownerName: property.privateDetails.ownerName,
          ownerPhone: property.privateDetails.ownerPhone,
          acquisitionSource: property.privateDetails.acquisitionSource,
          negotiationNotes: property.privateDetails.negotiationNotes,
          internalNotes: property.privateDetails.internalNotes,
          minAcceptableInr: property.privateDetails.minAcceptableInr,
        }
      : null;

  const personalNotes =
    !isOwner && !presentationMode && savedEntry
      ? savedEntry.personalNotes
      : null;

  const originalAgent: AgentSummaryDTO | null = presentationMode
    ? null
    : {
        id: property.originalAgent.id,
        name: property.originalAgent.name,
        agencyName: property.originalAgent.agencyName,
        avatarInitials: property.originalAgent.avatarInitials,
      };

  const sharedByAgent: AgentSummaryDTO | null =
    !presentationMode && activeShare?.fromAgent
      ? {
          id: activeShare.fromAgent.id,
          name: activeShare.fromAgent.name,
          agencyName: activeShare.fromAgent.agencyName,
          avatarInitials: activeShare.fromAgent.avatarInitials,
        }
      : null;

  return {
    id: property.id,
    title: property.title,
    description: property.description,
    listingType: property.listingType,
    propertyType: property.propertyType,
    priceInr: property.priceInr,
    areaSqFt: property.areaSqFt,
    areaUnit: property.areaUnit,
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    furnishing: property.furnishing,
    amenities,
    locality: property.locality,
    city: property.city,
    addressLine: enforceApproximate ? null : property.addressLine,
    latitude: coords.latitude,
    longitude: coords.longitude,
    locationPrivacy: property.locationPrivacy,
    isApproximateLocation: enforceApproximate,
    availability: property.availability,
    allowOnwardShare: property.allowOnwardShare,
    photos,
    createdAt: property.createdAt.toISOString(),
    updatedAt: property.updatedAt.toISOString(),
    distanceKm,
    sourceType,
    canEdit: isOwner && !presentationMode,
    canShareOnward: isOwner || (hasActiveShare && property.allowOnwardShare),
    isSaved: isOwner || Boolean(savedEntry),
    originalAgent,
    sharedByAgent,
    shareId: activeShare?.id ?? null,
    privateDetails,
    personalNotes,
  };
}

export function serializePropertyForCustomer(params: {
  link: CustomerShareLink & {
    property: Property;
    sharingAgent: Pick<
      Agent,
      "id" | "name" | "agencyName" | "avatarInitials" | "phone" | "whatsapp"
    >;
    viaAgentShare?: Pick<AgentShare, "id" | "status"> | null;
  };
}): CustomerPropertyDTO {
  const { link } = params;

  const isRevoked =
    link.status !== "ACTIVE" ||
    (link.viaAgentShareId !== null && link.viaAgentShare?.status !== "ACTIVE");

  if (isRevoked) {
    return {
      token: link.token,
      status: "UNAVAILABLE",
      statusMessage:
        "This shared property link is no longer active or has been revoked by the agent.",
    };
  }

  const prop = link.property;
  const isUnavailable = ["SOLD", "RENTED", "WITHDRAWN"].includes(
    prop.availability,
  );
  if (isUnavailable) {
    return {
      token: link.token,
      status: "UNAVAILABLE",
      statusMessage: `This property is currently marked as ${prop.availability.toLowerCase()} and is no longer available.`,
    };
  }

  const photos = appendShareTokenToPhotos(
    parseJsonArray<PhotoItem>(prop.photos, []),
    link.token,
  );
  const amenities = parseJsonArray<string>(prop.amenities, []);
  const isApprox = prop.locationPrivacy === "APPROXIMATE";
  const coords = isApprox
    ? obfuscateCoordinates(prop.id, prop.latitude, prop.longitude, prop.locality)
    : { latitude: prop.latitude, longitude: prop.longitude };

  return {
    token: link.token,
    status: "ACTIVE",
    customNote: link.customNote,
    property: {
      id: prop.id,
      title: prop.title,
      description: prop.description,
      listingType: prop.listingType,
      propertyType: prop.propertyType,
      priceInr: prop.priceInr,
      areaSqFt: prop.areaSqFt,
      areaUnit: prop.areaUnit,
      bedrooms: prop.bedrooms,
      bathrooms: prop.bathrooms,
      furnishing: prop.furnishing,
      amenities,
      locality: prop.locality,
      city: prop.city,
      addressLine: isApprox ? null : prop.addressLine,
      latitude: coords.latitude,
      longitude: coords.longitude,
      isApproximateLocation: isApprox,
      availability: prop.availability,
      photos,
      updatedAt: prop.updatedAt.toISOString(),
    },
    // B-as-contact rule: Original Agent A is NEVER returned here.
    contactAgent: {
      id: link.sharingAgent.id,
      name: link.sharingAgent.name,
      agencyName: link.sharingAgent.agencyName,
      avatarInitials: link.sharingAgent.avatarInitials,
      phone: link.sharingAgent.phone,
      whatsapp: link.sharingAgent.whatsapp,
    },
  };
}
