import { Link } from "react-router-dom";
import {
  CheckCircle2,
  GitCompare,
  MapPin,
  Share2,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import {
  formatAvailability,
  formatInr,
  formatPropertyType,
} from "../lib/formatters";
import type { AgentPropertyDTO } from "../types/propsaathi";
import { useApp } from "../context/AppContext";

interface PropertyCardProps {
  property: AgentPropertyDTO;
  onShare?: (property: AgentPropertyDTO) => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  compact?: boolean;
  isSelected?: boolean;
}

export function PropertyCard({
  property,
  onShare,
  onMouseEnter,
  onMouseLeave,
  compact = false,
  isSelected = false,
}: PropertyCardProps) {
  const { presentationMode, compareIds, toggleCompare } = useApp();
  const avail = formatAvailability(property.availability);
  const coverUrl = property.photos[0]?.url;
  const isComparing = compareIds.includes(property.id);

  return (
    <div
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={`group flex flex-col overflow-hidden rounded-2xl border bg-white transition-all duration-200 dark:bg-slate-900 ${
        isSelected
          ? "border-teal-500 ring-2 ring-teal-500/25 shadow-lg"
          : "border-slate-200/90 hover:border-teal-300 hover:shadow-md dark:border-slate-800 dark:hover:border-teal-700"
      }`}
    >
      {!compact && (
        <div className="relative h-44 w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={property.title}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-slate-400">
              No photo uploaded
            </div>
          )}

          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-md ${avail.tone}`}
            >
              {avail.label}
            </span>
            {property.distanceKm !== undefined && (
              <span className="rounded-full bg-slate-900/80 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md">
                {property.distanceKm.toFixed(1)} km away
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => toggleCompare(property.id)}
            title="Compare property"
            className={`absolute right-3 top-3 flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md transition ${
              isComparing
                ? "bg-teal-600 text-white shadow"
                : "bg-white/85 text-slate-700 hover:bg-white dark:bg-slate-900/85 dark:text-slate-200"
            }`}
          >
            <GitCompare className="h-3 w-3" />
            {isComparing ? "Added" : "Compare"}
          </button>
        </div>
      )}

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {formatInr(property.priceInr, property.listingType)}
              </div>
              <h3 className="mt-0.5 line-clamp-1 text-base font-bold text-slate-900 dark:text-slate-100">
                {property.title}
              </h3>
            </div>
            <span className="shrink-0 rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-700 dark:bg-teal-950/70 dark:text-teal-300">
              {property.listingType === "RENT" ? "For rent" : "For sale"}
            </span>
          </div>

          <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <MapPin className="h-3.5 w-3.5 text-teal-600" />
            <span>
              {property.locality}, {property.city} •{" "}
              {formatPropertyType(property.propertyType)}
            </span>
            {compact && property.distanceKm !== undefined && (
              <span className="ml-auto rounded-md bg-teal-50 px-1.5 py-0.5 font-semibold text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                {property.distanceKm.toFixed(1)} km
              </span>
            )}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
            {property.bedrooms !== null && <span>{property.bedrooms} BHK</span>}
            <span>
              {property.areaSqFt.toLocaleString("en-IN")} {property.areaUnit}
            </span>
            <span>
              ₹{Math.round(property.priceInr / Math.max(1, property.areaSqFt)).toLocaleString("en-IN")}/sq ft
            </span>
            {property.isApproximateLocation && (
              <span className="inline-flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400">
                <ShieldCheck className="h-3 w-3" /> Approx pin
              </span>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {presentationMode ? (
              <span className="inline-flex items-center gap-1 text-teal-600 dark:text-teal-400">
                <CheckCircle2 className="h-3.5 w-3.5" /> Client-safe view
              </span>
            ) : property.sourceType === "OWN" ? (
              <span className="font-medium text-emerald-700 dark:text-emerald-400">
                Listed by you
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-medium text-sky-700 dark:text-sky-400">
                <UserCheck className="h-3.5 w-3.5" />
                Via {property.originalAgent?.name}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {onShare && (
              <button
                type="button"
                onClick={() => onShare(property)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share
              </button>
            )}
            <Link
              to={`/properties/${property.id}`}
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-700 dark:bg-teal-600 dark:hover:bg-teal-500"
            >
              View
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
