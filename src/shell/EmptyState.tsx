interface EmptyStateProps {
  onOpenSample: () => void;
}

export function EmptyState({ onOpenSample }: EmptyStateProps) {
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
          An offline Fountain screenplay editor. Calm stage light, industry
          formatting, and a quiet room to write.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenSample}
            className="rounded-md bg-tungsten-500 px-5 py-2.5 text-sm font-semibold text-charcoal-950 transition hover:bg-tungsten-400"
          >
            Open sample script
          </button>
          <span className="text-sm text-ink-muted">
            Write on formatted pages · Fountain on disk
          </span>
        </div>
      </div>
    </div>
  );
}
