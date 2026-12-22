function point(r: number, deg: number): string {
  const rad = (deg * Math.PI) / 180;
  return `${(12 + r * Math.cos(rad)).toFixed(2)},${(12 + r * Math.sin(rad)).toFixed(2)}`;
}

const SHADES = [1, 0.75, 0.5, 0.85, 0.6, 0.35];

/** Drawn in the surrounding text color; `gap` is the color behind it, for the lines between the wedges. */
export function LogoMark({ className, gap = "var(--page)" }: { className?: string; gap?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      {SHADES.map((opacity, i) => {
        const start = -120 + 60 * i;
        return (
          <polygon
            key={i}
            points={`12,12 ${point(11, start)} ${point(11, start + 60)}`}
            fill="currentColor"
            fillOpacity={opacity}
            stroke={gap}
            strokeWidth="1"
          />
        );
      })}
    </svg>
  );
}
