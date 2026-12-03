import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { api } from "../lib/api";
import type { Agent, AgentSummary, LocalityPreset } from "../types/propsaathi";

interface ToastItem {
  id: number;
  message: string;
  tone: "success" | "error" | "info";
}

interface AppContextValue {
  agent: Agent | null;
  loadingAuth: boolean;
  allAgents: AgentSummary[];
  localities: LocalityPreset[];
  presentationMode: boolean;
  setPresentationMode: (v: boolean) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  compareIds: string[];
  toggleCompare: (id: string) => void;
  clearCompare: () => void;
  refreshAuth: () => Promise<void>;
  setAgent: (agent: Agent | null) => void;
  switchDemoAgent: (agentId: string) => Promise<void>;
  logout: () => Promise<void>;
  notify: (message: string, tone?: "success" | "error" | "info") => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [agent, setAgent] = useState<Agent | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [allAgents, setAllAgents] = useState<AgentSummary[]>([]);
  const [localities, setLocalities] = useState<LocalityPreset[]>([]);
  const [presentationMode, setPresentationMode] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback(
    (message: string, tone: "success" | "error" | "info" = "info") => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, message, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    [],
  );

  const refreshAuth = useCallback(async () => {
    try {
      const { agent: me } = await api.me();
      setAgent(me);
      const [{ agents }, { localities: locs }] = await Promise.all([
        api.listAgents(),
        api.getLocalities(),
      ]);
      setAllAgents(agents);
      setLocalities(locs);
    } catch {
      setAgent(null);
      try {
        const { localities: locs } = await api.getLocalities();
        setLocalities(locs);
      } catch {
        // ignore
      }
    } finally {
      setLoadingAuth(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      return next;
    });
  }, []);

  const switchDemoAgent = useCallback(
    async (agentId: string) => {
      const res = await api.demoSwitch(agentId);
      setAgent(res.agent);
      const { agents } = await api.listAgents();
      setAllAgents(agents);
      notify(`Switched workspace to ${res.agent.name}`, "success");
    },
    [notify],
  );

  const logout = useCallback(async () => {
    await api.logout();
    setAgent(null);
    setPresentationMode(false);
  }, []);

  const toggleCompare = useCallback(
    (id: string) => {
      setCompareIds((prev) => {
        if (prev.includes(id)) return prev.filter((x) => x !== id);
        if (prev.length >= 3) {
          notify("Compare up to 3 properties at once", "info");
          return prev;
        }
        return [...prev, id];
      });
    },
    [notify],
  );

  const clearCompare = useCallback(() => setCompareIds([]), []);

  return (
    <AppContext.Provider
      value={{
        agent,
        loadingAuth,
        allAgents,
        localities,
        presentationMode,
        setPresentationMode,
        darkMode,
        toggleDarkMode,
        compareIds,
        toggleCompare,
        clearCompare,
        refreshAuth,
        setAgent,
        switchDemoAgent,
        logout,
        notify,
      }}
    >
      {children}
      {/* Floating Toast Stack */}
      <div className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rounded-xl px-4 py-3 text-sm font-medium shadow-lg backdrop-blur-md transition-all ${
              t.tone === "success"
                ? "bg-emerald-600/95 text-white"
                : t.tone === "error"
                  ? "bg-rose-600/95 text-white"
                  : "bg-slate-900/95 text-white dark:bg-slate-100/95 dark:text-slate-900"
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
