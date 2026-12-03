import { Crosshair, MapPin, RotateCcw, Target } from "lucide-react";
import { useApp } from "../context/AppContext";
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
  const { t } = useApp();

  const hasCenter = Boolean(
    filters.locality || (filters.centerLat !== null && filters.centerLng !== null),
  );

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
        radiusKm: filters.radiusKm,
      });
    }
  };

  const handleRadiusSelect = (raw: string) => {
    if (!hasCenter) return;
    if (!raw) {
      onChange({ ...filters, radiusKm: null });
      return;
    }
    onChange({
      ...filters,
      radiusKm: Number(raw),
    });
  };

  const handleReset = () => {
    onChange({
      ...filters,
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
    <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-sm backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
        {/* Step 1: Center Locality Dropdown */}
        <div className="md:col-span-5">
          <label className="mb-1.5 flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <MapPin className="h-3.5 w-3.5 text-teal-600" />
            {t.centerLocality}
          </label>
          <div className="flex gap-2">
            <select
              value={filters.locality}
              onChange={(e) => handleLocalitySelect(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="">{t.allLocalities}</option>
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

        {/* Step 2: Search Radius Dropdown (enabled after locality/center is selected) */}
        <div className="md:col-span-5">
          <label className="mb-1.5 flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Target className="h-3.5 w-3.5 text-teal-600" />
            {t.searchRadius}
          </label>
          <select
            disabled={!hasCenter}
            value={filters.radiusKm ? String(filters.radiusKm) : ""}
            onChange={(e) => handleRadiusSelect(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-teal-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:disabled:bg-slate-800/50 dark:disabled:text-slate-500"
          >
            <option value="">{t.radiusOff}</option>
            {RADIUS_PRESETS.map((km) => (
              <option key={km} value={String(km)}>
                {km} km
              </option>
            ))}
          </select>
        </div>

        {/* Reset Button */}
        <div className="flex md:col-span-2 md:justify-end">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 md:w-auto dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <RotateCcw className="h-4 w-4" />
            {t.reset}
          </button>
        </div>
      </div>
    </div>
  );
}
