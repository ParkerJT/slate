import type { ReactNode } from "react";

interface AppShellProps {
  title: string;
  children: ReactNode;
  toolbar?: ReactNode;
}

export function AppShell({ title, children, toolbar }: AppShellProps) {
  return (
    <div className="flex h-full flex-col text-ink-soft">
      <header className="slate-chrome flex h-12 shrink-0 items-center justify-between border-b border-charcoal-600/60 bg-charcoal-900/70 px-4 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className="inline-flex h-6 w-6 items-center justify-center rounded-sm border border-tungsten-500/50 bg-charcoal-800 text-[10px] font-semibold tracking-[0.14em] text-tungsten-400"
            style={{ fontFamily: "var(--font-display)" }}
          >
            SL
          </span>
          <div className="leading-tight">
            <div
              className="text-[13px] font-semibold tracking-[0.18em] text-paper-100 uppercase"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Slate
            </div>
            <div className="text-[11px] text-ink-muted">{title}</div>
          </div>
        </div>
        {toolbar}
      </header>
      <main className="min-h-0 flex-1">{children}</main>
    </div>
  );
}
