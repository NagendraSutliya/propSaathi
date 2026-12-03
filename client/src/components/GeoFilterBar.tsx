import { useState } from "react";
import {
  Crosshair,
  MapPin,
  RotateCcw,
  Sparkles,
  Target,
} from "lucide-react";
import { parseNaturalLanguageQuery } from "../lib/formatters";
import type { GeoFilterState, LocalityPreset } from "../types/propsaathi";

interface GeoFilterBarProps {
  filters: GeoFilterState;
  localities: LocalityPreset[];
  onChange: (next: GeoFilterState) => void;
  pickPinMode?: boolean;
  onTogglePickPin?: () => void;
  showMapControl?: boolean;
}

const RADIUS_PRESETS = [1, 2, 3, 5, 10, 25];

export function GeoFilterBar({
  filters,
  localities,
  onChange,
  pickPinMode = false,
  onTogglePickPin,
  showMapControl = true,
}: GeoFilterBarProps) {
  const [aiInput, setAiInput] = useState("");
  const [aiTags, setAiTags] = useState<string[]>([]);

  const handleAiApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim()) return;
    const parsed = parseNaturalLanguageQuery(aiInput, localities);
    const { matchedTags, ...patch } = parsed;
    setAiTags(matchedTags);
    onChange({
      ...filters,
      ...patch,
    });
  };

  const handleLocalitySelect = (name: string) => {
    if (!name) {
      onChange({
        ...filters,
        locality: "",
        centerLat: null,
        centerLng: null,
        centerLabel: "",
        radiusKm: null,
      });
      return;
    }
    const preset = localities.find((l) => l.name === name);
    if (preset) {
      onChange({
        ...filters,
        locality: preset.name,
        centerLat: preset.latitude,
        centerLng: preset.longitude,
        centerLabel: preset.name,
        radiusKm: filters.radiusKm ?? 2,
      });
    }
  };

  const handleReset = () => {
    setAiInput("");
    setAiTags([]);
    onChange({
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
    });
  };

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white/90 p-4 shadow-sm backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
      {/* AI Natural Language Requirement Matcher */}
      <form onSubmit={handleAiApply} className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Sparkles className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-600" />
          <input
            type="text"
            value={aiInput}
            onChange={(e) => setAiInput(e.target.value)}
            placeholder='AI Match: try "3 BHK near Hathoj within 2 km under 90L"'
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-teal-700 hover:to-emerald-700"
        >
          <Sparkles className="h-4 w-4" />
          Smart Match
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RotateCcw className="h-4 w-4" />
          Reset
        </button>
      </form>

      {aiTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-semibold text-teal-700 dark:text-teal-400">
            AI parsed:
          </span>
          {aiTags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-teal-50 px-2.5 py-0.5 font-medium text-teal-700 dark:bg-teal-950 dark:text-teal-300"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Primary Geo-Radius Row: Center Locality + Radius Ring */}
      <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 md:grid-cols-12 dark:border-slate-800">
        <div className="md:col-span-4">
          <label className="mb-1 flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <MapPin className="h-3.5 w-3.5 text-teal-600" />
            Center Locality
          </label>
          <div className="flex gap-2">
            <select
              value={filters.locality}
              onChange={(e) => handleLocalitySelect(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="">All Jaipur Localities (No Center)</option>
              {localities.map((loc) => (
                <option key={loc.name} value={loc.name}>
                  {loc.name} ({loc.city})
                </option>
              ))}
            </select>
            {showMapControl && onTogglePickPin && (
              <button
                type="button"
                onClick={onTogglePickPin}
                title="Click on map to place custom search center"
                className={`shrink-0 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  pickPinMode
                    ? "border-teal-600 bg-teal-600 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                }`}
              >
                <Crosshair className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <div className="md:col-span-8">
          <div className="mb-1 flex items-center justify-between">
            <label className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <Target className="h-3.5 w-3.5 text-teal-600" />
              Search Radius {filters.centerLabel ? `around ${filters.centerLabel}` : ""}
            </label>
            <span className="text-xs font-bold text-teal-700 dark:text-teal-400">
              {filters.radiusKm ? `${filters.radiusKm} km ring` : "Radius off"}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {RADIUS_PRESETS.map((km) => {
              const active = filters.radiusKm === km;
              return (
                <button
                  key={km}
                  type="button"
                  onClick={() => {
                    const fallbackCenter =
                      filters.centerLat === null
                        ? localities.find((l) => l.name === "Hathoj") || localities[0]
                        : null;
                    onChange({
                      ...filters,
                      radiusKm: km,
                      ...(fallbackCenter
                        ? {
                            locality: fallbackCenter.name,
                            centerLat: fallbackCenter.latitude,
                            centerLng: fallbackCenter.longitude,
                            centerLabel: fallbackCenter.name,
                          }
                        : {}),
                    });
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-teal-600 text-white shadow-sm"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  }`}
                >
                  {km} km
                </button>
              );
            })}
            <input
              type="range"
              min={0.5}
              max={25}
              step={0.5}
              value={filters.radiusKm ?? 2}
              onChange={(e) => {
                const km = Number(e.target.value);
                const fallbackCenter =
                  filters.centerLat === null
                    ? localities.find((l) => l.name === "Hathoj") || localities[0]
                    : null;
                onChange({
                  ...filters,
                  radiusKm: km,
                  ...(fallbackCenter
                    ? {
                        locality: fallbackCenter.name,
                        centerLat: fallbackCenter.latitude,
                        centerLng: fallbackCenter.longitude,
                        centerLabel: fallbackCenter.name,
                      }
                    : {}),
                });
              }}
              className="ml-1 w-28 accent-teal-600"
            />
          </div>
        </div>
      </div>

      {/* Requirement Filters Row */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        <input
          type="text"
          value={filters.q}
          onChange={(e) => onChange({ ...filters, q: e.target.value })}
          placeholder="Keyword / title..."
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />

        <select
          value={filters.listingType}
          onChange={(e) =>
            onChange({
              ...filters,
              listingType: e.target.value as GeoFilterState["listingType"],
            })
          }
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          <option value="ALL">Buy & Rent</option>
          <option value="SALE">For Sale</option>
          <option value="RENT">For Rent</option>
        </select>

        <select
          value={filters.propertyType}
          onChange={(e) => onChange({ ...filters, propertyType: e.target.value })}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          <option value="ALL">All Types</option>
          <option value="APARTMENT">Apartment</option>
          <option value="VILLA">Villa</option>
          <option value="PLOT">Plot / Land</option>
          <option value="COMMERCIAL">Commercial</option>
          <option value="INDEPENDENT_HOUSE">Independent House</option>
          <option value="STUDIO">Studio</option>
        </select>

        <select
          value={filters.bedrooms}
          onChange={(e) => onChange({ ...filters, bedrooms: e.target.value })}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          <option value="">Any BHK</option>
          <option value="1">1 BHK</option>
          <option value="2">2 BHK</option>
          <option value="3">3 BHK</option>
          <option value="4">4+ BHK</option>
        </select>

        <select
          value={filters.maxPriceInr}
          onChange={(e) => onChange({ ...filters, maxPriceInr: e.target.value })}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          <option value="">Any Budget</option>
          <option value="25000">Up to ₹25k /mo</option>
          <option value="5000000">Up to ₹50 L</option>
          <option value="7500000">Up to ₹75 L</option>
          <option value="9500000">Up to ₹95 L</option>
          <option value="15000000">Up to ₹1.5 Cr</option>
          <option value="25000000">Up to ₹2.5 Cr</option>
        </select>

        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <input
            type="checkbox"
            checked={filters.includeUnavailable}
            onChange={(e) =>
              onChange({ ...filters, includeUnavailable: e.target.checked })
            }
            className="accent-teal-600"
          />
          Include Sold/Rented
        </label>
      </div>

      {/* Source Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
        {(
          [
            { id: "all", label: "All properties" },
            { id: "own", label: "My listings" },
            { id: "network", label: "From my network" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange({ ...filters, source: tab.id })}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              filters.source === tab.id
                ? "bg-slate-900 text-white dark:bg-teal-600"
                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </div>
  );
}
