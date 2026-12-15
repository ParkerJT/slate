import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  loadTheme,
  resolveTheme,
  saveTheme,
  type ThemeMode,
} from "./prefs";

interface ThemeContextValue {
  mode: ThemeMode;
  resolved: "light" | "dark";
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(() => loadTheme());
  const [resolved, setResolved] = useState<"light" | "dark">(() =>
    resolveTheme(loadTheme()),
  );

  useEffect(() => {
    const apply = () => {
      const r = resolveTheme(mode);
      setResolved(r);
      document.documentElement.dataset.theme = r;
      document.documentElement.classList.toggle("theme-light", r === "light");
      document.documentElement.classList.toggle("theme-dark", r === "dark");
    };
    apply();
    if (mode !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const onChange = () => apply();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [mode]);

  const value = useMemo(
    () => ({
      mode,
      resolved,
      setMode: (m: ThemeMode) => {
        saveTheme(m);
        setModeState(m);
      },
    }),
    [mode, resolved],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme requires ThemeProvider");
  return ctx;
}
