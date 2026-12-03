import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prisma } from "../src/lib/prisma.js";
import { hashPassword } from "../src/services/auth.js";

function createArchitecturalSvg(params: {
  title: string;
  subtitle: string;
  accent: string;
  bgFrom: string;
  bgTo: string;
  badge: string;
}): string {
  const { title, subtitle, accent, bgFrom, bgTo, badge } = params;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 720" width="1200" height="720">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bgFrom}"/>
      <stop offset="100%" stop-color="${bgTo}"/>
    </linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0.32"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="720" fill="url(#sky)"/>
  <circle cx="980" cy="140" r="88" fill="#ffffff" fill-opacity="0.35"/>
  <path d="M0 570 Q300 520 620 560 T1200 535 L1200 720 L0 720 Z" fill="${accent}" fill-opacity="0.14"/>
  <!-- Modern Architectural Elevation -->
  <g transform="translate(210,165)">
    <rect x="60" y="95" width="440" height="310" rx="16" fill="#ffffff" fill-opacity="0.9" stroke="${accent}" stroke-opacity="0.25" stroke-width="3"/>
    <rect x="460" y="45" width="260" height="360" rx="16" fill="#f8fafc" stroke="${accent}" stroke-opacity="0.3" stroke-width="3"/>
    <rect x="95" y="135" width="160" height="105" rx="8" fill="url(#glass)" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/>
    <rect x="280" y="135" width="145" height="105" rx="8" fill="url(#glass)" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/>
    <rect x="95" y="265" width="330" height="110" rx="8" fill="url(#glass)" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/>
    <rect x="495" y="85" width="190" height="80" rx="8" fill="url(#glass)" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/>
    <rect x="495" y="190" width="190" height="80" rx="8" fill="url(#glass)" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/>
    <rect x="545" y="300" width="90" height="105" rx="8" fill="${accent}" fill-opacity="0.85"/>
    <rect x="30" y="402" width="730" height="14" rx="7" fill="${accent}" fill-opacity="0.45"/>
  </g>
  <rect x="54" y="48" width="220" height="44" rx="22" fill="${accent}"/>
  <text x="164" y="76" font-family="system-ui, sans-serif" font-size="18" font-weight="700" fill="#ffffff" text-anchor="middle">${badge}</text>
  <rect x="54" y="590" width="660" height="86" rx="18" fill="#0f172a" fill-opacity="0.72"/>
  <text x="84" y="628" font-family="system-ui, sans-serif" font-size="26" font-weight="700" fill="#ffffff">${title}</text>
  <text x="84" y="658" font-family="system-ui, sans-serif" font-size="18" font-weight="500" fill="#cbd5e1">${subtitle}</text>
</svg>`;
}

function saveSeedPhoto(
  propertyId: string,
  filename: string,
  svgContent: string,
) {
  const uploadRoot = path.resolve(
    process.cwd(),
    process.env.UPLOAD_DIR || "./uploads",
  );
  const propDir = path.join(uploadRoot, "properties", propertyId);
  fs.mkdirSync(propDir, { recursive: true });
  fs.writeFileSync(path.join(propDir, filename), svgContent, "utf8");
  return {
    id: filename.replace(/\.[^.]+$/, ""),
    url: `/api/media/${encodeURIComponent(propertyId)}/${encodeURIComponent(filename)}`,
    caption: "Architectural Preview",
  };
}

export async function seed() {
  console.log("Seeding PropSaathi database with Hathoj & Jaipur inventory...");

  await prisma.customerInquiry.deleteMany();
  await prisma.customerShareLink.deleteMany();
  await prisma.savedInventory.deleteMany();
  await prisma.agentShare.deleteMany();
  await prisma.propertyPrivateDetails.deleteMany();
  await prisma.property.deleteMany();
  await prisma.agent.deleteMany();

  const pwHash = hashPassword("propsaathi123");

  const [raj, anita, vikram] = await Promise.all([
    prisma.agent.create({
      data: {
        id: "agent_raj",
        name: "Raj Mehta",
        email: "raj@propsaathi.in",
        phone: "+91 98290 44112",
        whatsapp: "919829044112",
        agencyName: "Mehta Realty Jaipur",
        city: "Jaipur",
        avatarInitials: "RM",
        passwordHash: pwHash,
      },
    }),
    prisma.agent.create({
      data: {
        id: "agent_anita",
        name: "Anita Shah",
        email: "anita@propsaathi.in",
        phone: "+91 98291 55220",
        whatsapp: "919829155220",
        agencyName: "Shah Estates West",
        city: "Jaipur",
        avatarInitials: "AS",
        passwordHash: pwHash,
      },
    }),
    prisma.agent.create({
      data: {
        id: "agent_vikram",
        name: "Vikram Rathore",
        email: "vikram@propsaathi.in",
        phone: "+91 97845 33019",
        whatsapp: "919784533019",
        agencyName: "PinkCity Homes",
        city: "Jaipur",
        avatarInitials: "VR",
        passwordHash: pwHash,
      },
    }),
  ]);

  const propsData = [
    {
      id: "prop_hathoj_villa",
      originalAgentId: raj.id,
      title: "Hathoj Enclave 3 BHK Villa",
      description:
        "JDA-approved east-facing modern villa 500m from Hathoj main circle with covered car parking, modular kitchen, and rooftop terrace.",
      listingType: "SALE",
      propertyType: "VILLA",
      priceInr: 7200000,
      areaSqFt: 1550,
      areaUnit: "sq ft",
      bedrooms: 3,
      bathrooms: 3,
      furnishing: "SEMI_FURNISHED",
      amenities: ["JDA Approved", "Covered Parking", "Modular Kitchen", "24x7 Water"],
      locality: "Hathoj",
      city: "Jaipur",
      addressLine: "Plot 14, Hathoj Enclave, Kalwar Road",
      latitude: 26.9572,
      longitude: 75.7061,
      locationPrivacy: "EXACT",
      availability: "AVAILABLE",
      allowOnwardShare: true,
      palette: { accent: "#0f766e", bgFrom: "#ccfbf1", bgTo: "#e2e8f0", badge: "0.5 km • Hathoj" },
      privateDetails: {
        ownerName: "Mahendra Singh Chouhan",
        ownerPhone: "+91 94140 88211",
        acquisitionSource: "Direct Owner Walk-in",
        negotiationNotes: "Owner willing to close around ₹69.5 L for quick registry.",
        internalNotes: "Keys with watchman; confirm visit 2 hours prior.",
        minAcceptableInr: 6900000,
      },
    },
    {
      id: "prop_courtyard",
      originalAgentId: raj.id,
      title: "The Courtyard Residences",
      description:
        "A bright corner 3 BHK apartment with a generous balcony, open living space, and garden-facing outlook off Hathoj-Kalwar Link Road.",
      listingType: "SALE",
      propertyType: "APARTMENT",
      priceInr: 8800000,
      areaSqFt: 1480,
      areaUnit: "sq ft",
      bedrooms: 3,
      bathrooms: 3,
      furnishing: "SEMI_FURNISHED",
      amenities: ["Corner Unit", "Lift", "Clubhouse", "Power Backup"],
      locality: "Hathoj",
      city: "Jaipur",
      addressLine: "Tower B-402, Courtyard Residences, Hathoj",
      latitude: 26.9461,
      longitude: 75.7112,
      locationPrivacy: "EXACT",
      availability: "AVAILABLE",
      allowOnwardShare: true,
      palette: { accent: "#0d9488", bgFrom: "#d1fae5", bgTo: "#f1f5f9", badge: "1.2 km • Hathoj" },
      privateDetails: {
        ownerName: "Suresh Agarwal",
        ownerPhone: "+91 98280 11904",
        acquisitionSource: "Past Buyer Referral",
        negotiationNotes: "Firm above ₹85 L; loan already approved by SBI.",
        internalNotes: "Confirm viewing a day in advance.",
        minAcceptableInr: 8500000,
      },
    },
    {
      id: "prop_gokulpura_greens",
      originalAgentId: anita.id,
      title: "Gokulpura Greens 2 BHK",
      description:
        "Thoughtfully planned 2 BHK apartment overlooking landscaped gardens near Hathoj-Gokulpura border, ideal for young families.",
      listingType: "SALE",
      propertyType: "APARTMENT",
      priceInr: 4600000,
      areaSqFt: 1080,
      areaUnit: "sq ft",
      bedrooms: 2,
      bathrooms: 2,
      furnishing: "UNFURNISHED",
      amenities: ["Garden View", "Gated Society", "CCTV", "Reserved Parking"],
      locality: "Gokulpura",
      city: "Jaipur",
      addressLine: "Flat 301, Gokulpura Greens, Kalwar Road",
      latitude: 26.9412,
      longitude: 75.7131,
      locationPrivacy: "EXACT",
      availability: "AVAILABLE",
      allowOnwardShare: true,
      palette: { accent: "#0284c7", bgFrom: "#e0f2fe", bgTo: "#f8fafc", badge: "1.7 km • Network" },
      privateDetails: {
        ownerName: "Kavita Sharma (Anita Private)",
        ownerPhone: "+91 99299 77312",
        acquisitionSource: "Anita Exclusive Mandate",
        negotiationNotes: "Brokerage 2% each side; minimum ₹44.5 L.",
        internalNotes: "Do not share owner contact with co-brokers.",
        minAcceptableInr: 4450000,
      },
    },
    {
      id: "prop_hathoj_commercial",
      originalAgentId: raj.id,
      title: "Hathoj Main Road Commercial Plot",
      description:
        "Prime 80-ft wide road facing commercial plot near Hathoj Circle, suited for showroom, clinic, or retail complex.",
      listingType: "SALE",
      propertyType: "PLOT",
      priceInr: 11500000,
      areaSqFt: 2250,
      areaUnit: "sq ft",
      bedrooms: null,
      bathrooms: null,
      furnishing: null,
      amenities: ["80 ft Road", "Corner Access", "Commercial Patta"],
      locality: "Hathoj",
      city: "Jaipur",
      addressLine: "Plot C-7, Hathoj Main Kalwar Highway",
      latitude: 26.9635,
      longitude: 75.6915,
      locationPrivacy: "EXACT",
      availability: "AVAILABLE",
      allowOnwardShare: true,
      palette: { accent: "#7c3aed", bgFrom: "#ede9fe", bgTo: "#f1f5f9", badge: "1.5 km • Commercial" },
      privateDetails: {
        ownerName: "Harish Khandelwal",
        ownerPhone: "+91 98290 66001",
        acquisitionSource: "Local Landowner Network",
        negotiationNotes: "Part white/registry flexible; open to serious offers.",
        internalNotes: "Patta verified in office file #H-22.",
        minAcceptableInr: 10800000,
      },
    },
    {
      id: "prop_kardhani_rent",
      originalAgentId: vikram.id,
      title: "Kardhani Modern 2 BHK Flat",
      description:
        "Newly painted semi-furnished 2 BHK rental unit with split AC points, wardrobes, and easy access to Hathoj & Kalwar Road.",
      listingType: "RENT",
      propertyType: "APARTMENT",
      priceInr: 18500,
      areaSqFt: 1020,
      areaUnit: "sq ft",
      bedrooms: 2,
      bathrooms: 2,
      furnishing: "SEMI_FURNISHED",
      amenities: ["Wardrobes", "Balcony", "Covered Scooter Parking"],
      locality: "Kardhani",
      city: "Jaipur",
      addressLine: "D-214, Kardhani Scheme, Govindpura",
      latitude: 26.9598,
      longitude: 75.7195,
      locationPrivacy: "EXACT",
      availability: "AVAILABLE",
      allowOnwardShare: true,
      palette: { accent: "#d97706", bgFrom: "#fef3c7", bgTo: "#f8fafc", badge: "1.8 km • For Rent" },
      privateDetails: {
        ownerName: "Deepak Yadav (Vikram Private)",
        ownerPhone: "+91 96600 12445",
        acquisitionSource: "Vikram Landlord List",
        negotiationNotes: "Family or working professionals preferred; 1 month deposit.",
        internalNotes: "Vikram handles tenant agreement directly.",
        minAcceptableInr: 17500,
      },
    },
    {
      id: "prop_kalwar_studio",
      originalAgentId: raj.id,
      title: "Skyline Studio Kalwar Road",
      description:
        "Compact high-yield 1 BHK studio apartment near Kalwar Road junction (2.6 km from Hathoj), ready for immediate possession.",
      listingType: "SALE",
      propertyType: "STUDIO",
      priceInr: 3400000,
      areaSqFt: 640,
      areaUnit: "sq ft",
      bedrooms: 1,
      bathrooms: 1,
      furnishing: "FURNISHED",
      amenities: ["Furnished", "Lift", "High Rental Yield"],
      locality: "Kalwar Road",
      city: "Jaipur",
      addressLine: "Suite 504, Skyline Plaza, Kalwar Road",
      latitude: 26.9492,
      longitude: 75.7285,
      locationPrivacy: "EXACT",
      availability: "AVAILABLE",
      allowOnwardShare: true,
      palette: { accent: "#059669", bgFrom: "#d1fae5", bgTo: "#e0f2fe", badge: "2.6 km • Ready" },
      privateDetails: {
        ownerName: "Neha Bansal",
        ownerPhone: "+91 98295 33991",
        acquisitionSource: "Builder Inventory Tie-up",
        negotiationNotes: "Builder offering ₹1 L festive discount.",
        internalNotes: "Key in Raj Mehta office drawer.",
        minAcceptableInr: 3250000,
      },
    },
    {
      id: "prop_jhotwara_duplex",
      originalAgentId: anita.id,
      title: "Oakwood Garden Villa Jhotwara",
      description:
        "Spacious 4 BHK independent duplex villa with private lawn, covered two-car porch, and sunlit double-height living room.",
      listingType: "SALE",
      propertyType: "VILLA",
      priceInr: 14500000,
      areaSqFt: 2400,
      areaUnit: "sq ft",
      bedrooms: 4,
      bathrooms: 4,
      furnishing: "FURNISHED",
      amenities: ["Private Garden", "2-Car Porch", "Solar Water Heater", "Modular Kitchen"],
      locality: "Jhotwara",
      city: "Jaipur",
      addressLine: "18, Oakwood Enclave, Jhotwara",
      latitude: 26.9426,
      longitude: 75.7478,
      locationPrivacy: "EXACT",
      availability: "AVAILABLE",
      allowOnwardShare: true,
      palette: { accent: "#0f766e", bgFrom: "#fef3c7", bgTo: "#d1fae5", badge: "4.6 km • Luxury" },
      privateDetails: {
        ownerName: "Dr. Pradeep Mathur",
        ownerPhone: "+91 94142 90011",
        acquisitionSource: "Anita NRI Client",
        negotiationNotes: "Flexible possession timeline; ₹1.40 Cr floor.",
        internalNotes: "NRI owner visits weekends only.",
        minAcceptableInr: 14000000,
      },
    },
    {
      id: "prop_sirsi_approx",
      originalAgentId: raj.id,
      title: "Sirsi Orchid Private Villa",
      description:
        "Ultra-private gated 4 BHK residence off Sirsi Road with landscaped courtyard and acoustic glazing. Approximate pin shown to network & buyers.",
      listingType: "SALE",
      propertyType: "VILLA",
      priceInr: 16800000,
      areaSqFt: 2650,
      areaUnit: "sq ft",
      bedrooms: 4,
      bathrooms: 5,
      furnishing: "FURNISHED",
      amenities: ["Gated Villa", "Home Automation", "Private Terrace"],
      locality: "Sirsi Road",
      city: "Jaipur",
      addressLine: "Villa 3, Orchid Estates, Sirsi Road",
      latitude: 26.9154,
      longitude: 75.7135,
      locationPrivacy: "APPROXIMATE",
      availability: "AVAILABLE",
      allowOnwardShare: false,
      palette: { accent: "#be185d", bgFrom: "#fce7f3", bgTo: "#f1f5f9", badge: "4.4 km • Approx Pin" },
      privateDetails: {
        ownerName: "Raghavendra Singh",
        ownerPhone: "+91 98290 00771",
        acquisitionSource: "Confidential HNI Mandate",
        negotiationNotes: "Strictly verified buyers only.",
        internalNotes: "Location privacy set to APPROXIMATE; no onward sharing.",
        minAcceptableInr: 16200000,
      },
    },
    {
      id: "prop_vaishali_private",
      originalAgentId: anita.id,
      title: "Vaishali Crest 3 BHK (Private to Anita)",
      description:
        "Exclusive penthouse apartment in Vaishali Nagar kept private to Anita Shah's own inventory.",
      listingType: "SALE",
      propertyType: "APARTMENT",
      priceInr: 9400000,
      areaSqFt: 1620,
      areaUnit: "sq ft",
      bedrooms: 3,
      bathrooms: 3,
      furnishing: "FURNISHED",
      amenities: ["Terrace Deck", "Clubhouse", "Gym"],
      locality: "Vaishali Nagar",
      city: "Jaipur",
      addressLine: "PH-2, Vaishali Crest, Vaishali Nagar",
      latitude: 26.9124,
      longitude: 75.7438,
      locationPrivacy: "EXACT",
      availability: "AVAILABLE",
      allowOnwardShare: true,
      palette: { accent: "#2563eb", bgFrom: "#dbeafe", bgTo: "#f8fafc", badge: "Private Mandate" },
      privateDetails: {
        ownerName: "Meenakshi Jain",
        ownerPhone: "+91 98291 10293",
        acquisitionSource: "Direct Mandate",
        negotiationNotes: "Not yet shared with co-brokers.",
        internalNotes: "Test item: invisible to Raj & Vikram.",
        minAcceptableInr: 9000000,
      },
    },
    {
      id: "prop_hathoj_sold",
      originalAgentId: raj.id,
      title: "Hathoj West Sold Bungalow",
      description:
        "Recently closed 3 BHK independent bungalow in Hathoj West — retained in records as sold reference.",
      listingType: "SALE",
      propertyType: "INDEPENDENT_HOUSE",
      priceInr: 8200000,
      areaSqFt: 1500,
      areaUnit: "sq ft",
      bedrooms: 3,
      bathrooms: 3,
      furnishing: "SEMI_FURNISHED",
      amenities: ["Porch", "Store Room"],
      locality: "Hathoj",
      city: "Jaipur",
      addressLine: "Plot 9, Hathoj West",
      latitude: 26.951,
      longitude: 75.698,
      locationPrivacy: "EXACT",
      availability: "SOLD",
      allowOnwardShare: false,
      palette: { accent: "#64748b", bgFrom: "#e2e8f0", bgTo: "#f8fafc", badge: "Sold Archive" },
      privateDetails: {
        ownerName: "Kailash Verma",
        ownerPhone: "+91 98290 55432",
        acquisitionSource: "Direct",
        negotiationNotes: "Closed at ₹80.5 L.",
        internalNotes: "Excluded from active inventory by default.",
        minAcceptableInr: 8050000,
      },
    },
  ];

  for (const item of propsData) {
    const svg = createArchitecturalSvg({
      title: item.title,
      subtitle: `${item.locality}, ${item.city} • ${item.areaSqFt} ${item.areaUnit}`,
      accent: item.palette.accent,
      bgFrom: item.palette.bgFrom,
      bgTo: item.palette.bgTo,
      badge: item.palette.badge,
    });
    const photo = saveSeedPhoto(item.id, "cover.svg", svg);

    await prisma.property.create({
      data: {
        id: item.id,
        originalAgentId: item.originalAgentId,
        title: item.title,
        description: item.description,
        listingType: item.listingType,
        propertyType: item.propertyType,
        priceInr: item.priceInr,
        areaSqFt: item.areaSqFt,
        areaUnit: item.areaUnit,
        bedrooms: item.bedrooms,
        bathrooms: item.bathrooms,
        furnishing: item.furnishing,
        amenities: JSON.stringify(item.amenities),
        locality: item.locality,
        city: item.city,
        addressLine: item.addressLine,
        latitude: item.latitude,
        longitude: item.longitude,
        locationPrivacy: item.locationPrivacy,
        availability: item.availability,
        allowOnwardShare: item.allowOnwardShare,
        photos: JSON.stringify([photo]),
        privateDetails: {
          create: item.privateDetails,
        },
      },
    });
  }

  // Share 1: Anita shares Gokulpura Greens (1.7 km from Hathoj) with Raj -> Raj ALREADY SAVED IT
  const shareGokulpura = await prisma.agentShare.create({
    data: {
      id: "share_anita_raj_gokulpura",
      propertyId: "prop_gokulpura_greens",
      fromAgentId: anita.id,
      toAgentId: raj.id,
      inviteToken: "ag_demo_gokulpura",
      note: "Clean 2 BHK near Hathoj border — ready for family buyers under 50L.",
      status: "ACTIVE",
    },
  });

  await prisma.savedInventory.create({
    data: {
      agentId: raj.id,
      propertyId: "prop_gokulpura_greens",
      viaShareId: shareGokulpura.id,
      personalNotes: "Good option for Sharma family if they increase budget to 46L.",
    },
  });

  // Share 2: Anita shares Oakwood Garden Villa Jhotwara with Raj -> Raj ALREADY SAVED IT
  const shareOakwood = await prisma.agentShare.create({
    data: {
      id: "share_anita_raj_oakwood",
      propertyId: "prop_jhotwara_duplex",
      fromAgentId: anita.id,
      toAgentId: raj.id,
      inviteToken: "ag_demo_oakwood",
      note: "4 BHK duplex in Jhotwara — 4.6 km from Hathoj.",
      status: "ACTIVE",
    },
  });

  await prisma.savedInventory.create({
    data: {
      agentId: raj.id,
      propertyId: "prop_jhotwara_duplex",
      viaShareId: shareOakwood.id,
      personalNotes: "Visit slot available Saturday morning via Anita.",
    },
  });

  // Share 3: Vikram shares Kardhani Modern 2 BHK Rental with Raj -> INBOX (not yet saved by Raj!)
  await prisma.agentShare.create({
    data: {
      id: "share_vikram_raj_kardhani",
      propertyId: "prop_kardhani_rent",
      fromAgentId: vikram.id,
      toAgentId: raj.id,
      inviteToken: "ag_demo_kardhani",
      note: "1.8 km from Hathoj — fresh rental inventory!",
      status: "ACTIVE",
    },
  });

  // Customer Share Link: Raj shares Anita's Gokulpura Greens with a customer (B-as-contact rule!)
  await prisma.customerShareLink.create({
    data: {
      id: "cust_link_demo",
      token: "ps_demo_hathoj_customer",
      propertyId: "prop_gokulpura_greens",
      sharingAgentId: raj.id,
      viaAgentShareId: shareGokulpura.id,
      customerName: "Rohan & Priya",
      customNote: "Shortlisted this 2 BHK near Hathoj for your weekend visit.",
      status: "ACTIVE",
      viewCount: 3,
    },
  });

  console.log("Seed complete! Demo accounts:");
  console.log("  raj@propsaathi.in / propsaathi123");
  console.log("  anita@propsaathi.in / propsaathi123");
  console.log("  vikram@propsaathi.in / propsaathi123");
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  seed()
    .catch((err) => {
      console.error(err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
