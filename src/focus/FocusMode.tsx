import { useEffect, useState, type ReactNode } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { isTauri } from "../shell/fileIo";

interface FocusModeProps {
  children: ReactNode;
  enabled: boolean;
  onChange: (enabled: boolean) => void;
}

export function FocusModeChrome({ children, enabled, onChange }: FocusModeProps) {
  const [reveal, setReveal] = useState(false);

  useEffect(() => {
    const onMenu = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (id === "focus_mode") onChange(!enabled);
    };
    window.addEventListener("slate:menu", onMenu);
    return () => window.removeEventListener("slate:menu", onMenu);
  }, [enabled, onChange]);

  useEffect(() => {
    if (!isTauri()) return;
    void getCurrentWindow().setFullscreen(enabled).catch(() => undefined);
    return () => {
      void getCurrentWindow().setFullscreen(false).catch(() => undefined);
    };
  }, [enabled]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.shiftKey && e.key.toLowerCase() === "f") {
        e.preventDefault();
        onChange(!enabled);
      }
      if (enabled && e.key === "Escape") onChange(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled, onChange]);

  if (!enabled) return <>{children}</>;

  return (
    <div className="relative h-full">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-40 h-8"
        onMouseEnter={() => setReveal(true)}
      />
      <div
        className={
          reveal
            ? "slate-chrome absolute inset-x-0 top-0 z-50 flex items-center justify-between bg-charcoal-900/95 px-4 py-2 transition opacity-100"
            : "slate-chrome absolute inset-x-0 top-0 z-50 flex items-center justify-between bg-charcoal-900/95 px-4 py-2 transition opacity-0 hover:opacity-100"
        }
        onMouseLeave={() => setReveal(false)}
      >
        <span className="text-xs tracking-[0.2em] text-tungsten-500 uppercase">
          Focus
        </span>
        <button
          type="button"
          onClick={() => onChange(false)}
          className="rounded border border-charcoal-600 px-2 py-1 text-xs text-ink-soft"
        >
          Exit (Esc)
        </button>
      </div>
      <div className="h-full [&_.slate-chrome]:hidden">{children}</div>
    </div>
  );
}
