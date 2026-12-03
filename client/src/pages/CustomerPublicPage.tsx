import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { LeafletMap } from "../components/LeafletMap";
import { useApp } from "../context/AppContext";
import { api } from "../lib/api";
import { formatInr, formatPropertyType } from "../lib/formatters";
import type { AgentPropertyDTO, CustomerPropertyDTO } from "../types/propsaathi";

export function CustomerPublicPage() {
  const { token } = useParams<{ token: string }>();
  const { lang, toggleLang, t } = useApp();
  const [data, setData] = useState<CustomerPropertyDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);

  useEffect(() => {
    if (!token) return;
    api
      .getPublicProperty(token)
      .then(setData)
      .catch(() =>
        setData({
          token,
          status: "UNAVAILABLE",
          statusMessage: "This property profile could not be loaded.",
        }),
      )
      .finally(() => setLoading(false));
  }, [token]);

  const handleInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSending(true);
    try {
      await api.submitPublicInquiry(token, {
        customerName,
        customerPhone,
        message,
      });
      setSentSuccess(true);
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="h-64 w-full max-w-2xl animate-pulse rounded-3xl bg-white" />
      </div>
    );
  }

  if (!data || data.status !== "ACTIVE" || !data.property || !data.contactAgent) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
        <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-lg dark:border-slate-800 dark:bg-slate-900">
          <AlertCircle className="mx-auto h-10 w-10 text-amber-500" />
          <h1 className="mt-3 text-xl font-extrabold text-slate-900 dark:text-white">
            Property Link Unavailable
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {data?.statusMessage ||
              "This property listing is no longer available or the shared link was disabled."}
          </p>
        </div>
      </div>
    );
  }

  const p = data.property;
  const contact = data.contactAgent;
  const whatsappText = `Hi ${contact.name}, I saw "${p.title}" (${formatInr(p.priceInr, p.listingType)} in ${p.locality}) on PropSaathi and would like to know more.`;
  const waNumber = (contact.whatsapp || contact.phone || "").replace(/[^0-9]/g, "");

  // Lightweight marker shape for LeafletMap
  const mapMarker: AgentPropertyDTO = {
    id: p.id,
    title: p.title,
    description: p.description,
    listingType: p.listingType,
    propertyType: p.propertyType as AgentPropertyDTO["propertyType"],
    priceInr: p.priceInr,
    areaSqFt: p.areaSqFt,
    areaUnit: p.areaUnit as AgentPropertyDTO["areaUnit"],
    bedrooms: p.bedrooms,
    bathrooms: p.bathrooms,
    furnishing: p.furnishing as AgentPropertyDTO["furnishing"],
    amenities: p.amenities,
    locality: p.locality,
    city: p.city,
    addressLine: p.addressLine,
    latitude: p.latitude,
    longitude: p.longitude,
    locationPrivacy: p.isApproximateLocation ? "APPROXIMATE" : "EXACT",
    isApproximateLocation: p.isApproximateLocation,
    availability: p.availability as AgentPropertyDTO["availability"],
    allowOnwardShare: false,
    photos: p.photos,
    createdAt: p.updatedAt,
    updatedAt: p.updatedAt,
    sourceType: "OWN",
    canEdit: false,
    canShareOnward: false,
    isSaved: false,
    originalAgent: null,
    sharedByAgent: null,
    shareId: null,
    privateDetails: null,
    personalNotes: null,
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-14 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-slate-200 bg-white/90 px-4 py-3.5 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-600 text-white">
              <Building2 className="h-4 w-4" />
            </div>
            <span className="text-base font-extrabold tracking-tight">{t.brand}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLang}
              className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
            >
              {lang === "en" ? "EN / हिं" : "हिं / EN"}
            </button>
            <span className="rounded-full bg-teal-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:bg-teal-950 dark:text-teal-300">
              {t.selectedForYou}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto mt-6 max-w-3xl space-y-6 px-4">
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {p.photos[0]?.url && (
            <img
              src={p.photos[0].url}
              alt={p.title}
              className="h-64 w-full object-cover sm:h-80"
            />
          )}

          <div className="space-y-5 p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  {p.availability} • {p.listingType === "RENT" ? "For rent" : "For sale"}
                </span>
                <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">{p.title}</h1>
                <div className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                  <MapPin className="h-4 w-4 text-teal-600" />
                  {p.locality}, {p.city} • {formatPropertyType(p.propertyType)}
                </div>
              </div>
              <div className="text-2xl font-extrabold text-teal-700 sm:text-3xl dark:text-teal-400">
                {formatInr(p.priceInr, p.listingType)}
              </div>
            </div>

            {data.customNote && (
              <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-3.5 text-sm text-teal-900 dark:border-teal-900 dark:bg-teal-950/50 dark:text-teal-200">
                <strong>Advisor note:</strong> {data.customNote}
              </div>
            )}

            <div className="grid grid-cols-3 gap-4 border-y border-slate-100 py-4 dark:border-slate-800">
              <div>
                <div className="text-lg font-extrabold">{p.bedrooms ?? "—"}</div>
                <div className="text-xs text-slate-500">Bedrooms</div>
              </div>
              <div>
                <div className="text-lg font-extrabold">
                  {p.areaSqFt.toLocaleString("en-IN")}
                </div>
                <div className="text-xs text-slate-500">Area • {p.areaUnit}</div>
              </div>
              <div>
                <div className="text-lg font-extrabold">
                  {p.furnishing ? p.furnishing.replace("_", " ") : "Standard"}
                </div>
                <div className="text-xs text-slate-500">Condition</div>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {p.description}
            </p>

            {p.amenities.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {p.amenities.map((a) => (
                  <span
                    key={a}
                    className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    {a}
                  </span>
                ))}
              </div>
            )}

            <div>
              <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  Location
                </span>
                <span>
                  {p.isApproximateLocation
                    ? "Approximate locality shown"
                    : p.addressLine || `${p.locality}, ${p.city}`}
                </span>
              </div>
              <LeafletMap
                properties={[mapMarker]}
                centerLat={p.latitude}
                centerLng={p.longitude}
                radiusKm={p.isApproximateLocation ? 0.5 : null}
                heightClass="h-56"
              />
            </div>
          </div>
        </div>

        {/* B-as-Contact Card */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-100 text-sm font-extrabold text-teal-800">
                {contact.avatarInitials}
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">
                  {t.advisorLabel}
                </div>
                <div className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {contact.name}
                </div>
                <div className="text-xs text-slate-500">{contact.agencyName}</div>
              </div>
            </div>

            <div className="flex gap-2">
              {waNumber && (
                <a
                  href={`https://wa.me/${waNumber}?text=${encodeURIComponent(whatsappText)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp {contact.name.split(" ")[0]}
                </a>
              )}
              {contact.phone && (
                <a
                  href={`tel:${contact.phone}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                >
                  <Phone className="h-4 w-4" />
                  Call
                </a>
              )}
            </div>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
            {sentSuccess ? (
              <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
                <CheckCircle2 className="h-5 w-5" />
                Visit request sent directly to {contact.name}!
              </div>
            ) : (
              <form onSubmit={handleInquiry} className="space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {t.scheduleVisit}
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    required
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your name"
                    className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <input
                    required
                    type="text"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Your phone / WhatsApp"
                    className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <textarea
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Preferred visit time or question..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="w-full rounded-xl bg-teal-600 py-3 text-sm font-bold text-white hover:bg-teal-700"
                >
                  {sending ? "Sending..." : `Contact ${contact.name}`}
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5" />
          {t.sharedThrough}
        </div>
      </main>
    </div>
  );
}
