import type { RecentFile } from "./prefs";

interface EmptyStateProps {
  onOpenSample: () => void;
  onOpenFile?: () => void;
  onNew?: () => void;
  recents?: RecentFile[];
}

export function EmptyState({
  onOpenSample,
  onOpenFile,
  onNew,
  recents = [],
}: EmptyStateProps) {
  return (
    <div className="flex h-full items-center justify-center px-8">
      <div className="animate-slate-in max-w-xl text-center">
        <p
          className="mb-3 text-xs tracking-[0.35em] text-tungsten-500 uppercase"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Mark the take
        </p>
        <h1
          className="mb-4 text-6xl font-bold tracking-tight text-paper-50 sm:text-7xl"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Slate
        </h1>
        <p className="mx-auto mb-8 max-w-md text-base leading-relaxed text-ink-muted">
          Write on formatted pages. Fountain on disk. Calm stage light and a
          quiet room to draft.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenSample}
            className="rounded-md bg-tungsten-500 px-5 py-2.5 text-sm font-semibold text-charcoal-950 transition hover:bg-tungsten-400"
          >
            Open sample script
          </button>
          {onNew ? (
            <button
              type="button"
              onClick={onNew}
              className="rounded-md border border-charcoal-600 px-5 py-2.5 text-sm text-ink-soft transition hover:border-tungsten-500/60"
            >
              New
            </button>
          ) : null}
          {onOpenFile ? (
            <button
              type="button"
              onClick={onOpenFile}
              className="rounded-md border border-charcoal-600 px-5 py-2.5 text-sm text-ink-soft transition hover:border-tungsten-500/60"
            >
              Open…
            </button>
          ) : null}
        </div>
        {recents.length > 0 ? (
          <div className="mx-auto mt-10 max-w-sm text-left">
            <p className="mb-2 text-xs tracking-[0.2em] text-ink-muted uppercase">
              Recent
            </p>
            <ul className="space-y-1">
              {recents.slice(0, 5).map((r) => (
                <li key={r.path} className="truncate text-sm text-ink-soft">
                  {r.name}
                  <span className="ml-2 text-xs text-ink-muted">{r.path}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </div>
  );
}
