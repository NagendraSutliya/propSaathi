import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BookmarkPlus, MapPin, ShieldCheck } from "lucide-react";
import { useApp } from "../context/AppContext";
import { api } from "../lib/api";
import { formatInr, formatPropertyType } from "../lib/formatters";
import type { AgentPropertyDTO } from "../types/propsaathi";

export function AgentInvitePage() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { notify } = useApp();
  const [property, setProperty] = useState<AgentPropertyDTO | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    api
      .claimAgentInvite(token)
      .then((res) => setProperty(res.property))
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Invite link invalid"),
      )
      .finally(() => setLoading(false));
  }, [token]);

  const handleSave = async () => {
    if (!property) return;
    try {
      await api.saveToInventory(property.id);
      notify("Property added to your inventory!", "success");
      navigate(`/properties/${property.id}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not save", "error");
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl bg-white p-10 text-center dark:bg-slate-900">
        Loading shared property invite...
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-rose-200 bg-white p-8 text-center dark:border-rose-900 dark:bg-slate-900">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Invite unavailable
        </h2>
        <p className="mt-2 text-sm text-slate-500">{error}</p>
        <Link
          to="/"
          className="mt-5 inline-block rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white"
        >
          Return to My inventory
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700 dark:bg-sky-950 dark:text-sky-300">
        <ShieldCheck className="h-3.5 w-3.5" />
        Co-Broker Invite • Original source: {property.originalAgent?.name}
      </div>

      {property.photos[0]?.url && (
        <img
          src={property.photos[0].url}
          alt={property.title}
          className="h-64 w-full rounded-2xl object-cover"
        />
      )}

      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {property.title}
          </h1>
          <div className="mt-1 flex items-center gap-1 text-sm text-slate-500">
            <MapPin className="h-4 w-4 text-teal-600" />
            {property.locality}, {property.city} •{" "}
            {formatPropertyType(property.propertyType)}
          </div>
        </div>
        <div className="text-2xl font-extrabold text-teal-700 dark:text-teal-400">
          {formatInr(property.priceInr, property.listingType)}
        </div>
      </div>

      <p className="text-sm text-slate-600 dark:text-slate-300">
        {property.description}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
        <Link
          to={`/properties/${property.id}`}
          className="text-xs font-semibold text-slate-600 hover:text-teal-700"
        >
          Open full profile →
        </Link>

        {!property.isSaved ? (
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-700"
          >
            <BookmarkPlus className="h-4 w-4" />
            Add to my inventory
          </button>
        ) : (
          <Link
            to={`/properties/${property.id}`}
            className="rounded-xl bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700"
          >
            Already in your inventory
          </Link>
        )}
      </div>
    </div>
  );
}
