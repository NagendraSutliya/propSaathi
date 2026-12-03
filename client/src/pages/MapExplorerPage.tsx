import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Compass,
  List,
  MapPin,
  Share2,
  TrendingUp,
  X,
} from "lucide-react";
import { CompareDrawer } from "../components/CompareDrawer";
import { GeoFilterBar } from "../components/GeoFilterBar";
import { LeafletMap } from "../components/LeafletMap";
import { PropertyCard } from "../components/PropertyCard";
import { ShareModal } from "../components/ShareModal";
import { useApp } from "../context/AppContext";
import { api } from "../lib/api";
import { formatInr, formatPropertyType } from "../lib/formatters";
import type {
  AgentPropertyDTO,
  GeoFilterState,
  GeoSummary,
} from "../types/propsaathi";

export function MapExplorerPage() {
  const [searchParams] = useSearchParams();
  const { agent, localities, darkMode, presentationMode, notify } = useApp();

  // Default to Hathoj + 2 km radius!
  const [filters, setFilters] = useState<GeoFilterState>(() => ({
    q: "",
    locality: searchParams.get("locality") || "Hathoj",
    centerLat: 26.9536,
    centerLng: 75.7024,
    centerLabel: searchParams.get("locality") || "Hathoj",
    radiusKm: Number(searchParams.get("radiusKm")) || 2,
    listingType:
      (searchParams.get("listingType") as GeoFilterState["listingType"]) ||
      "ALL",
    propertyType: searchParams.get("propertyType") || "ALL",
    bedrooms: searchParams.get("bedrooms") || "",
    maxPriceInr: searchParams.get("maxPriceInr") || "",
    source: "all",
    includeUnavailable: false,
  }));

  const [properties, setProperties] = useState<AgentPropertyDTO[]>([]);
  const [summary, setSummary] = useState<GeoSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [pickPinMode, setPickPinMode] = useState(false);
  const [selectedProperty, setSelectedProperty] =
    useState<AgentPropertyDTO | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [shareTarget, setShareTarget] = useState<AgentPropertyDTO | null>(null);

  // Sync locality preset coords once localities load if initial URL specified another locality
  useEffect(() => {
    if (!localities.length) return;
    if (filters.locality) {
      const preset = localities.find(
        (l) => l.name.toLowerCase() === filters.locality.toLowerCase(),
      );
      if (
        preset &&
        (filters.centerLat !== preset.latitude ||
          filters.centerLng !== preset.longitude)
      ) {
        setFilters((prev) => ({
          ...prev,
          centerLat: preset.latitude,
          centerLng: preset.longitude,
          centerLabel: preset.name,
        }));
      }
    }
  }, [localities]);

  const loadMapResults = useCallback(async () => {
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
      if (
        selectedProperty &&
        !res.properties.some((p) => p.id === selectedProperty.id)
      ) {
        setSelectedProperty(null);
      }
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to load map properties",
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, [filters, presentationMode, notify]);

  useEffect(() => {
    loadMapResults();
  }, [loadMapResults, agent?.id]);

  const handleMapClick = (lat: number, lng: number) => {
    if (!pickPinMode) return;
    setPickPinMode(false);
    setFilters((prev) => ({
      ...prev,
      locality: "",
      centerLat: lat,
      centerLng: lng,
      centerLabel: `Custom Pin (${lat.toFixed(3)}, ${lng.toFixed(3)})`,
      radiusKm: prev.radiusKm ?? 2,
    }));
    notify("Search center moved to clicked map pin", "info");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            <Compass className="h-3.5 w-3.5" />
            Geospatial Radius Search
          </div>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Explore your inventory on map
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Center on a locality (e.g. <strong>Hathoj</strong>) and filter every matching property inside the active{" "}
            <strong>{filters.radiusKm ?? 2} km</strong> radius ring.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <List className="h-4 w-4" />
          Grid view
        </Link>
      </div>

      <GeoFilterBar
        filters={filters}
        localities={localities}
        onChange={setFilters}
        pickPinMode={pickPinMode}
        onTogglePickPin={() => setPickPinMode((v) => !v)}
        showMapControl
      />

      {/* Split Screen: Synced Results List + Live Leaflet Geo-Radius Map */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Synced List */}
        <div className="space-y-3 lg:col-span-5">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900">
            <span className="font-bold text-slate-800 dark:text-slate-100">
              {loading
                ? "Searching..."
                : `${properties.length} matching ${properties.length === 1 ? "property" : "properties"}`}
              {filters.radiusKm && filters.centerLabel
                ? ` within ${filters.radiusKm} km of ${filters.centerLabel}`
                : ""}
            </span>
            {summary && summary.avgPricePerSqFt > 0 && (
              <span className="inline-flex items-center gap-1 font-semibold text-teal-700 dark:text-teal-400">
                <TrendingUp className="h-3.5 w-3.5" />
                Avg ₹{summary.avgPricePerSqFt.toLocaleString("en-IN")}/sq ft
              </span>
            )}
          </div>

          <div className="max-h-[580px] space-y-3 overflow-y-auto pr-1">
            {properties.length === 0 && !loading ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
                No accessible properties inside{" "}
                <strong>{filters.radiusKm ?? 2} km</strong> of{" "}
                <strong>{filters.centerLabel || "selected center"}</strong>{" "}
                match your filters. Try expanding the radius to{" "}
                <button
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, radiusKm: 5 }))
                  }
                  className="font-bold text-teal-600 underline"
                >
                  5 km
                </button>
                .
              </div>
            ) : (
              properties.map((p) => (
                <div
                  key={p.id}
                  onClick={() => setSelectedProperty(p)}
                  className="cursor-pointer"
                >
                  <PropertyCard
                    property={p}
                    compact
                    isSelected={selectedProperty?.id === p.id}
                    onMouseEnter={() => setHoveredId(p.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onShare={(prop) => setShareTarget(prop)}
                  />
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Interactive Map + Selected Floating Card */}
        <div className="relative lg:col-span-7">
          <LeafletMap
            properties={properties}
            centerLat={filters.centerLat}
            centerLng={filters.centerLng}
            centerLabel={filters.centerLabel}
            radiusKm={filters.radiusKm}
            selectedId={selectedProperty?.id}
            hoveredId={hoveredId}
            onSelectProperty={(p) => setSelectedProperty(p)}
            onMapClick={handleMapClick}
            pickPinMode={pickPinMode}
            darkMode={darkMode}
            heightClass="h-[620px]"
          />

          {/* Map Legend */}
          <div className="absolute left-3 bottom-3 z-[400] flex flex-wrap gap-2 rounded-xl border border-slate-200/80 bg-white/90 px-3 py-2 text-[11px] font-semibold shadow-md backdrop-blur dark:border-slate-700 dark:bg-slate-900/90">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-teal-600" />
              Own listings
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-600" />
              Network saved
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border-2 border-teal-600 bg-teal-100" />
              Center & Radius
            </span>
          </div>

          {/* Floating Selected Pin Preview Drawer */}
          {selectedProperty && (
            <div className="absolute right-3 bottom-3 z-[500] w-80 max-w-[calc(100%-1.5rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white/95 shadow-2xl backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/95">
              <div className="relative h-32 bg-slate-100">
                {selectedProperty.photos[0]?.url && (
                  <img
                    src={selectedProperty.photos[0].url}
                    alt={selectedProperty.title}
                    className="h-full w-full object-cover"
                  />
                )}
                <button
                  type="button"
                  onClick={() => setSelectedProperty(null)}
                  className="absolute right-2 top-2 rounded-full bg-slate-900/75 p-1 text-white hover:bg-slate-900"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
                {selectedProperty.distanceKm !== undefined && (
                  <span className="absolute left-2 bottom-2 rounded-full bg-slate-900/85 px-2.5 py-0.5 text-[11px] font-bold text-white">
                    {selectedProperty.distanceKm} km from{" "}
                    {filters.centerLabel || "center"}
                  </span>
                )}
              </div>
              <div className="p-3.5">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="text-lg font-extrabold text-teal-700 dark:text-teal-400">
                    {formatInr(
                      selectedProperty.priceInr,
                      selectedProperty.listingType,
                    )}
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {formatPropertyType(selectedProperty.propertyType)}
                  </span>
                </div>
                <div className="mt-0.5 font-bold text-slate-900 dark:text-white">
                  {selectedProperty.title}
                </div>
                <div className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                  <MapPin className="h-3 w-3 text-teal-600" />
                  {selectedProperty.locality}, {selectedProperty.city}
                </div>
                <div className="mt-3 flex gap-2">
                  <Link
                    to={`/properties/${selectedProperty.id}`}
                    className="flex-1 rounded-lg bg-slate-900 py-2 text-center text-xs font-semibold text-white hover:bg-teal-700 dark:bg-teal-600"
                  >
                    Open Profile
                  </Link>
                  <button
                    type="button"
                    onClick={() => setShareTarget(selectedProperty)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Share
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <ShareModal property={shareTarget} onClose={() => setShareTarget(null)} />
      <CompareDrawer properties={properties} />
    </div>
  );
}
