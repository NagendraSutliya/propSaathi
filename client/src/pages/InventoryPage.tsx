import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Map, Plus, TrendingUp } from "lucide-react";
import { CompareDrawer } from "../components/CompareDrawer";
import { GeoFilterBar } from "../components/GeoFilterBar";
import { PropertyCard } from "../components/PropertyCard";
import { ShareModal } from "../components/ShareModal";
import { useApp } from "../context/AppContext";
import { api } from "../lib/api";
import { formatInr } from "../lib/formatters";
import type {
  AgentPropertyDTO,
  GeoFilterState,
  GeoSummary,
} from "../types/propsaathi";

const DEFAULT_FILTERS: GeoFilterState = {
  q: "",
  locality: "",
  centerLat: null,
  centerLng: null,
  centerLabel: "",
  radiusKm: null,
  listingType: "ALL",
  propertyType: "ALL",
  bedrooms: "",
  maxPriceInr: "",
  source: "all",
  includeUnavailable: false,
};

export function InventoryPage() {
  const navigate = useNavigate();
  const { agent, localities, presentationMode, notify } = useApp();
  const [filters, setFilters] = useState<GeoFilterState>(DEFAULT_FILTERS);
  const [properties, setProperties] = useState<AgentPropertyDTO[]>([]);
  const [summary, setSummary] = useState<GeoSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [shareTarget, setShareTarget] = useState<AgentPropertyDTO | null>(null);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listProperties({
        q: filters.q,
        locality: filters.locality,
        centerLat: filters.centerLat,
        centerLng: filters.centerLng,
        centerLabel: filters.centerLabel,
        radiusKm: filters.radiusKm,
        listingType: filters.listingType,
        propertyType: filters.propertyType,
        bedrooms: filters.bedrooms,
        maxPrice: filters.maxPriceInr,
        source: filters.source,
        includeUnavailable: filters.includeUnavailable,
        presentationMode,
      });
      setProperties(res.properties);
      setSummary(res.summary);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to load inventory",
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, [filters, presentationMode, notify]);

  useEffect(() => {
    loadInventory();
  }, [loadInventory, agent?.id]);

  const handleOpenOnMap = () => {
    const params = new URLSearchParams();
    if (filters.locality) params.set("locality", filters.locality);
    if (filters.radiusKm) params.set("radiusKm", String(filters.radiusKm));
    if (filters.bedrooms) params.set("bedrooms", filters.bedrooms);
    if (filters.maxPriceInr) params.set("maxPriceInr", filters.maxPriceInr);
    if (filters.listingType !== "ALL")
      params.set("listingType", filters.listingType);
    if (filters.propertyType !== "ALL")
      params.set("propertyType", filters.propertyType);
    navigate(`/map?${params.toString()}`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            Your Workspace
          </div>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            My inventory
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Own listings and saved network properties — ready to filter by locality radius and share.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleOpenOnMap}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Map className="h-4 w-4 text-teal-600" />
            Show on map
          </button>
          <Link
            to="/properties/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" />
            Add property
          </Link>
        </div>
      </div>

      <GeoFilterBar
        filters={filters}
        localities={localities}
        onChange={setFilters}
        showMapControl={false}
      />

      {/* Geo-Radius & Inventory Analytics Bar */}
      {summary && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs font-medium text-slate-500">
              Matching Properties
            </div>
            <div className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
              {summary.totalMatches}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs font-medium text-slate-500">
              Own vs. Network
            </div>
            <div className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
              {summary.ownCount}{" "}
              <span className="text-xs font-normal text-slate-400">own</span> /{" "}
              {summary.networkCount}{" "}
              <span className="text-xs font-normal text-slate-400">saved</span>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-1 text-xs font-medium text-slate-500">
              <TrendingUp className="h-3.5 w-3.5 text-teal-600" />
              Avg Rate / sq ft
            </div>
            <div className="mt-1 text-lg font-bold text-teal-700 dark:text-teal-400">
              {summary.avgPricePerSqFt
                ? `₹${summary.avgPricePerSqFt.toLocaleString("en-IN")}`
                : "—"}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs font-medium text-slate-500">Price Span</div>
            <div className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
              {summary.minPriceInr
                ? `${formatInr(summary.minPriceInr)} – ${formatInr(summary.maxPriceInr)}`
                : "—"}
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white/60 dark:border-slate-800 dark:bg-slate-900/60"
            />
          ))}
        </div>
      ) : properties.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-base font-bold text-slate-800 dark:text-slate-100">
            No properties match these filters
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try expanding your radius (e.g. 2 km → 5 km) or clearing budget/BHK constraints.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {properties.map((p) => (
            <PropertyCard
              key={p.id}
              property={p}
              onShare={(prop) => setShareTarget(prop)}
            />
          ))}
        </div>
      )}

      <ShareModal property={shareTarget} onClose={() => setShareTarget(null)} />
      <CompareDrawer properties={properties} />
    </div>
  );
}
