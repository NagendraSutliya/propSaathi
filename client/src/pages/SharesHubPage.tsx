import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Ban, Copy, ExternalLink, Eye, MessageSquare, Users } from "lucide-react";
import { useApp } from "../context/AppContext";
import { api } from "../lib/api";
import { formatInr } from "../lib/formatters";

export function SharesHubPage() {
  const { agent, notify } = useApp();
  const [agentShares, setAgentShares] = useState<any[]>([]);
  const [customerLinks, setCustomerLinks] = useState<any[]>([]);
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getOutgoingShares();
      setAgentShares(data.agentShares);
      setCustomerLinks(data.customerLinks);
      setInquiries(data.inquiries);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load shares", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadAll();
  }, [loadAll, agent?.id]);

  const handleRevokeAgentShare = async (shareId: string) => {
    try {
      const res = await api.revokeAgentShare(shareId);
      notify(
        `Access revoked (cascaded across ${res.revokedShareCount} share record(s) & downstream customer links)`,
        "info",
      );
      loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Revocation failed", "error");
    }
  };

  const handleRevokeCustomerLink = async (linkId: string) => {
    try {
      await api.revokeCustomerLink(linkId);
      notify("Customer share link disabled", "info");
      loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not disable link", "error");
    }
  };

  const copyLink = async (path: string) => {
    const url = `${window.location.origin}${path}`;
    await navigator.clipboard.writeText(url);
    notify("Link copied to clipboard", "success");
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
          Governance & Attribution
        </div>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Shares, links & customer leads
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Track active customer links, incoming buyer inquiries, and revoke downstream broker access in one click.
        </p>
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-3xl bg-white dark:bg-slate-900" />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Customer Share Links */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <ExternalLink className="h-4 w-4 text-teal-600" />
              Your customer share links
            </h2>
            <div className="mt-4 space-y-3">
              {customerLinks.length === 0 ? (
                <p className="text-xs text-slate-500">No customer links created yet.</p>
              ) : (
                customerLinks.map((link) => (
                  <div
                    key={link.id}
                    className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          to={`/properties/${link.property.id}`}
                          className="font-bold text-slate-900 hover:text-teal-700 dark:text-white"
                        >
                          {link.property.title}
                        </Link>
                        <div className="text-xs text-slate-500">
                          {link.customerName ? `For ${link.customerName} • ` : ""}
                          {formatInr(link.property.priceInr)} • {link.property.locality}
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          link.status === "ACTIVE"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                            : "bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                        }`}
                      >
                        {link.status}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Eye className="h-3.5 w-3.5" />
                        {link.viewCount} views
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => copyLink(`/p/${link.token}`)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-semibold hover:bg-slate-50 dark:border-slate-700"
                        >
                          <Copy className="h-3 w-3" /> Copy
                        </button>
                        <a
                          href={`/p/${link.token}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 font-semibold text-white hover:bg-teal-700 dark:bg-teal-600"
                        >
                          Open
                        </a>
                        {link.status === "ACTIVE" && (
                          <button
                            type="button"
                            onClick={() => handleRevokeCustomerLink(link.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            <Ban className="h-3 w-3" /> Disable
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Broker Shares & Cascading Revocation */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Users className="h-4 w-4 text-sky-600" />
              Co-broker shares & access control
            </h2>
            <div className="mt-4 space-y-3">
              {agentShares.length === 0 ? (
                <p className="text-xs text-slate-500">No co-broker shares yet.</p>
              ) : (
                agentShares.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">
                          {s.property.title}
                        </div>
                        <div className="text-xs text-slate-500">
                          {s.fromAgent.name} →{" "}
                          {s.toAgent ? `${s.toAgent.name} (${s.toAgent.agencyName})` : "Open Broker Invite"}
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          s.status === "ACTIVE"
                            ? "bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-300"
                            : "bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                        }`}
                      >
                        {s.status}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => copyLink(`/invite/${s.inviteToken}`)}
                        className="inline-flex items-center gap-1 text-slate-600 hover:text-teal-700 dark:text-slate-300"
                      >
                        <Copy className="h-3 w-3" /> Copy invite link
                      </button>
                      {s.status === "ACTIVE" && (
                        <button
                          type="button"
                          onClick={() => handleRevokeAgentShare(s.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          <Ban className="h-3 w-3" /> Revoke Access (Cascades)
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Customer Inquiries */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <MessageSquare className="h-4 w-4 text-emerald-600" />
              Customer callback & visit inquiries
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {inquiries.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No customer inquiries yet. Share a customer link (`/p/...`) and submit a test inquiry to see B-as-contact routing in action.
                </p>
              ) : (
                inquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {inq.customerName}
                      </span>
                      <span className="text-xs font-mono text-teal-700 dark:text-teal-400">
                        {inq.customerPhone}
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-medium text-slate-500">
                      Property: {inq.property.title} ({inq.property.locality})
                    </div>
                    {inq.message && (
                      <p className="mt-2 rounded-xl bg-slate-50 p-2.5 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        “{inq.message}”
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
