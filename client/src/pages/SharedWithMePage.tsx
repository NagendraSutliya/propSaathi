import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookmarkCheck, BookmarkPlus, MapPin, ShieldCheck, Trash2 } from "lucide-react";
import { useApp } from "../context/AppContext";
import { api } from "../lib/api";
import { formatInr, formatPropertyType } from "../lib/formatters";
import type { AgentPropertyDTO, AgentSummary } from "../types/propsaathi";

interface ReceivedShareItem {
  shareId: string;
  shareNote: string | null;
  sharedAt: string;
  sharedBy: AgentSummary;
  property: AgentPropertyDTO;
}

export function SharedWithMePage() {
  const { agent, notify } = useApp();
  const [items, setItems] = useState<ReceivedShareItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadShares = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getReceivedShares();
      setItems(res.shares);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to load shared listings",
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadShares();
  }, [loadShares, agent?.id]);

  const handleSave = async (propertyId: string) => {
    try {
      await api.saveToInventory(propertyId);
      notify("Added to your inventory (linked to original listing)", "success");
      loadShares();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not save", "error");
    }
  };

  const handleRemove = async (propertyId: string) => {
    try {
      await api.removeFromInventory(propertyId);
      notify("Removed from your inventory (original record untouched)", "info");
      loadShares();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not remove", "error");
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
          Your Agent Network
        </div>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Shared with me
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Inspect permitted properties shared by colleagues and add them once to your searchable inventory & map.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white/60 dark:border-slate-800 dark:bg-slate-900/60"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-base font-bold">No properties shared with you yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Switch demo agents in the top bar (e.g. Raj Mehta) or share a listing from another broker account.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {items.map(({ shareId, shareNote, sharedBy, property }) => (
            <div
              key={shareId}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="relative h-48 bg-slate-100 dark:bg-slate-800">
                {property.photos[0]?.url && (
                  <img
                    src={property.photos[0].url}
                    alt={property.title}
                    className="h-full w-full object-cover"
                  />
                )}
                <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold text-teal-700 backdrop-blur">
                  {property.listingType === "RENT" ? "For rent" : "For sale"}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
                    {formatInr(property.priceInr, property.listingType)}
                  </div>
                  <Link
                    to={`/properties/${property.id}`}
                    className="mt-0.5 block text-lg font-bold text-slate-900 hover:text-teal-700 dark:text-white"
                  >
                    {property.title}
                  </Link>
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-teal-600" />
                    {property.locality}, {property.city} •{" "}
                    {formatPropertyType(property.propertyType)}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                    {property.bedrooms !== null && <span>{property.bedrooms} BHK</span>}
                    <span>
                      {property.areaSqFt.toLocaleString("en-IN")} {property.areaUnit}
                    </span>
                    <span>• {property.availability}</span>
                  </div>

                  {shareNote && (
                    <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      <span className="font-semibold">Note from {sharedBy.name}:</span>{" "}
                      {shareNote}
                    </div>
                  )}

                  <div className="mt-3 flex items-center gap-1.5 text-[11px] text-teal-700 dark:text-teal-400">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Original agent: <strong>{property.originalAgent?.name}</strong> (Private owner vault excluded)
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <Link
                    to={`/properties/${property.id}`}
                    className="text-xs font-semibold text-slate-600 hover:text-teal-700 dark:text-slate-300"
                  >
                    Inspect profile →
                  </Link>

                  {property.isSaved ? (
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                        <BookmarkCheck className="h-3.5 w-3.5" />
                        Added
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemove(property.id)}
                        title="Remove from my inventory"
                        className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSave(property.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-700"
                    >
                      <BookmarkPlus className="h-4 w-4" />
                      Add to my inventory
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
