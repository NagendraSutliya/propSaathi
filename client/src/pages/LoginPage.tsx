import { useEffect, useState } from "react";
import {
  ArrowRight,
  Building2,
  Compass,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { api } from "../lib/api";

const DEMO_AGENTS = [
  {
    id: "agent_raj",
    name: "Raj Mehta",
    focus: "Hathoj & Kalwar",
    initials: "RM",
    accent: "bg-teal-600",
  },
  {
    id: "agent_anita",
    name: "Anita Shah",
    focus: "Gokulpura & West",
    initials: "AS",
    accent: "bg-sky-600",
  },
  {
    id: "agent_vikram",
    name: "Vikram Rathore",
    focus: "Kardhani Rentals",
    initials: "VR",
    accent: "bg-amber-600",
  },
];

const AI_TICKER_QUERIES = [
  {
    prompt: "3 BHK near Hathoj within 2 km under ₹90 L",
    tags: ["Center: Hathoj", "2 km Ring", "3 BHK", "≤ ₹90 L"],
  },
  {
    prompt: "2 BHK rental near Kardhani within 3 km under ₹25k",
    tags: ["Center: Kardhani", "3 km Ring", "For Rent", "≤ ₹25k"],
  },
  {
    prompt: "Commercial plot on Kalwar Road within 2 km",
    tags: ["Center: Kalwar Rd", "2 km Ring", "Commercial Plot"],
  },
];

export function LoginPage() {
  const { refreshAuth, notify, lang, toggleLang, darkMode, toggleDarkMode, t } = useApp();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("raj@propsaathi.in");
  const [password, setPassword] = useState("propsaathi123");
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [agencyName, setAgencyName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [tickerIdx, setTickerIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setTickerIdx((i) => (i + 1) % AI_TICKER_QUERIES.length);
    }, 3400);
    return () => clearInterval(timer);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === "login") {
        await api.login(email, password);
      } else {
        await api.register({ name, email, password, phone, agencyName });
      }
      await refreshAuth();
      notify("Welcome to PropSaathi", "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Authentication failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = async (agentId: string) => {
    setSubmitting(true);
    try {
      await api.demoSwitch(agentId);
      await refreshAuth();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Demo sign-in failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const activeQuery = AI_TICKER_QUERIES[tickerIdx];

  return (
    <div className="relative flex min-h-screen flex-col bg-slate-100 lg:h-screen lg:flex-row lg:overflow-hidden dark:bg-slate-950">
      {/* Left Futuristic Animated Geo-Radar + Real Estate Architectural Backdrop */}
      <div className="relative flex flex-1 flex-col justify-between overflow-hidden bg-[#040d12] p-5 text-white sm:p-7 lg:px-9 lg:py-6">
        {/* Real Estate Twilight Architectural Background Image */}
        <img
          src="/images/real-estate-hero.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-80"
        />
        {/* Atmospheric Dark-Teal Scrim so radar & text stay razor-sharp */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(4,13,18,0.82) 0%, rgba(5,22,26,0.58) 48%, rgba(4,13,18,0.88) 100%)",
          }}
        />
        {/* Perspective Animated Blueprint Grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(45, 212, 191, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(45, 212, 191, 0.14) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
            maskImage:
              "radial-gradient(ellipse at center, black 35%, transparent 82%)",
          }}
        />
        <div
          className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full opacity-30 blur-3xl"
          style={{ background: "radial-gradient(circle, #14b8a6, transparent 70%)" }}
        />
        <div
          className="pointer-events-none absolute -bottom-24 right-0 h-80 w-80 rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, #0ea5e9, transparent 70%)" }}
        />

        {/* Brand Header */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-emerald-500 text-slate-950 shadow-lg shadow-teal-500/30">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight text-white">
                PropSaathi
              </span>
              <div className="text-[9px] font-bold uppercase tracking-[0.2em] text-teal-300">
                Geo-Intelligent Broker OS
              </div>
            </div>
          </div>

          <div className="hidden items-center gap-2 rounded-full border border-teal-400/30 bg-teal-400/10 px-3 py-1 text-[11px] font-semibold text-teal-200 backdrop-blur sm:inline-flex">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            Live Map Radar Active
          </div>
        </div>

        {/* Center Compact Animated Geo-Radar & AI Prompt */}
        <div className="relative z-10 my-3 flex flex-col items-center justify-center gap-4">
          <div className="text-center">
            <h1 className="text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl xl:text-[38px]">
              {t.heroHeadline1}{" "}
              <span className="bg-gradient-to-r from-teal-300 via-emerald-300 to-sky-300 bg-clip-text text-transparent">
                {t.heroHeadline2}
              </span>
            </h1>
            <p className="mx-auto mt-1 max-w-lg text-xs text-slate-400">
              {t.heroDesc}
            </p>
          </div>

          {/* Animated AI Prompt Ticker */}
          <div className="w-full max-w-lg rounded-2xl border border-teal-500/25 bg-slate-900/80 px-3.5 py-2.5 shadow-xl backdrop-blur-xl">
            <div className="flex items-center gap-2 text-xs">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-teal-400" />
              <span className="truncate font-medium text-slate-100">
                “{activeQuery.prompt}”
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {activeQuery.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-teal-400/30 bg-teal-500/15 px-2 py-0.5 text-[10px] font-semibold text-teal-200"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* Animated 2 km Geo-Radar Visualization */}
          <div className="relative flex h-48 w-full max-w-lg items-center justify-center sm:h-52">
            <div className="relative flex h-44 w-44 items-center justify-center rounded-full border border-teal-400/30 bg-teal-500/5 shadow-[0_0_50px_rgba(20,184,166,0.18)] sm:h-48 sm:w-48">
              <div className="absolute inset-4 rounded-full border border-dashed border-teal-400/30" />
              <div className="absolute inset-10 rounded-full border border-teal-400/20" />
              <div className="ps-animate-pulse-ring absolute h-20 w-20 rounded-full border border-teal-300/60" />

              {/* Rotating Radar Sweep */}
              <div
                className="ps-animate-radar pointer-events-none absolute inset-0 rounded-full"
                style={{
                  background:
                    "conic-gradient(from 0deg, rgba(20,184,166,0.32) 0deg, rgba(20,184,166,0.06) 55deg, transparent 90deg, transparent 360deg)",
                }}
              />

              {/* Hathoj Center Pin */}
              <div className="relative z-10 flex flex-col items-center">
                <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-teal-500 text-slate-950 shadow-lg shadow-teal-500/50">
                  <Compass className="h-4 w-4" />
                </div>
                <span className="mt-1 rounded-full border border-teal-400/30 bg-slate-950/90 px-2 py-0.5 text-[10px] font-bold text-teal-200">
                  Hathoj • 2 km
                </span>
              </div>

              {/* Floating Pin 1 */}
              <div className="ps-animate-float absolute -left-10 top-3 z-20 flex flex-col items-center sm:-left-16">
                <div className="rounded-full border border-white/80 bg-gradient-to-r from-teal-600 to-emerald-600 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-lg">
                  ₹72 L • 0.5km
                </div>
                <div className="mt-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-teal-500 shadow">
                  <MapPin className="h-2.5 w-2.5 text-white" />
                </div>
              </div>

              {/* Floating Pin 2 */}
              <div className="ps-animate-float-alt absolute -right-12 top-6 z-20 flex flex-col items-center sm:-right-16">
                <div className="rounded-full border border-white/80 bg-gradient-to-r from-sky-600 to-cyan-600 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-lg">
                  ₹46 L • Network
                </div>
                <div className="mt-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-sky-500 shadow">
                  <MapPin className="h-2.5 w-2.5 text-white" />
                </div>
              </div>

              {/* Floating Pin 3 */}
              <div className="ps-animate-float-alt absolute -left-6 bottom-3 z-20 flex flex-col items-center sm:-left-12">
                <div className="rounded-full border border-white/80 bg-gradient-to-r from-teal-600 to-emerald-600 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-lg">
                  ₹88 L • 1.2km
                </div>
                <div className="mt-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-teal-500 shadow">
                  <MapPin className="h-2.5 w-2.5 text-white" />
                </div>
              </div>
            </div>

            {/* Floating Vault HUD */}
            <div className="ps-animate-float absolute bottom-1 right-0 hidden rounded-xl border border-white/15 bg-slate-900/85 px-3 py-2 text-left shadow-xl backdrop-blur-md sm:block">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                <ShieldCheck className="h-3 w-3" />
                Vault Protected
              </div>
              <div className="text-[11px] font-semibold text-white">
                Owner contacts locked
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-[11px] text-slate-400">
          <span>PropSaathi Web OS • Jaipur Geo-Engine</span>
          <span>Live Radius • Private Vaults • QR WhatsApp Links</span>
        </div>
      </div>

      {/* Right Sign In / Register Panel (Architectural blueprint backdrop) */}
      <div
        className="relative flex w-full items-center justify-center overflow-hidden bg-slate-50 p-4 sm:p-6 lg:w-[460px] lg:overflow-y-auto xl:w-[500px] dark:bg-slate-950"
        style={{
          backgroundImage:
            "radial-gradient(circle at 85% 15%, rgba(20, 184, 166, 0.12), transparent 45%), radial-gradient(circle at 15% 85%, rgba(14, 165, 233, 0.1), transparent 45%), linear-gradient(to right, rgba(148, 163, 184, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.08) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 100% 100%, 28px 28px, 28px 28px",
        }}
      >
        <div className="w-full max-w-md space-y-3.5">
          <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xl shadow-slate-200/60 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none sm:p-6">
            <div className="mb-3.5 flex items-start justify-between gap-2">
              <div>
                <h2 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {mode === "login" ? t.welcomeBroker : t.joinPropSaathi}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {mode === "login" ? t.loginSub : t.registerSub}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleLang}
                  className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {lang === "en" ? "EN / हिं" : "हिं / EN"}
                </button>
                <button
                  type="button"
                  onClick={toggleDarkMode}
                  className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-amber-300 dark:hover:bg-slate-800"
                >
                  {darkMode ? "☀" : "🌙"}
                </button>
              </div>
            </div>

            <div className="mb-3.5 flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setMode("login")}
                className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition ${
                  mode === "login"
                    ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {t.agentSignInTab}
              </button>
              <button
                type="button"
                onClick={() => setMode("register")}
                className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition ${
                  mode === "register"
                    ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {t.createAccountTab}
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-2.5">
              {mode === "register" && (
                <>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      required
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full Name (e.g. Suresh Verma)"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-3 text-sm focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="relative">
                      <Phone className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        required
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Phone / WhatsApp"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-8 pr-2.5 text-xs focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>
                    <div className="relative">
                      <Building2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        required
                        type="text"
                        value={agencyName}
                        onChange={(e) => setAgencyName(e.target.value)}
                        placeholder="Agency Name"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-8 pr-2.5 text-xs focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Work Email"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-3 text-sm focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  required
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-9 text-sm focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 py-2.5 text-sm font-bold text-white shadow-md shadow-teal-600/20 transition hover:from-teal-700 hover:to-emerald-700 disabled:opacity-60"
              >
                {submitting
                  ? "..."
                  : mode === "login"
                    ? t.signInBtn
                    : t.createWorkspaceBtn}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>

          {/* Compact 3-Column Demo Broker Switcher */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {t.demoBrokersTitle}
              </span>
              <span className="text-[10px] text-slate-400">{t.instantSwitch}</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {DEMO_AGENTS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleQuickDemo(d.id)}
                  className="group flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/60 p-2 text-left transition hover:border-teal-400 hover:bg-teal-50/50 sm:flex-col sm:items-start sm:gap-1 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:bg-teal-950/30"
                >
                  <div className="flex w-full items-center justify-between">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-white ${d.accent}`}
                    >
                      {d.initials}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal-600" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                      {d.name}
                    </div>
                    <div className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                      {d.focus}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
