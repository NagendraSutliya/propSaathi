import { useState } from "react";
import { GitCompare, X } from "lucide-react";
import { useApp } from "../context/AppContext";
import { formatInr, formatPropertyType } from "../lib/formatters";
import type { AgentPropertyDTO } from "../types/propsaathi";

export function CompareDrawer({ properties }: { properties: AgentPropertyDTO[] }) {
  const { compareIds, toggleCompare, clearCompare } = useApp();
  const [open, setOpen] = useState(false);

  const selected = properties.filter((p) => compareIds.includes(p.id));
  if (compareIds.length === 0) return null;

  return (
    <>
      <div className="fixed bottom-5 left-1/2 z-[900] flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-slate-200 bg-slate-900/95 px-4 py-2.5 text-white shadow-2xl backdrop-blur-md dark:border-slate-700">
        <GitCompare className="h-4 w-4 text-teal-400" />
        <span className="text-xs font-semibold">
          {compareIds.length} selected to compare
        </span>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-lg bg-teal-600 px-3 py-1 text-xs font-bold text-white hover:bg-teal-500"
        >
          Compare Now
        </button>
        <button
          type="button"
          onClick={clearCompare}
          className="text-xs text-slate-400 hover:text-white"
        >
          Clear
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-[1050] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm">
          <div className="w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Side-by-Side Property Comparison
              </h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-x-auto p-6">
              {selected.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Selected properties are outside the current filter view. Reset filters to compare them.
                </p>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800">
                      <th className="py-2 pr-4 text-xs font-semibold uppercase text-slate-400">
                        Metric
                      </th>
                      {selected.map((p) => (
                        <th key={p.id} className="min-w-[180px] py-2 px-3">
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-bold text-slate-900 dark:text-white">
                              {p.title}
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleCompare(p.id)}
                              className="text-slate-400 hover:text-rose-500"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    <tr>
                      <td className="py-3 pr-4 font-medium text-slate-500">Price</td>
                      {selected.map((p) => (
                        <td key={p.id} className="px-3 py-3 font-bold text-teal-700 dark:text-teal-400">
                          {formatInr(p.priceInr, p.listingType)}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-medium text-slate-500">Locality</td>
                      {selected.map((p) => (
                        <td key={p.id} className="px-3 py-3">
                          {p.locality}
                          {p.distanceKm !== undefined ? ` (${p.distanceKm} km)` : ""}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-medium text-slate-500">Type & Config</td>
                      {selected.map((p) => (
                        <td key={p.id} className="px-3 py-3">
                          {p.bedrooms ? `${p.bedrooms} BHK ` : ""}
                          {formatPropertyType(p.propertyType)}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-medium text-slate-500">Area</td>
                      {selected.map((p) => (
                        <td key={p.id} className="px-3 py-3">
                          {p.areaSqFt.toLocaleString("en-IN")} {p.areaUnit}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-medium text-slate-500">Rate / sq ft</td>
                      {selected.map((p) => (
                        <td key={p.id} className="px-3 py-3">
                          ₹{Math.round(p.priceInr / Math.max(1, p.areaSqFt)).toLocaleString("en-IN")}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-medium text-slate-500">Amenities</td>
                      {selected.map((p) => (
                        <td key={p.id} className="px-3 py-3 text-xs text-slate-600 dark:text-slate-300">
                          {p.amenities.join(", ") || "—"}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
