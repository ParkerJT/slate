import { useEffect, type ReactNode } from "react";

interface AppShellProps {
  title: string;
  children: ReactNode;
  toolbar?: ReactNode;
  center?: ReactNode;
}

/** Dim top-bar identity/stats and the feature rail after the mouse sits still. */
const CHROME_IDLE_MS = 3000;

export function AppShell({ title, children, toolbar, center }: AppShellProps) {
  useEffect(() => {
    const root = document.documentElement;
    let timer: number | null = null;
    const restore = () => {
      root.classList.remove("slate-chrome-idle");
      if (timer != null) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        root.classList.add("slate-chrome-idle");
        timer = null;
      }, CHROME_IDLE_MS);
    };
    restore();
    window.addEventListener("mousemove", restore);
    window.addEventListener("mousedown", restore);
    window.addEventListener("click", restore);
    return () => {
      if (timer != null) window.clearTimeout(timer);
      root.classList.remove("slate-chrome-idle");
      window.removeEventListener("mousemove", restore);
      window.removeEventListener("mousedown", restore);
      window.removeEventListener("click", restore);
    };
  }, []);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden text-ink-soft">
      <header className="slate-chrome flex h-12 shrink-0 items-center justify-between gap-3 border-b border-charcoal-600/60 bg-charcoal-900/70 px-4 backdrop-blur-md">
        <div className="slate-chrome-dim flex min-w-0 items-center gap-3">
          <span
            aria-hidden
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border border-tungsten-500/50 bg-charcoal-800 text-[10px] font-semibold tracking-[0.14em] text-tungsten-400"
            style={{ fontFamily: "var(--font-display)" }}
          >
            SL
          </span>
          <div className="min-w-0 leading-tight">
            <div
              className="text-[13px] font-semibold tracking-[0.18em] text-paper-100 uppercase"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Slate
            </div>
            <div className="truncate text-[11px] text-ink-muted">{title}</div>
          </div>
        </div>
        {center ? <div className="hidden sm:block">{center}</div> : null}
        <div className="slate-chrome-dim">{toolbar}</div>
      </header>
      <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {children}
      </main>
    </div>
  );
}
