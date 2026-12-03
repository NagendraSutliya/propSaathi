import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BookmarkCheck,
  BookmarkPlus,
  Edit3,
  Lock,
  MapPin,
  Share2,
  ShieldCheck,
  StickyNote,
  Trash2,
} from "lucide-react";
import { LeafletMap } from "../components/LeafletMap";
import { ShareModal } from "../components/ShareModal";
import { useApp } from "../context/AppContext";
import { api } from "../lib/api";
import {
  formatAvailability,
  formatInr,
  formatPropertyType,
} from "../lib/formatters";
import type { AgentPropertyDTO } from "../types/propsaathi";

export function PropertyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { agent, presentationMode, darkMode, notify, t } = useApp();

  const [property, setProperty] = useState<AgentPropertyDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [shareOpen, setShareOpen] = useState(false);
  const [personalNotes, setPersonalNotes] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);

  const loadProperty = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const { property: prop } = await api.getProperty(id, presentationMode);
      setProperty(prop);
      setPersonalNotes(prop.personalNotes || "");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Access denied", "error");
      navigate("/");
    } finally {
      setLoading(false);
    }
  }, [id, presentationMode, navigate, notify]);

  useEffect(() => {
    loadProperty();
  }, [loadProperty, agent?.id]);

  if (loading || !property) {
    return (
      <div className="h-96 animate-pulse rounded-3xl bg-white p-8 dark:bg-slate-900" />
    );
  }

  const avail = formatAvailability(property.availability);

  const handleAvailabilityChange = async (nextStatus: string) => {
    try {
      const res = await api.updateProperty(property.id, {
        availability: nextStatus,
      });
      setProperty(res.property);
      notify(`Marked as ${nextStatus.toLowerCase()}`, "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Update failed", "error");
    }
  };

  const handleSaveToInventory = async () => {
    try {
      await api.saveToInventory(property.id);
      notify("Saved to your inventory (original attribution kept)", "success");
      loadProperty();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not save", "error");
    }
  };

  const handleRemoveFromInventory = async () => {
    try {
      await api.removeFromInventory(property.id);
      notify("Removed from your inventory", "info");
      loadProperty();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not remove", "error");
    }
  };

  const handleSavePersonalNotes = async () => {
    setSavingNotes(true);
    try {
      await api.updatePersonalNotes(property.id, personalNotes);
      notify("Personal notes saved (visible only to you)", "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to save notes", "error");
    } finally {
      setSavingNotes(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this property record permanently?")) return;
    try {
      await api.deleteProperty(property.id);
      notify("Property deleted", "info");
      navigate("/");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Delete failed", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.navInventory}
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {property.canEdit && (
            <>
              <select
                value={property.availability}
                onChange={(e) => handleAvailabilityChange(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="AVAILABLE">Status: Available</option>
                <option value="UNDER_OFFER">Status: Under Offer</option>
                <option value="SOLD">Status: Sold</option>
                <option value="RENTED">Status: Rented</option>
                <option value="WITHDRAWN">Status: Withdrawn</option>
              </select>

              <Link
                to={`/properties/${property.id}/edit`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit
              </Link>

              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-teal-700"
          >
            <Share2 className="h-3.5 w-3.5" />
            {t.sharePropertyBtn}
          </button>
        </div>
      </div>

      {/* Header & Price */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${avail.tone}`}>
              {avail.label}
            </span>
            {!presentationMode && (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {property.sourceType === "OWN" ? "Your listing" : "Shared property"}
              </span>
            )}
          </div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {property.title}
          </h1>
          <div className="mt-1 flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
            <MapPin className="h-4 w-4 text-teal-600" />
            {property.locality}, {property.city} • {formatPropertyType(property.propertyType)}
          </div>
        </div>

        <div className="text-3xl font-extrabold text-slate-900 dark:text-white">
          {formatInr(property.priceInr, property.listingType)}
        </div>
      </div>

      {/* Photo Gallery */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-slate-100 sm:col-span-2 dark:border-slate-800 dark:bg-slate-800">
          {property.photos[0]?.url ? (
            <img
              src={property.photos[0].url}
              alt={property.title}
              className="h-72 w-full object-cover sm:h-96"
            />
          ) : (
            <div className="flex h-72 items-center justify-center text-sm text-slate-400">
              No photos uploaded
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-1">
          {property.photos.slice(1, 3).map((p) => (
            <div
              key={p.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-800"
            >
              <img src={p.url} alt={property.title} className="h-36 w-full object-cover sm:h-46" />
            </div>
          ))}
          {property.photos.length <= 1 && (
            <div className="flex h-full min-h-[140px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white p-4 text-center text-xs text-slate-400 dark:border-slate-800 dark:bg-slate-900">
              Single cover profile ready to share
            </div>
          )}
        </div>
      </div>

      {/* Main Details + Right Attribution / Vault Column */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {t.aboutProperty}
            </h2>
            <div className="mt-4 grid grid-cols-3 gap-4 border-b border-slate-100 pb-5 dark:border-slate-800">
              <div>
                <div className="text-xl font-extrabold text-slate-900 dark:text-white">
                  {property.bedrooms ?? "—"}
                </div>
                <div className="text-xs text-slate-500">Bedrooms</div>
              </div>
              <div>
                <div className="text-xl font-extrabold text-slate-900 dark:text-white">
                  {property.areaSqFt.toLocaleString("en-IN")}
                </div>
                <div className="text-xs text-slate-500">Area • {property.areaUnit}</div>
              </div>
              <div>
                <div className="text-xl font-extrabold text-slate-900 dark:text-white">
                  {property.listingType === "RENT" ? "For rent" : "For sale"}
                </div>
                <div className="text-xs text-slate-500">Listing type</div>
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {property.description}
            </p>

            {property.amenities.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {property.amenities.map((a) => (
                  <span
                    key={a}
                    className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    {a}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Location
                </h3>
                <span className="text-xs text-slate-500">
                  {property.isApproximateLocation
                    ? "Approximate locality pin (exact address hidden)"
                    : property.addressLine || property.locality}
                </span>
              </div>
              <LeafletMap
                properties={[property]}
                centerLat={property.latitude}
                centerLng={property.longitude}
                radiusKm={null}
                darkMode={darkMode}
                heightClass="h-64"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Attribution & Private Vault / Personal Notes */}
        <div className="space-y-4 lg:col-span-4">
          {!presentationMode && property.originalAgent && (
            <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {t.originalListingAgent}
              </div>
              <div className="mt-3 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-teal-800 dark:bg-teal-900 dark:text-teal-200">
                  {property.originalAgent.avatarInitials}
                </div>
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">
                    {property.originalAgent.name}
                  </div>
                  <div className="text-xs text-slate-500">
                    {property.sourceType === "OWN"
                      ? "You manage this listing"
                      : `${property.originalAgent.agencyName} • Source retained`}
                  </div>
                </div>
              </div>

              {property.sourceType !== "OWN" && (
                <div className="mt-4">
                  {property.isSaved ? (
                    <div className="flex items-center gap-2">
                      <span className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 py-2.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                        <BookmarkCheck className="h-4 w-4" />
                        Saved in inventory
                      </span>
                      <button
                        type="button"
                        onClick={handleRemoveFromInventory}
                        className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSaveToInventory}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-600 py-2.5 text-xs font-bold text-white hover:bg-teal-700"
                    >
                      <BookmarkPlus className="h-4 w-4" />
                      Add to my inventory
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Private Details (Only Original Agent A, never B or Presentation Mode) */}
          {property.privateDetails ? (
            <div className="rounded-3xl border border-amber-200 bg-amber-50/70 p-5 dark:border-amber-900/60 dark:bg-amber-950/30">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <Lock className="h-4 w-4 text-amber-700" />
                {t.privateDetailsTitle}
              </div>
              <div className="mt-1 text-xs text-slate-500">{t.visibleOnlyToYou}</div>
              <dl className="mt-4 space-y-2.5 text-xs">
                <div>
                  <dt className="font-semibold text-slate-500">Owner</dt>
                  <dd className="font-semibold text-slate-900 dark:text-slate-100">
                    {property.privateDetails.ownerName || "—"}{" "}
                    {property.privateDetails.ownerPhone
                      ? `(${property.privateDetails.ownerPhone})`
                      : ""}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-500">Acquisition source</dt>
                  <dd className="text-slate-800 dark:text-slate-200">
                    {property.privateDetails.acquisitionSource || "—"}
                  </dd>
                </div>
                {property.privateDetails.minAcceptableInr && (
                  <div>
                    <dt className="font-semibold text-slate-500">Floor price</dt>
                    <dd className="font-bold text-amber-800 dark:text-amber-300">
                      {formatInr(property.privateDetails.minAcceptableInr)}
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="font-semibold text-slate-500">Negotiation & internal notes</dt>
                  <dd className="text-slate-800 dark:text-slate-200">
                    {property.privateDetails.negotiationNotes ||
                      property.privateDetails.internalNotes ||
                      "—"}
                  </dd>
                </div>
              </dl>
            </div>
          ) : (
            !presentationMode && (
              <div className="rounded-3xl border border-teal-200 bg-teal-50/70 p-5 text-xs text-teal-900 dark:border-teal-900 dark:bg-teal-950/40 dark:text-teal-200">
                <ShieldCheck className="mb-1.5 h-5 w-5 text-teal-600" />
                Original agent's private owner contacts and internal notes are excluded from your view at the API layer.
              </div>
            )
          )}

          {/* Receiving Agent B's Personal Notes */}
          {!presentationMode && property.sourceType === "SAVED_NETWORK" && (
            <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <StickyNote className="h-4 w-4 text-sky-600" />
                {t.personalNotesTitle}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Visible only to you — hidden from {property.originalAgent?.name} and customers.
              </p>
              <textarea
                rows={3}
                value={personalNotes}
                onChange={(e) => setPersonalNotes(e.target.value)}
                placeholder="Add buyer fit notes, viewing times..."
                className="mt-3 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
              />
              <button
                type="button"
                disabled={savingNotes}
                onClick={handleSavePersonalNotes}
                className="mt-2 w-full rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-teal-700 dark:bg-teal-600"
              >
                {savingNotes ? "Saving..." : "Save personal note"}
              </button>
            </div>
          )}
        </div>
      </div>

      <ShareModal
        property={shareOpen ? property : null}
        onClose={() => setShareOpen(false)}
      />
    </div>
  );
}
