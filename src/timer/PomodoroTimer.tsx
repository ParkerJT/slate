import { useEffect, useRef, useState } from "react";
import {
  loadTimerPrefs,
  PRESETS,
  saveTimerPrefs,
  type TimerPrefs,
  type TimerPreset,
} from "./timerPrefs";

type Phase = "work" | "break" | "long_break";

interface PomodoroTimerProps {
  compact?: boolean;
}

function phaseSeconds(phase: Phase, prefs: TimerPrefs): number {
  if (phase === "work") return prefs.workMin * 60;
  if (phase === "break") return prefs.breakMin * 60;
  return prefs.longBreakMin * 60;
}

export function PomodoroTimer({ compact }: PomodoroTimerProps) {
  const [prefs, setPrefs] = useState<TimerPrefs>(() => loadTimerPrefs());
  const [phase, setPhase] = useState<Phase>("work");
  const [remaining, setRemaining] = useState(() => loadTimerPrefs().workMin * 60);
  const [running, setRunning] = useState(false);
  const [cycle, setCycle] = useState(0);
  const phaseRef = useRef(phase);
  const cycleRef = useRef(cycle);
  const prefsRef = useRef(prefs);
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
    const next = { ...prefs, preset, ...PRESETS[preset] };
    setPrefs(next);
    setPhase("work");
    setRemaining(PRESETS[preset].workMin * 60);
    setRunning(false);
    setCycle(0);
  };

  const resetPhase = () => {
    setRemaining(phaseSeconds(phase, prefs));
    setRunning(false);
  };

  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");
  const phaseLabel =
    phase === "work" ? "Write" : phase === "break" ? "Break" : "Long break";

  return (
    <div
      className={
        compact
          ? "flex items-center gap-2 text-xs text-ink-soft"
          : "flex flex-col gap-2 rounded-md border border-charcoal-600 bg-charcoal-800/80 px-3 py-2"
      }
    >
      <div className="flex items-center gap-2">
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
        {!compact ? (
          <>
            <button
              type="button"
              onClick={() => applyPreset("pomodoro")}
              className={
                prefs.preset === "pomodoro"
                  ? "text-[11px] text-tungsten-400"
                  : "text-[11px] text-ink-muted"
              }
            >
              25/5
            </button>
            <button
              type="button"
              onClick={() => applyPreset("sprint")}
              className={
                prefs.preset === "sprint"
                  ? "text-[11px] text-tungsten-400"
                  : "text-[11px] text-ink-muted"
              }
            >
              15/3
            </button>
          </>
        ) : null}
      </div>
      {!compact ? (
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
