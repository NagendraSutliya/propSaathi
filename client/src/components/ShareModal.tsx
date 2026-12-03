import { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  QrCode,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { api } from "../lib/api";
import { generateWhatsAppShareMessage } from "../lib/formatters";
import type { AgentPropertyDTO } from "../types/propsaathi";

interface ShareModalProps {
  property: AgentPropertyDTO | null;
  onClose: () => void;
}

export function ShareModal({ property, onClose }: ShareModalProps) {
  const { agent, allAgents, notify } = useApp();
  const [audience, setAudience] = useState<"CUSTOMER" | "AGENT">("CUSTOMER");
  const [customerName, setCustomerName] = useState("");
  const [toAgentId, setToAgentId] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [generatedUrl, setGeneratedUrl] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setGeneratedUrl("");
    setQrDataUrl("");
    setNote("");
    setCustomerName("");
    setToAgentId("");
    setAudience("CUSTOMER");
  }, [property?.id]);

  useEffect(() => {
    if (!generatedUrl) {
      setQrDataUrl("");
      return;
    }
    QRCode.toDataURL(generatedUrl, {
      width: 180,
      margin: 1,
      color: { dark: "#0f172a", light: "#ffffff" },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(""));
  }, [generatedUrl]);

  if (!property || !agent) return null;

  const colleagues = allAgents.filter((a) => a.id !== agent.id);
  const canOnwardShare = property.canShareOnward;

  const handleGenerateLink = async () => {
    setSubmitting(true);
    try {
      if (audience === "CUSTOMER") {
        const { link } = await api.createCustomerLink({
          propertyId: property.id,
          customerName: customerName || undefined,
          customNote: note || undefined,
        });
        const fullUrl = `${window.location.origin}/p/${link.token}`;
        setGeneratedUrl(fullUrl);
        notify("Customer share link created with your contact attribution", "success");
      } else {
        const { share } = await api.shareWithAgent({
          propertyId: property.id,
          toAgentId: toAgentId || null,
          note: note || undefined,
        });
        const fullUrl = `${window.location.origin}/invite/${share.inviteToken}`;
        setGeneratedUrl(fullUrl);
        notify(
          toAgentId
            ? "Shared directly to agent's inbox & invite link generated"
            : "Broker invite link generated",
          "success",
        );
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : "Share failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappMessage = generatedUrl
    ? generateWhatsAppShareMessage({
        property,
        shareUrl: generatedUrl,
        sender: agent,
        audience,
        customNote: note || undefined,
      })
    : "";

  const whatsappHref = whatsappMessage
    ? `https://wa.me/?text=${encodeURIComponent(whatsappMessage)}`
    : "#";

  const handleCopy = async () => {
    if (!generatedUrl) return;
    await navigator.clipboard.writeText(generatedUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
    notify("Link copied to clipboard", "success");
  };

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Share this property
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              One complete profile — photos, permitted details, and location together.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          {/* Audience selector */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Share with
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setAudience("CUSTOMER");
                  setGeneratedUrl("");
                }}
                className={`rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition ${
                  audience === "CUSTOMER"
                    ? "border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                }`}
              >
                A customer
              </button>
              <button
                type="button"
                disabled={!canOnwardShare}
                onClick={() => {
                  setAudience("AGENT");
                  setGeneratedUrl("");
                }}
                className={`rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition ${
                  audience === "AGENT"
                    ? "border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                } ${!canOnwardShare ? "cursor-not-allowed opacity-50" : ""}`}
              >
                Another agent
              </button>
            </div>
          </div>

          {audience === "CUSTOMER" ? (
            <>
              <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-3.5 text-xs text-teal-900 dark:border-teal-900 dark:bg-teal-950/50 dark:text-teal-200">
                <div className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                  <div>
                    <strong>{agent.name}</strong> ({agent.agencyName}) will appear as
                    the customer contact. Owner contacts, private notes, and upstream
                    broker records stay strictly excluded.
                  </div>
                </div>
              </div>

              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer label (optional, e.g. Sharma Family)"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </>
          ) : (
            <>
              <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-3.5 text-xs text-sky-900 dark:border-sky-900 dark:bg-sky-950/50 dark:text-sky-200">
                <div className="flex items-start gap-2">
                  <Users className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                  <div>
                    The receiving agent sees permitted details, retains original agent
                    attribution, and can add it once to their inventory. Private owner
                    vault stays protected.
                  </div>
                </div>
              </div>

              <select
                value={toAgentId}
                onChange={(e) => setToAgentId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="">Generate open WhatsApp broker invite link</option>
                {colleagues.map((c) => (
                  <option key={c.id} value={c.id}>
                    Send directly to {c.name} ({c.agencyName})
                  </option>
                ))}
              </select>
            </>
          )}

          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
              audience === "CUSTOMER"
                ? "Optional message to show on the customer profile..."
                : "Optional co-broker note..."
            }
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />

          {!generatedUrl ? (
            <button
              type="button"
              disabled={submitting}
              onClick={handleGenerateLink}
              className="w-full rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:opacity-60"
            >
              {submitting
                ? "Creating secure share link..."
                : audience === "CUSTOMER"
                  ? "Generate Customer Link & WhatsApp Card"
                  : "Send & Generate Broker Link"}
            </button>
          ) : (
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={generatedUrl}
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                />
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>

              <div className="flex flex-col items-center gap-3 sm:flex-row">
                {qrDataUrl && (
                  <div className="shrink-0 rounded-xl border border-slate-200 bg-white p-2 text-center">
                    <img src={qrDataUrl} alt="Share QR" className="h-28 w-28" />
                    <div className="mt-1 flex items-center justify-center gap-1 text-[10px] font-semibold text-slate-500">
                      <QrCode className="h-3 w-3" /> Scan on phone
                    </div>
                  </div>
                )}
                <pre className="max-h-36 flex-1 overflow-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-2.5 text-[11px] text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                  {whatsappMessage}
                </pre>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <MessageCircle className="h-4 w-4" />
                  Share via WhatsApp
                </a>
                <a
                  href={generatedUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <ExternalLink className="h-4 w-4" />
                  Open Shared View
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
