import type {
  Agent,
  AgentPropertyDTO,
  AgentSummary,
  CustomerPropertyDTO,
  GeoSummary,
  LocalityPreset,
} from "../types/propsaathi";

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: "include",
    headers: {
      ...(init?.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...(init?.headers || {}),
    },
    ...init,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof data?.error === "string"
        ? data.error
        : data?.message || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export const api = {
  // Auth
  session: () => request<{ agent: Agent | null }>("/api/auth/session"),
  me: () => request<{ agent: Agent }>("/api/auth/me"),
  login: (email: string, password: string) =>
    request<{ agent: Agent; token: string }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (payload: {
    name: string;
    email: string;
    password: string;
    phone: string;
    whatsapp?: string;
    agencyName: string;
    city?: string;
  }) =>
    request<{ agent: Agent; token: string }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  logout: () => request<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),
  listAgents: () =>
    request<{ agents: AgentSummary[]; currentAgentId: string }>("/api/auth/agents"),
  demoSwitch: (agentId: string) =>
    request<{ agent: Agent; token: string }>("/api/auth/demo-switch", {
      method: "POST",
      body: JSON.stringify({ agentId }),
    }),

  // Localities
  getLocalities: (q = "") =>
    request<{ localities: LocalityPreset[] }>(
      `/api/localities${q ? `?q=${encodeURIComponent(q)}` : ""}`,
    ),

  // Properties + Geospatial Radius
  listProperties: (params: Record<string, string | number | boolean | null | undefined>) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== "") {
        qs.set(k, String(v));
      }
    }
    return request<{
      properties: AgentPropertyDTO[];
      geo: {
        active: boolean;
        centerLat?: number;
        centerLng?: number;
        centerLabel?: string;
        radiusKm?: number;
      };
      summary: GeoSummary;
    }>(`/api/properties?${qs.toString()}`);
  },
  getProperty: (id: string, presentationMode = false) =>
    request<{ property: AgentPropertyDTO }>(
      `/api/properties/${encodeURIComponent(id)}?presentationMode=${presentationMode}`,
    ),
  createProperty: (payload: unknown) =>
    request<{ property: AgentPropertyDTO }>("/api/properties", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateProperty: (id: string, payload: unknown) =>
    request<{ property: AgentPropertyDTO }>(
      `/api/properties/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      },
    ),
  deleteProperty: (id: string) =>
    request<{ ok: boolean }>(`/api/properties/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
  saveToInventory: (id: string) =>
    request<{ saved?: unknown; alreadyOwned?: boolean }>(
      `/api/properties/${encodeURIComponent(id)}/save`,
      { method: "POST" },
    ),
  removeFromInventory: (id: string) =>
    request<{ ok: boolean }>(`/api/properties/${encodeURIComponent(id)}/save`, {
      method: "DELETE",
    }),
  updatePersonalNotes: (id: string, personalNotes: string) =>
    request<{ personalNotes: string }>(
      `/api/properties/${encodeURIComponent(id)}/notes`,
      {
        method: "PATCH",
        body: JSON.stringify({ personalNotes }),
      },
    ),

  // Media Uploads
  uploadPhotos: (files: File[], propertyId?: string) => {
    const form = new FormData();
    if (propertyId) form.append("propertyId", propertyId);
    files.forEach((f) => form.append("photos", f));
    return request<{ photos: { id: string; url: string; caption?: string }[] }>(
      "/api/media/upload",
      { method: "POST", body: form },
    );
  },

  // Shares
  getReceivedShares: () =>
    request<{
      shares: {
        shareId: string;
        shareNote: string | null;
        sharedAt: string;
        sharedBy: AgentSummary;
        property: AgentPropertyDTO;
      }[];
    }>("/api/shares/received"),
  getOutgoingShares: () =>
    request<{
      agentShares: any[];
      customerLinks: any[];
      inquiries: any[];
    }>("/api/shares/outgoing"),
  shareWithAgent: (payload: {
    propertyId: string;
    toAgentId?: string | null;
    note?: string;
  }) =>
    request<{ share: any; reused?: boolean }>("/api/shares/agent", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  claimAgentInvite: (token: string) =>
    request<{ shareId: string; property: AgentPropertyDTO }>(
      `/api/shares/invite/${encodeURIComponent(token)}`,
    ),
  revokeAgentShare: (shareId: string) =>
    request<{ revokedShareCount: number }>(
      `/api/shares/${encodeURIComponent(shareId)}/revoke`,
      { method: "POST" },
    ),
  createCustomerLink: (payload: {
    propertyId: string;
    customerName?: string;
    customNote?: string;
  }) =>
    request<{ link: any }>("/api/shares/customer", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  revokeCustomerLink: (linkId: string) =>
    request<{ link: any }>(
      `/api/shares/customer/${encodeURIComponent(linkId)}/revoke`,
      { method: "POST" },
    ),

  // Public customer endpoints
  getPublicProperty: (token: string) =>
    request<CustomerPropertyDTO>(`/api/public/${encodeURIComponent(token)}`),
  submitPublicInquiry: (
    token: string,
    payload: { customerName: string; customerPhone: string; message?: string },
  ) =>
    request<{ ok: boolean; inquiryId: string; message: string }>(
      `/api/public/${encodeURIComponent(token)}/inquire`,
      { method: "POST", body: JSON.stringify(payload) },
    ),
};
