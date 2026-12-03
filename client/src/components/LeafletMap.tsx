import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { formatInr } from "../lib/formatters";
import type { AgentPropertyDTO } from "../types/propsaathi";

interface LeafletMapProps {
  properties: AgentPropertyDTO[];
  centerLat: number | null;
  centerLng: number | null;
  centerLabel?: string;
  radiusKm: number | null;
  selectedId?: string | null;
  hoveredId?: string | null;
  onSelectProperty?: (property: AgentPropertyDTO) => void;
  onMapClick?: (lat: number, lng: number) => void;
  pickPinMode?: boolean;
  darkMode?: boolean;
  heightClass?: string;
}

export function LeafletMap({
  properties,
  centerLat,
  centerLng,
  centerLabel,
  radiusKm,
  selectedId,
  hoveredId,
  onSelectProperty,
  onMapClick,
  pickPinMode = false,
  darkMode = false,
  heightClass = "h-[540px]",
}: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const overlayGroupRef = useRef<L.LayerGroup | null>(null);
  const lastGeoKeyRef = useRef<string>("");
  const [mapStyle, setMapStyle] = useState<"street" | "satellite">("street");

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialLat = centerLat ?? 26.9536; // Hathoj default
    const initialLng = centerLng ?? 75.7024;

    const map = L.map(containerRef.current, {
      center: [initialLat, initialLng],
      zoom: 13,
      zoomControl: true,
    });

    const overlayGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    overlayGroupRef.current = overlayGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      overlayGroupRef.current = null;
    };
  }, []);

  // Update map click handler
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handler = (e: L.LeafletMouseEvent) => {
      onMapClick?.(
        Number(e.latlng.lat.toFixed(6)),
        Number(e.latlng.lng.toFixed(6)),
      );
    };

    map.on("click", handler);
    if (containerRef.current) {
      containerRef.current.style.cursor = pickPinMode ? "crosshair" : "";
    }

    return () => {
      map.off("click", handler);
    };
  }, [onMapClick, pickPinMode]);

  // Swap Street (OpenStreetMap) / Satellite (Esri) basemap dynamically — zero API key needed
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const customTileUrl = import.meta.env.VITE_MAP_TILE_URL;
    const tileUrl =
      mapStyle === "satellite"
        ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
        : customTileUrl || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

    const attribution =
      mapStyle === "satellite"
        ? "&copy; Esri, Maxar, Earthstar Geographics"
        : "&copy; OpenStreetMap contributors";

    const layer = L.tileLayer(tileUrl, {
      attribution,
      maxZoom: 19,
    });
    layer.addTo(map);
    tileLayerRef.current = layer;
  }, [mapStyle]);

  // Render radius circle, center pin, and property markers
  useEffect(() => {
    const map = mapRef.current;
    const group = overlayGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    let radiusCircle: L.Circle | null = null;

    if (centerLat !== null && centerLng !== null) {
      if (radiusKm && radiusKm > 0) {
        radiusCircle = L.circle([centerLat, centerLng], {
          radius: radiusKm * 1000,
          color: "#0d9488",
          weight: 2,
          dashArray: "6 6",
          fillColor: "#14b8a6",
          fillOpacity: 0.1,
        }).addTo(group);
      }

      const centerIcon = L.divIcon({
        className: "ps-center-marker",
        html: `<div class="ps-center-pulse" title="${centerLabel || "Search center"}"></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      });

      const centerMarker = L.marker([centerLat, centerLng], {
        icon: centerIcon,
        zIndexOffset: -500,
      }).addTo(group);

      if (centerLabel) {
        centerMarker.bindTooltip(
          radiusKm ? `${centerLabel} • ${radiusKm} km radius` : centerLabel,
          { direction: "top", offset: [0, -10] },
        );
      }
    }

    const markerCoords: [number, number][] = [];

    for (const prop of properties) {
      const isSelected = prop.id === selectedId || prop.id === hoveredId;
      const isSold = ["SOLD", "RENTED", "WITHDRAWN"].includes(prop.availability);
      const pinTone = isSold
        ? "ps-pin-sold"
        : prop.sourceType === "OWN"
          ? "ps-pin-own"
          : "ps-pin-network";

      const priceText = formatInr(prop.priceInr, prop.listingType);
      const distTag =
        prop.distanceKm !== undefined
          ? ` <span style="opacity:0.85;font-weight:500">• ${prop.distanceKm.toFixed(1)}km</span>`
          : "";

      const pinColors = isSold
        ? { top: "#64748b", bottom: "#475569" }
        : prop.sourceType === "OWN"
          ? { top: "#14b8a6", bottom: "#0f766e" }
          : { top: "#0ea5e9", bottom: "#0369a1" };
      const gradId = `pinGrad_${prop.id.replace(/[^a-zA-Z0-9]/g, "")}`;

      const pinSvg = `<svg class="ps-pin-svg" width="26" height="32" viewBox="0 0 26 32" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="${gradId}" x1="13" y1="1" x2="13" y2="29" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="${pinColors.top}"/>
            <stop offset="100%" stop-color="${pinColors.bottom}"/>
          </linearGradient>
        </defs>
        <ellipse cx="13" cy="30" rx="5.5" ry="1.8" fill="rgba(15,23,42,0.28)"/>
        <path d="M13 1.5C7.201 1.5 2.5 6.201 2.5 12C2.5 19.35 10.95 27.95 12.35 29.32C12.71 29.67 13.29 29.67 13.65 29.32C15.05 27.95 23.5 19.35 23.5 12C23.5 6.201 18.799 1.5 13 1.5Z" fill="url(#${gradId})" stroke="#ffffff" stroke-width="2"/>
        <path d="M9.2 12.4L13 9.2L16.8 12.4V16.1C16.8 16.43 16.53 16.7 16.2 16.7H14.1V14.2H11.9V16.7H9.8C9.47 16.7 9.2 16.43 9.2 16.1V12.4Z" fill="#ffffff"/>
      </svg>`;

      const icon = L.divIcon({
        className: "ps-price-marker",
        html: `<div class="ps-pin-wrap ${pinTone} ${isSelected ? "ps-pin-active" : ""}">
          <div class="ps-pill">${priceText}${distTag}</div>
          ${pinSvg}
        </div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([prop.latitude, prop.longitude], {
        icon,
        zIndexOffset: isSelected ? 1000 : 200,
        riseOnHover: true,
      }).addTo(group);

      marker.on("click", (e) => {
        L.DomEvent.stopPropagation(e);
        onSelectProperty?.(prop);
      });

      marker.bindTooltip(
        `${prop.title} (${prop.locality})${prop.distanceKm !== undefined ? ` • ${prop.distanceKm} km` : ""}`,
        { direction: "top", offset: [0, -56] },
      );

      markerCoords.push([prop.latitude, prop.longitude]);
    }

    // Re-fit map bounds cleanly when center/radius changes
    const geoKey = `${centerLat ?? "none"}_${centerLng ?? "none"}_${radiusKm ?? "none"}_${properties.length}`;
    if (geoKey !== lastGeoKeyRef.current) {
      lastGeoKeyRef.current = geoKey;
      if (radiusCircle) {
        map.fitBounds(radiusCircle.getBounds(), { padding: [32, 32], maxZoom: 15 });
      } else if (centerLat !== null && centerLng !== null) {
        map.setView([centerLat, centerLng], 14);
      } else if (markerCoords.length > 0) {
        map.fitBounds(L.latLngBounds(markerCoords), { padding: [40, 40], maxZoom: 14 });
      }
    }
  }, [
    properties,
    centerLat,
    centerLng,
    centerLabel,
    radiusKm,
    selectedId,
    hoveredId,
    onSelectProperty,
  ]);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900 ${
        darkMode && mapStyle === "street" ? "ps-map-dark" : ""
      } ${heightClass}`}
    >
      <div ref={containerRef} className="h-full w-full" />
      {/* Street / Satellite Map Layer Switcher */}
      <div className="absolute right-3 top-3 z-[450] flex overflow-hidden rounded-xl border border-slate-200/90 bg-white/95 p-0.5 text-[11px] font-semibold shadow-md backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
        <button
          type="button"
          onClick={() => setMapStyle("street")}
          className={`rounded-lg px-2.5 py-1 transition ${
            mapStyle === "street"
              ? "bg-teal-600 text-white"
              : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          Map
        </button>
        <button
          type="button"
          onClick={() => setMapStyle("satellite")}
          className={`rounded-lg px-2.5 py-1 transition ${
            mapStyle === "satellite"
              ? "bg-teal-600 text-white"
              : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          Satellite
        </button>
      </div>
      {pickPinMode && (
        <div className="pointer-events-none absolute left-1/2 top-3 z-[500] -translate-x-1/2 rounded-full bg-slate-900/85 px-3.5 py-1.5 text-xs font-semibold text-white shadow-lg backdrop-blur">
          Click anywhere on the map to set the center pin
        </div>
      )}
    </div>
  );
}
