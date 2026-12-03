export interface LocalityPreset {
  name: string;
  city: string;
  latitude: number;
  longitude: number;
  aliases?: string[];
}

export const LOCALITIES: LocalityPreset[] = [
  {
    name: "Hathoj",
    city: "Jaipur",
    latitude: 26.9536,
    longitude: 75.7024,
    aliases: ["hathod", "hathoj kalwar road", "hathoj mode"],
  },
  {
    name: "Gokulpura",
    city: "Jaipur",
    latitude: 26.9395,
    longitude: 75.7145,
    aliases: ["gokulpura kalwar road"],
  },
  {
    name: "Kardhani",
    city: "Jaipur",
    latitude: 26.9565,
    longitude: 75.7168,
    aliases: ["kardhani scheme", "govindpura"],
  },
  {
    name: "Kalwar Road",
    city: "Jaipur",
    latitude: 26.9498,
    longitude: 75.7245,
    aliases: ["kalwar"],
  },
  {
    name: "Jhotwara",
    city: "Jaipur",
    latitude: 26.9426,
    longitude: 75.7478,
  },
  {
    name: "Sirsi Road",
    city: "Jaipur",
    latitude: 26.9154,
    longitude: 75.7135,
    aliases: ["sirsi"],
  },
  {
    name: "Vaishali Nagar",
    city: "Jaipur",
    latitude: 26.9124,
    longitude: 75.7438,
    aliases: ["vaishali"],
  },
  {
    name: "Ajmer Road",
    city: "Jaipur",
    latitude: 26.8878,
    longitude: 75.7285,
  },
  {
    name: "Nirman Nagar",
    city: "Jaipur",
    latitude: 26.8856,
    longitude: 75.7512,
  },
  {
    name: "Mansarovar",
    city: "Jaipur",
    latitude: 26.8682,
    longitude: 75.7634,
  },
  {
    name: "Vidyadhar Nagar",
    city: "Jaipur",
    latitude: 26.9632,
    longitude: 75.7782,
    aliases: ["sikar road"],
  },
  {
    name: "Bani Park",
    city: "Jaipur",
    latitude: 26.9278,
    longitude: 75.7924,
  },
  {
    name: "C-Scheme",
    city: "Jaipur",
    latitude: 26.9061,
    longitude: 75.8027,
    aliases: ["c scheme"],
  },
  {
    name: "Malviya Nagar",
    city: "Jaipur",
    latitude: 26.8549,
    longitude: 75.8243,
  },
  {
    name: "Jagatpura",
    city: "Jaipur",
    latitude: 26.8355,
    longitude: 75.8624,
  },
];

const EARTH_RADIUS_KM = 6371;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 100) / 100;
}

export function getBoundingBox(lat: number, lng: number, radiusKm: number) {
  const latDelta = radiusKm / 111.32;
  const cosLat = Math.max(0.01, Math.cos(toRadians(lat)));
  const lngDelta = radiusKm / (111.32 * cosLat);
  return {
    minLat: lat - latDelta,
    maxLat: lat + latDelta,
    minLng: lng - lngDelta,
    maxLng: lng + lngDelta,
  };
}

export function findLocalityByName(name: string): LocalityPreset | undefined {
  const q = name.trim().toLowerCase();
  if (!q) return undefined;
  return LOCALITIES.find(
    (loc) =>
      loc.name.toLowerCase() === q ||
      loc.aliases?.some((a) => a.toLowerCase() === q) ||
      loc.name.toLowerCase().includes(q),
  );
}

export function searchLocalities(query: string): LocalityPreset[] {
  const q = query.trim().toLowerCase();
  if (!q) return LOCALITIES;
  return LOCALITIES.filter(
    (loc) =>
      loc.name.toLowerCase().includes(q) ||
      loc.city.toLowerCase().includes(q) ||
      loc.aliases?.some((a) => a.toLowerCase().includes(q)),
  );
}

/**
 * Deterministic ~350m approximation so non-owners never see exact house pin
 * when locationPrivacy === "APPROXIMATE".
 */
export function obfuscateCoordinates(
  propertyId: string,
  lat: number,
  lng: number,
  locality: string,
): { latitude: number; longitude: number } {
  const preset = findLocalityByName(locality);
  if (preset) {
    // Deterministic slight offset from locality centroid (max ~250m)
    let hash = 0;
    for (let i = 0; i < propertyId.length; i += 1) {
      hash = (hash * 31 + propertyId.charCodeAt(i)) % 10000;
    }
    const offsetLat = ((hash % 100) - 50) * 0.00004;
    const offsetLng = ((Math.floor(hash / 100) % 100) - 50) * 0.00004;
    return {
      latitude: Number((preset.latitude + offsetLat).toFixed(5)),
      longitude: Number((preset.longitude + offsetLng).toFixed(5)),
    };
  }
  return {
    latitude: Number(lat.toFixed(3)),
    longitude: Number(lng.toFixed(3)),
  };
}
