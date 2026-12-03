import "dotenv/config";
import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { signSessionToken } from "../src/services/auth.js";

const app = createApp();

const rajToken = signSessionToken("agent_raj");
const anitaToken = signSessionToken("agent_anita");
const vikramToken = signSessionToken("agent_vikram");

const createdPropertyIds: string[] = [];

afterAll(async () => {
  if (createdPropertyIds.length > 0) {
    await prisma.property.deleteMany({
      where: { id: { in: createdPropertyIds } },
    });
  }
  await prisma.$disconnect();
});

describe("PropSaathi Core Acceptance & Geo-Radius Suite", () => {
  it("Scenario 1 & 4: Private unshared property is invisible to other agents and privateDetails are stripped", async () => {
    // Anita owns prop_vaishali_private (not shared with Raj)
    const rajDetail = await request(app)
      .get("/api/properties/prop_vaishali_private")
      .set("Authorization", `Bearer ${rajToken}`);
    expect(rajDetail.status).toBe(403);

    const rajList = await request(app)
      .get("/api/properties")
      .set("Authorization", `Bearer ${rajToken}`);
    expect(rajList.status).toBe(200);
    const found = rajList.body.properties.find(
      (p: any) => p.id === "prop_vaishali_private",
    );
    expect(found).toBeUndefined();

    // Media file on unshared property is also protected
    const mediaAttempt = await request(app)
      .get("/api/media/prop_vaishali_private/cover.svg")
      .set("Authorization", `Bearer ${rajToken}`);
    expect(mediaAttempt.status).toBe(403);
  });

  it("Flagship Geo-Radius: Locality-only filters exact locality first, then radius expands around center", async () => {
    // Step 1: Locality selected without radius -> only Hathoj properties
    const resLocalityOnly = await request(app)
      .get("/api/properties?locality=Hathoj")
      .set("Authorization", `Bearer ${rajToken}`);
    expect(resLocalityOnly.status).toBe(200);
    expect(resLocalityOnly.body.geo.active).toBe(false);
    const propsLocalityOnly = resLocalityOnly.body.properties as any[];
    expect(propsLocalityOnly.length).toBe(3);
    for (const p of propsLocalityOnly) {
      expect(p.locality).toBe("Hathoj");
    }

    // Step 2: Locality + 2km radius -> all properties within 2km of Hathoj (including Gokulpura at 1.7km)
    const res2km = await request(app)
      .get("/api/properties?locality=Hathoj&radiusKm=2")
      .set("Authorization", `Bearer ${rajToken}`);

    expect(res2km.status).toBe(200);
    expect(res2km.body.geo.active).toBe(true);
    expect(res2km.body.geo.centerLabel).toBe("Hathoj");
    expect(res2km.body.geo.radiusKm).toBe(2);

    const props2km = res2km.body.properties as any[];
    expect(props2km.length).toBeGreaterThanOrEqual(4);
    for (const p of props2km) {
      expect(p.distanceKm).toBeLessThanOrEqual(2);
      expect(["AVAILABLE", "UNDER_OFFER"]).toContain(p.availability);
    }

    // Kalwar Studio (2.6km) and Jhotwara (4.6km) must NOT appear in 2km
    expect(props2km.some((p) => p.id === "prop_kalwar_studio")).toBe(false);
    expect(props2km.some((p) => p.id === "prop_jhotwara_duplex")).toBe(false);
    // Sold Hathoj bungalow excluded by default
    expect(props2km.some((p) => p.id === "prop_hathoj_sold")).toBe(false);

    // Expanding to 5km includes Kalwar Studio & Jhotwara Duplex
    const res5km = await request(app)
      .get("/api/properties?locality=Hathoj&radiusKm=5")
      .set("Authorization", `Bearer ${rajToken}`);
    expect(res5km.status).toBe(200);
    const props5km = res5km.body.properties as any[];
    expect(props5km.some((p) => p.id === "prop_kalwar_studio")).toBe(true);
    expect(props5km.some((p) => p.id === "prop_jhotwara_duplex")).toBe(true);
  });

  it("Scenarios 2, 3, 5, 6, 8, 9: Full A -> B -> Customer lifecycle, updates, B-as-contact, and cascading revocation", async () => {
    // 1. Anita (A) creates a new property with private details
    const createRes = await request(app)
      .post("/api/properties")
      .set("Authorization", `Bearer ${anitaToken}`)
      .send({
        title: "Hathoj Test Courtyard 3BHK",
        description: "Test property for lifecycle verification in Hathoj.",
        listingType: "SALE",
        propertyType: "APARTMENT",
        priceInr: 7600000,
        areaSqFt: 1450,
        areaUnit: "sq ft",
        bedrooms: 3,
        locality: "Hathoj",
        city: "Jaipur",
        latitude: 26.954,
        longitude: 75.704,
        locationPrivacy: "EXACT",
        privateDetails: {
          ownerName: "Secret Owner Name",
          ownerPhone: "+91 99999 00000",
          internalNotes: "Do not disclose floor price",
        },
      });
    expect(createRes.status).toBe(201);
    const propId = createRes.body.property.id as string;
    createdPropertyIds.push(propId);
    expect(createRes.body.property.privateDetails.ownerName).toBe(
      "Secret Owner Name",
    );

    // 2. Anita shares with Vikram (B)
    const shareRes = await request(app)
      .post("/api/shares/agent")
      .set("Authorization", `Bearer ${anitaToken}`)
      .send({ propertyId: propId, toAgentId: "agent_vikram" });
    expect(shareRes.status).toBe(201);
    const shareId = shareRes.body.share.id as string;

    // 3. Vikram saves twice -> deduplicated single entry & A's private fields stripped
    const save1 = await request(app)
      .post(`/api/properties/${propId}/save`)
      .set("Authorization", `Bearer ${vikramToken}`);
    expect(save1.status).toBe(201);

    const save2 = await request(app)
      .post(`/api/properties/${propId}/save`)
      .set("Authorization", `Bearer ${vikramToken}`);
    expect(save2.status).toBe(201);

    const vikramList = await request(app)
      .get("/api/properties")
      .set("Authorization", `Bearer ${vikramToken}`);
    const matches = vikramList.body.properties.filter(
      (p: any) => p.id === propId,
    );
    expect(matches).toHaveLength(1);
    expect(matches[0].originalAgent.name).toBe("Anita Shah");
    expect(matches[0].privateDetails).toBeNull();

    // 4. Vikram (B) shares with Customer -> B-as-contact rule
    const custLinkRes = await request(app)
      .post("/api/shares/customer")
      .set("Authorization", `Bearer ${vikramToken}`)
      .send({ propertyId: propId, customerName: "Test Buyer" });
    expect(custLinkRes.status).toBe(201);
    const custToken = custLinkRes.body.link.token as string;

    const custView = await request(app).get(`/api/public/${custToken}`);
    expect(custView.status).toBe(200);
    expect(custView.body.status).toBe("ACTIVE");
    expect(custView.body.contactAgent.name).toBe("Vikram Rathore");
    expect(custView.body.originalAgent).toBeUndefined();
    expect(custView.body.privateDetails).toBeUndefined();

    // OG preview must not contain Anita or Secret Owner Name
    const ogRes = await request(app).get(`/p/${custToken}`);
    expect(ogRes.status).toBe(200);
    expect(ogRes.text).toContain("Vikram Rathore");
    expect(ogRes.text).not.toContain("Anita Shah");
    expect(ogRes.text).not.toContain("Secret Owner Name");

    // 5. Anita updates price -> flows through to Vikram and Customer
    const patchRes = await request(app)
      .patch(`/api/properties/${propId}`)
      .set("Authorization", `Bearer ${anitaToken}`)
      .send({ priceInr: 7900000 });
    expect(patchRes.status).toBe(200);

    const custViewUpdated = await request(app).get(`/api/public/${custToken}`);
    expect(custViewUpdated.body.property.priceInr).toBe(7900000);

    // 6. Anita revokes Vikram's share -> Vikram loses access & Customer link cascades to UNAVAILABLE
    const revokeRes = await request(app)
      .post(`/api/shares/${shareId}/revoke`)
      .set("Authorization", `Bearer ${anitaToken}`);
    expect(revokeRes.status).toBe(200);

    const vikramAfterRevoke = await request(app)
      .get(`/api/properties/${propId}`)
      .set("Authorization", `Bearer ${vikramToken}`);
    expect(vikramAfterRevoke.status).toBe(403);

    const custAfterRevoke = await request(app).get(`/api/public/${custToken}`);
    expect(custAfterRevoke.body.status).toBe("UNAVAILABLE");
    expect(custAfterRevoke.body.property).toBeUndefined();
  });

  it("Presentation Mode hides privateDetails and originalAgent even for owner", async () => {
    const res = await request(app)
      .get("/api/properties/prop_hathoj_villa?presentationMode=true")
      .set("Authorization", `Bearer ${rajToken}`);
    expect(res.status).toBe(200);
    expect(res.body.property.privateDetails).toBeNull();
    expect(res.body.property.originalAgent).toBeNull();
    expect(res.body.property.canEdit).toBe(false);
  });
});
