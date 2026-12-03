export interface Agent {
  id: string;
  name: string;
  email: string;
  phone: string;
  whatsapp: string;
  agencyName: string;
  city: string;
  avatarInitials: string;
}

export interface AgentSummary {
  id: string;
  name: string;
  agencyName: string;
  avatarInitials: string;
  phone?: string;
  whatsapp?: string;
}

export interface PhotoItem {
  id: string;
  url: string;
  caption?: string;
}

export interface PropertyPrivateDetails {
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
  listingType: "SALE" | "RENT";
  propertyType:
    | "APARTMENT"
    | "VILLA"
    | "PLOT"
    | "COMMERCIAL"
    | "INDEPENDENT_HOUSE"
    | "STUDIO";
  priceInr: number;
  areaSqFt: number;
  areaUnit: "sq ft" | "sq yd" | "sq m";
  bedrooms: number | null;
  bathrooms: number | null;
  furnishing: "UNFURNISHED" | "SEMI_FURNISHED" | "FURNISHED" | null;
  amenities: string[];
  locality: string;
  city: string;
  addressLine: string | null;
  latitude: number;
  longitude: number;
  locationPrivacy: "EXACT" | "APPROXIMATE";
  isApproximateLocation: boolean;
  availability: "AVAILABLE" | "UNDER_OFFER" | "SOLD" | "RENTED" | "WITHDRAWN";
  allowOnwardShare: boolean;
  photos: PhotoItem[];
  createdAt: string;
  updatedAt: string;
  distanceKm?: number;
  sourceType: "OWN" | "SAVED_NETWORK" | "SHARED_INBOX";
  canEdit: boolean;
  canShareOnward: boolean;
  isSaved: boolean;
  originalAgent: AgentSummary | null;
  sharedByAgent: AgentSummary | null;
  shareId: string | null;
  privateDetails: PropertyPrivateDetails | null;
  personalNotes: string | null;
}

export interface CustomerPropertyDTO {
  token: string;
  status: "ACTIVE" | "UNAVAILABLE";
  statusMessage?: string;
  customNote?: string | null;
  property?: {
    id: string;
    title: string;
    description: string;
    listingType: "SALE" | "RENT";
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
  contactAgent?: AgentSummary;
}

export interface LocalityPreset {
  name: string;
  city: string;
  latitude: number;
  longitude: number;
  aliases?: string[];
}

export interface GeoSummary {
  totalMatches: number;
  ownCount: number;
  networkCount: number;
  avgPricePerSqFt: number;
  minPriceInr: number;
  maxPriceInr: number;
}

export interface GeoFilterState {
  q: string;
  locality: string;
  centerLat: number | null;
  centerLng: number | null;
  centerLabel: string;
  radiusKm: number | null;
  listingType: "ALL" | "SALE" | "RENT";
  propertyType: string;
  bedrooms: string;
  maxPriceInr: string;
  source: "all" | "own" | "network";
  includeUnavailable: boolean;
}
