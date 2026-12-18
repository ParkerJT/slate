/** Option D — small tomato with a progress dot-ring. */

interface TomatoRingProps {
  /** 0–1 phase progress (elapsed / total). */
  progress: number;
  /** Break phases use a cooler ring tint. */
  phase: "work" | "break" | "long_break";
  size?: number;
}

const DOTS = 12;

export function TomatoRing({
  progress,
  phase,
  size = 22,
}: TomatoRingProps) {
  const p = Math.max(0, Math.min(1, progress));
  const filled = Math.round(p * DOTS);
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 2.2;
  const breakish = phase !== "work";

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden
      data-tomato-ring="true"
      className="shrink-0"
    >
      {/* Dot ring — filled dots track elapsed time */}
      {Array.from({ length: DOTS }, (_, i) => {
        const angle = (-Math.PI / 2) + (i / DOTS) * Math.PI * 2;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        const on = i < filled;
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={on ? 1.35 : 1.05}
            fill={
              on
                ? breakish
                  ? "rgba(159, 196, 170, 0.95)"
                  : "rgba(212, 179, 106, 0.95)"
                : "rgba(61, 56, 48, 0.95)"
            }
          />
        );
      })}
      {/* Tomato body */}
      <circle
        cx={cx}
        cy={cy + 0.6}
        r={size * 0.22}
        fill={breakish ? "#7a8f78" : "#b85c4a"}
      />
      {/* Stem / leaf */}
      <path
        d={`M ${cx - 1.2} ${cy - size * 0.08}
            Q ${cx} ${cy - size * 0.28} ${cx + 2.2} ${cy - size * 0.14}
            Q ${cx + 0.2} ${cy - size * 0.1} ${cx - 1.2} ${cy - size * 0.08}`}
        fill={breakish ? "#9fc4aa" : "#5a7a4a"}
      />
    </svg>
  );
}
