import React from "react";
import { Link, NavLink } from "react-router-dom";
import {
  Building2,
  Compass,
  Eye,
  EyeOff,
  LayoutGrid,
  LogOut,
  Map,
  Moon,
  PlusCircle,
  Share2,
  ShieldCheck,
  Sun,
  Users,
} from "lucide-react";
import { useApp } from "../context/AppContext";

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    agent,
    allAgents,
    presentationMode,
    setPresentationMode,
    darkMode,
    toggleDarkMode,
    switchDemoAgent,
    logout,
  } = useApp();

  const navItems = [
    { to: "/", label: "My inventory", icon: LayoutGrid },
    { to: "/map", label: "Map search", icon: Map },
    { to: "/shared", label: "Shared with me", icon: Users },
    { to: "/shares", label: "Shares & leads", icon: Share2 },
    { to: "/properties/new", label: "Add property", icon: PlusCircle },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 lg:flex lg:h-screen lg:flex-col lg:overflow-hidden">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 shrink-0 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex w-full items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-emerald-600 text-white shadow-sm">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                PropSaathi
              </span>
              <span className="ml-2 hidden rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-700 sm:inline-block dark:bg-teal-950 dark:text-teal-300">
                Geo-Radius Beta
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Customer Presentation Mode Toggle */}
            <button
              type="button"
              onClick={() => setPresentationMode(!presentationMode)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                presentationMode
                  ? "border-amber-400 bg-amber-50 text-amber-800 shadow-sm dark:border-amber-600 dark:bg-amber-950/60 dark:text-amber-300"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              }`}
              title="Hide private owner contacts, internal notes, and original broker sources while presenting to a customer"
            >
              {presentationMode ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Presentation Mode ON</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Customer Presentation</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={toggleDarkMode}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              title="Toggle light/dark theme"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Quick Multi-Agent Switcher for instant testing of A <-> B <-> C */}
            {agent && allAgents.length > 1 && (
              <select
                value={agent.id}
                onChange={(e) => switchDemoAgent(e.target.value)}
                aria-label="Switch active agent workspace"
                className="hidden rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-teal-500 focus:outline-none md:block dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {allAgents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.avatarInitials})
                  </option>
                ))}
              </select>
            )}

            {agent && (
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-teal-800 dark:bg-teal-900 dark:text-teal-200">
                  {agent.avatarInitials}
                </div>
                <button
                  type="button"
                  onClick={logout}
                  title="Sign out"
                  className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {presentationMode && (
          <div className="border-t border-amber-200 bg-amber-50 px-4 py-1.5 text-center text-xs font-semibold text-amber-800 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
            Customer Presentation Mode is active — Owner contacts, internal broker notes, and original listing sources are hidden at the API layer.
          </div>
        )}
      </header>

      {/* Body: Fixed Left Sidebar + Independent Scrollable Main Content */}
      <div className="flex flex-1 flex-col lg:min-h-0 lg:flex-row">
        <aside className="shrink-0 border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 lg:relative lg:z-20 lg:flex lg:w-64 lg:flex-col lg:justify-between lg:overflow-y-auto lg:border-b-0 lg:border-r lg:px-4 lg:py-5 lg:shadow-[8px_0_24px_-8px_rgba(15,23,42,0.12)] dark:lg:shadow-[8px_0_24px_-8px_rgba(0,0,0,0.5)]">
          <div>
            <div className="mb-2.5 hidden px-3 text-[11px] font-bold uppercase tracking-widest text-slate-400 lg:block">
              Agent Workspace
            </div>

            <nav className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:gap-1.5 lg:overflow-visible lg:pb-0">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === "/"}
                    className={({ isActive }) =>
                      `group flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all ${
                        isActive
                          ? "bg-gradient-to-r from-teal-50 to-emerald-50/70 text-teal-800 ring-1 ring-teal-200/80 shadow-xs dark:from-teal-950/80 dark:to-emerald-950/40 dark:text-teal-300 dark:ring-teal-800/60"
                          : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition ${
                            isActive
                              ? "bg-teal-600 text-white shadow-xs"
                              : "bg-slate-100 text-slate-500 group-hover:bg-white group-hover:text-teal-700 dark:bg-slate-800 dark:text-slate-400 dark:group-hover:bg-slate-700"
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="truncate">{item.label}</span>
                        {isActive && (
                          <span className="ml-auto hidden h-1.5 w-1.5 rounded-full bg-teal-600 lg:block" />
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </nav>
          </div>

          {/* Bottom Pinned Cards (Desktop) */}
          <div className="mt-6 hidden space-y-3 lg:block">
            {/* <Link
              to="/map?locality=Hathoj&radiusKm=2"
              className="block rounded-2xl border border-teal-200/80 bg-gradient-to-br from-teal-50 via-white to-emerald-50/70 p-3.5 transition hover:border-teal-300 hover:shadow-sm dark:border-teal-900/60 dark:from-teal-950/50 dark:via-slate-900 dark:to-emerald-950/30"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-teal-800 dark:text-teal-300">
                <Compass className="h-4 w-4 text-teal-600" />
                Hathoj • 2 km Radar
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                Jump straight to Hathoj center map with live 2 km radius pins.
              </p>
            </Link> */}

            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                <ShieldCheck className="h-3.5 w-3.5" />
                Your Network
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                Great properties. Trusted connections. Private vaults stay server-locked.
              </p>
              {agent && (
                <div className="mt-3 flex items-center gap-2.5 border-t border-slate-200/80 pt-3 dark:border-slate-700/70">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">
                    {agent.avatarInitials}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                      {agent.name}
                    </div>
                    <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {agent.agencyName}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Main Workspace (Scrolls independently on desktop) */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:overflow-y-auto lg:px-8">
          <div className="mx-auto max-w-[1360px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
