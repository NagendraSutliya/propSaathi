import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { api } from "../lib/api";
import {
  getTranslations,
  type Language,
  type TranslationStrings,
} from "../lib/i18n";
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
  lang: Language;
  toggleLang: () => void;
  t: TranslationStrings;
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
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem("propsaathi_theme") === "dark";
    } catch {
      return false;
    }
  });
  const [lang, setLang] = useState<Language>(() => {
    try {
      return localStorage.getItem("propsaathi_lang") === "hi" ? "hi" : "en";
    } catch {
      return "en";
    }
  });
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
      const [{ agent: me }, { localities: locs }] = await Promise.all([
        api.session(),
        api.getLocalities(),
      ]);
      setLocalities(locs);
      if (me) {
        setAgent(me);
        const { agents } = await api.listAgents();
        setAllAgents(agents);
      } else {
        setAgent(null);
        setAllAgents([]);
      }
    } catch {
      setAgent(null);
      setAllAgents([]);
    } finally {
      setLoadingAuth(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    document.documentElement.style.colorScheme = darkMode ? "dark" : "light";
    try {
      localStorage.setItem("propsaathi_theme", darkMode ? "dark" : "light");
    } catch {
      // ignore
    }
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem("propsaathi_lang", lang);
    } catch {
      // ignore
    }
  }, [lang]);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => !prev);
  }, []);

  const toggleLang = useCallback(() => {
    setLang((prev) => (prev === "en" ? "hi" : "en"));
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
  const t = getTranslations(lang);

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
        lang,
        toggleLang,
        t,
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
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`rounded-xl px-4 py-3 text-sm font-medium shadow-lg backdrop-blur-md transition-all ${
              toast.tone === "success"
                ? "bg-emerald-600/95 text-white"
                : toast.tone === "error"
                  ? "bg-rose-600/95 text-white"
                  : "bg-slate-900/95 text-white dark:bg-slate-100/95 dark:text-slate-900"
            }`}
          >
            {toast.message}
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
