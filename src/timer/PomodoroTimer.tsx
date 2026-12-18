import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  loadTimerPrefs,
  PRESET_OPTIONS,
  PRESETS,
  saveTimerPrefs,
  type TimerPrefs,
  type TimerPreset,
} from "./timerPrefs";
import { TomatoRing } from "./TomatoRing";

type Phase = "work" | "break" | "long_break";

interface PomodoroTimerProps {
  compact?: boolean;
}

function phaseSeconds(phase: Phase, prefs: TimerPrefs): number {
  if (phase === "work") return prefs.workMin * 60;
  if (phase === "break") return prefs.breakMin * 60;
  return prefs.longBreakMin * 60;
}

function clampMin(n: number, fallback: number): number {
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(180, Math.round(n));
}

export function PomodoroTimer({ compact }: PomodoroTimerProps) {
  const [prefs, setPrefs] = useState<TimerPrefs>(() => loadTimerPrefs());
  const [phase, setPhase] = useState<Phase>("work");
  const [remaining, setRemaining] = useState(
    () => loadTimerPrefs().workMin * 60,
  );
  const [running, setRunning] = useState(false);
  const [cycle, setCycle] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(
    null,
  );
  const phaseRef = useRef(phase);
  const cycleRef = useRef(cycle);
  const prefsRef = useRef(prefs);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const presetBtnRef = useRef<HTMLButtonElement>(null);
  phaseRef.current = phase;
  cycleRef.current = cycle;
  prefsRef.current = prefs;

  useEffect(() => {
    saveTimerPrefs(prefs);
  }, [prefs]);

  useEffect(() => {
    const onMenu = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (id === "timer_toggle" || id === "focus_timer") setRunning((r) => !r);
    };
    window.addEventListener("slate:menu", onMenu);
    return () => window.removeEventListener("slate:menu", onMenu);
  }, []);

  useLayoutEffect(() => {
    if (!menuOpen || !compact) {
      setMenuPos(null);
      return;
    }
    const update = () => {
      const rect = presetBtnRef.current?.getBoundingClientRect();
      if (!rect) return;
      setMenuPos({
        top: rect.bottom + 8,
        left: Math.max(8, rect.left + rect.width / 2 - 112),
      });
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [menuOpen, compact]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointer = (e: MouseEvent) => {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || presetBtnRef.current?.contains(t)) {
        return;
      }
      setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemaining((s) => {
        if (s > 1) return s - 1;
        const p = prefsRef.current;
        if (p.sound) {
          try {
            const ctx = new AudioContext();
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.connect(g);
            g.connect(ctx.destination);
            o.frequency.value = 660;
            g.gain.value = 0.04;
            o.start();
            o.stop(ctx.currentTime + 0.15);
          } catch {
            /* ignore */
          }
        }
        if (phaseRef.current === "work") {
          const nextCycle = cycleRef.current + 1;
          setCycle(nextCycle);
          if (nextCycle % p.cyclesUntilLong === 0) {
            setPhase("long_break");
            return p.longBreakMin * 60;
          }
          setPhase("break");
          return p.breakMin * 60;
        }
        setPhase("work");
        return p.workMin * 60;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const applyPreset = (preset: TimerPreset) => {
    if (preset === "custom") {
      const next: TimerPrefs = {
        ...prefs,
        preset: "custom",
        customEnabled: true,
      };
      setPrefs(next);
      setPhase("work");
      setRemaining(next.workMin * 60);
      setRunning(false);
      setCycle(0);
      return;
    }
    const next: TimerPrefs = {
      ...prefs,
      preset,
      ...PRESETS[preset],
      customEnabled: false,
    };
    setPrefs(next);
    setPhase("work");
    setRemaining(PRESETS[preset].workMin * 60);
    setRunning(false);
    setCycle(0);
    setMenuOpen(false);
  };

  const applyCustom = (workMin: number, breakMin: number) => {
    const next: TimerPrefs = {
      ...prefs,
      preset: "custom",
      customEnabled: true,
      workMin: clampMin(workMin, prefs.workMin),
      breakMin: clampMin(breakMin, prefs.breakMin),
      longBreakMin: Math.max(prefs.longBreakMin, clampMin(breakMin, 5) * 2),
    };
    setPrefs(next);
    setPhase("work");
    setRemaining(next.workMin * 60);
    setRunning(false);
    setCycle(0);
  };

  const resetPhase = () => {
    setRemaining(phaseSeconds(phase, prefs));
    setRunning(false);
  };

  const totalPhase = Math.max(1, phaseSeconds(phase, prefs));
  const progress = 1 - remaining / totalPhase;
  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");
  const phaseLabel =
    phase === "work" ? "Write" : phase === "break" ? "Break" : "Long break";
  const presetLabel =
    PRESET_OPTIONS.find((o) => o.id === prefs.preset)?.label ??
    `${prefs.workMin}/${prefs.breakMin}`;

  const presetMenu = (
    <div
      ref={menuRef}
      className="slate-chrome w-56 rounded-md border border-charcoal-600 bg-charcoal-800 p-2 text-ink-soft shadow-xl"
      role="menu"
      style={
        compact && menuPos
          ? { position: "fixed", top: menuPos.top, left: menuPos.left, zIndex: 100 }
          : undefined
      }
    >
      <div
        className="mb-1.5 px-1 text-[10px] tracking-[0.14em] text-ink-muted uppercase"
        style={{ fontFamily: "var(--font-display)" }}
      >
        Presets
      </div>
      <ul className="mb-2 space-y-0.5">
        {PRESET_OPTIONS.map((opt) => (
          <li key={opt.id}>
            <button
              type="button"
              role="menuitem"
              onClick={() => applyPreset(opt.id)}
              className={
                prefs.preset === opt.id
                  ? "flex w-full items-baseline justify-between rounded px-2 py-1 text-left text-[11px] text-tungsten-400"
                  : "flex w-full items-baseline justify-between rounded px-2 py-1 text-left text-[11px] text-paper-100/85 hover:bg-charcoal-700"
              }
            >
              <span>{opt.label}</span>
              <span className="text-ink-muted">{opt.hint}</span>
            </button>
          </li>
        ))}
      </ul>
      {prefs.preset === "custom" || prefs.customEnabled ? (
        <div className="flex items-end gap-2 border-t border-charcoal-600/60 pt-2">
          <label className="flex flex-1 flex-col gap-0.5 text-[10px] text-ink-muted">
            Work
            <input
              type="number"
              min={1}
              max={180}
              value={prefs.workMin}
              onChange={(e) =>
                applyCustom(Number(e.target.value), prefs.breakMin)
              }
              className="rounded border border-charcoal-600 bg-charcoal-950 px-1.5 py-1 font-mono text-xs text-paper-50 outline-none"
            />
          </label>
          <label className="flex flex-1 flex-col gap-0.5 text-[10px] text-ink-muted">
            Break
            <input
              type="number"
              min={1}
              max={60}
              value={prefs.breakMin}
              onChange={(e) =>
                applyCustom(prefs.workMin, Number(e.target.value))
              }
              className="rounded border border-charcoal-600 bg-charcoal-950 px-1.5 py-1 font-mono text-xs text-paper-50 outline-none"
            />
          </label>
        </div>
      ) : null}
      {!compact ? (
        <input
          value={prefs.intention}
          onChange={(e) => setPrefs({ ...prefs, intention: e.target.value })}
          placeholder="Session intention (local only)"
          className="mt-2 w-full rounded border border-charcoal-600 bg-charcoal-950 px-2 py-1 text-xs text-paper-50 outline-none"
        />
      ) : null}
    </div>
  );

  return (
    <div
      className={
        compact
          ? "relative flex items-center gap-2 text-xs text-ink-soft"
          : "relative flex flex-col gap-2 rounded-md border border-charcoal-600 bg-charcoal-800/80 px-3 py-2"
      }
      ref={rootRef}
    >
      <div className="flex items-center gap-2">
        <TomatoRing progress={progress} phase={phase} />
        <span className="font-mono text-sm text-tungsten-400">
          {mm}:{ss}
        </span>
        <span className="text-[10px] tracking-wider text-ink-muted uppercase">
          {phaseLabel}
        </span>
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className="rounded border border-charcoal-600 px-2 py-0.5 text-[11px] hover:border-tungsten-500/50"
        >
          {running ? "Pause" : "Start"}
        </button>
        <button
          type="button"
          onClick={resetPhase}
          className="rounded border border-charcoal-600 px-2 py-0.5 text-[11px] text-ink-muted"
        >
          Reset
        </button>
        <button
          ref={presetBtnRef}
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="rounded border border-charcoal-600 px-2 py-0.5 text-[11px] text-ink-muted hover:text-paper-50"
          aria-expanded={menuOpen}
          title="Timer presets"
        >
          {presetLabel}
        </button>
      </div>

      {menuOpen
        ? compact && menuPos
          ? createPortal(presetMenu, document.body)
          : !compact
            ? presetMenu
            : null
        : null}

      {!compact && !menuOpen ? (
        <input
          value={prefs.intention}
          onChange={(e) => setPrefs({ ...prefs, intention: e.target.value })}
          placeholder="Session intention (local only)"
          className="w-full rounded border border-charcoal-600 bg-charcoal-900 px-2 py-1 text-xs text-paper-50 outline-none"
        />
      ) : null}
    </div>
  );
}
