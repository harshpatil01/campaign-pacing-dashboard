import type { DailyPoint } from "@/lib/pacing";
import { useEntranceMotion } from "@/hooks/use-entrance-motion";

const WIDTH = 64;
const HEIGHT = 16;

/** Tiny line of daily impressions, scaled to the campaign's own peak day. */
export function Sparkline({ daily, label }: { daily: DailyPoint[]; label: string }) {
  const animate = useEntranceMotion(600, `sparkline:${label}`);
  if (daily.length < 2) {
    return <span className="text-muted-foreground">–</span>;
  }
  const peak = Math.max(...daily.map((point) => point.impressions), 1);
  const step = WIDTH / (daily.length - 1);
  const points = daily.map((point, index) => {
    const x = index * step;
    const y = HEIGHT - 2 - (point.impressions / peak) * (HEIGHT - 4);
    return [x, y] as const;
  });
  const last = points.at(-1);

  return (
    <svg
      width={WIDTH}
      height={HEIGHT}
      viewBox={`-2 0 ${WIDTH + 4} ${HEIGHT}`}
      role="img"
      aria-label={label}
      className="inline-block text-chart-1"
    >
      <polyline
        className={animate ? "sparkline-draw" : undefined}
        pathLength={1}
        points={points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinejoin="round"
        strokeLinecap="round"
        opacity="0.8"
      />
      {last && <circle cx={last[0]} cy={last[1]} r="1.5" fill="currentColor" />}
    </svg>
  );
}
