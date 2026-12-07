import { useMemo } from "react";
import { useEntranceMotion } from "@/hooks/use-entrance-motion";

import {
  CartesianGrid,
  Customized,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipProps,
} from "recharts";

import {
  buildChartSeries,
  formatDate,
  formatNumber,
  type Campaign,
  type ChartPoint,
  type DailyPoint,
} from "@/lib/pacing";

import { STATUS_STYLES } from "./status-styles";

const compactNumber = new Intl.NumberFormat("en-GB", { notation: "compact", maximumFractionDigits: 1 });

type SeriesKey = "delivered" | "target" | "projected";
type SeriesStyle = { label: string; stroke: string; dash?: string };

function seriesStyles(campaign: Campaign): Record<SeriesKey, SeriesStyle> {
  return {
    delivered: { label: "Delivered", stroke: "var(--chart-1)" },
    target: { label: "Even-delivery target", stroke: "var(--chart-2)", dash: "6 4" },
    projected: { label: "Projected", stroke: STATUS_STYLES[campaign.status].stroke, dash: "1 4" },
  };
}

function LineSwatch({ stroke, dash }: { stroke: string; dash?: string | undefined }) {
  return (
    <svg width="18" height="8" aria-hidden="true" className="shrink-0">
      <line x1="1" y1="4" x2="17" y2="4" stroke={stroke} strokeWidth="2" strokeDasharray={dash} strokeLinecap="round" />
    </svg>
  );
}

type PlotPoint = { x: number; y: number | null };
type GapProps = {
  formattedGraphicalItems?: {
    item: { props: { dataKey?: string } };
    props: { points?: PlotPoint[] };
  }[];
};

/** Fill only observed delivery, splitting each strip exactly where the lines cross. */
function DeliveryGap({ formattedGraphicalItems = [] }: GapProps) {
  const actual = formattedGraphicalItems.find((entry) => entry.item.props.dataKey === "delivered")?.props.points ?? [];
  const target = formattedGraphicalItems.find((entry) => entry.item.props.dataKey === "target")?.props.points ?? [];

  return (
    <g aria-hidden="true" pointerEvents="none" fillOpacity={0.12}>
      {actual.slice(1).map((end, index) => {
        const start = actual[index];
        const targetStart = target[index];
        const targetEnd = target[index + 1];
        if (!start || !targetStart || !targetEnd || start.y === null || end.y === null || targetStart.y === null || targetEnd.y === null) return null;
        const startGap = start.y - targetStart.y;
        const endGap = end.y - targetEnd.y;
        const startFill = startGap > 0 ? "var(--status-risk)" : "var(--status-ok)";
        const endFill = endGap > 0 ? "var(--status-risk)" : "var(--status-ok)";

        if (startGap * endGap < 0) {
          const fraction = startGap / (startGap - endGap);
          const x = start.x + fraction * (end.x - start.x);
          const y = start.y + fraction * (end.y - start.y);
          return (
            <g key={index}>
              <polygon fill={startFill} points={`${start.x},${start.y} ${x},${y} ${targetStart.x},${targetStart.y}`} />
              <polygon fill={endFill} points={`${x},${y} ${end.x},${end.y} ${targetEnd.x},${targetEnd.y}`} />
            </g>
          );
        }
        return (
          <polygon key={index} fill={startGap === 0 ? endFill : startFill} points={`${start.x},${start.y} ${end.x},${end.y} ${targetEnd.x},${targetEnd.y} ${targetStart.x},${targetStart.y}`} />
        );
      })}
    </g>
  );
}

function ChartTooltip({
  active,
  payload,
  label,
  styles,
}: TooltipProps<number, string> & { styles: Record<SeriesKey, SeriesStyle> }) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload as ChartPoint | undefined;
  if (!point) return null;
  const rows = (["delivered", "target", "projected"] as const).filter((key) => point[key] !== null);

  return (
    <div className="min-w-44 rounded-md border border-border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="mb-1.5 font-medium text-popover-foreground">{formatDate(String(label))}</p>
      <ul className="space-y-1">
        {rows.map((key) => (
          <li key={key} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
            <LineSwatch stroke={styles[key].stroke} dash={styles[key].dash} />
            <span className="text-muted-foreground">{styles[key].label}</span>
            <span className="font-medium tabular-nums text-popover-foreground">
              {formatNumber(point[key] ?? 0)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

type Props = { campaign: Campaign; daily: DailyPoint[]; asOf: string; compact?: boolean };

export function DeliveryChart({ campaign, daily, asOf, compact = false }: Props) {
  const series = useMemo(() => buildChartSeries(campaign, daily), [campaign, daily]);
  const animate = useEntranceMotion(800);
  const styles = seriesStyles(campaign);
  const showAsOf = asOf > campaign.start_date && asOf < campaign.end_date;
  const axisTick = { fill: "var(--muted-foreground)", fontSize: 12 };

  return (
    <figure className="min-w-0 rounded-md border border-border bg-card p-4 shadow-xs">
      <div className="mb-3 grid grid-cols-1 gap-2 sm:flex sm:items-center sm:justify-between">
        <figcaption className="text-md font-medium text-foreground">
          Cumulative impressions
        </figcaption>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {(Object.keys(styles) as SeriesKey[]).map((key) => (
            <li key={key} className="inline-flex items-center gap-1.5">
              <LineSwatch stroke={styles[key].stroke} dash={styles[key].dash} />
              {styles[key].label}
            </li>
          ))}
          <li className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="flex h-2 w-[18px] shrink-0 overflow-hidden rounded-xs">
              <span className="w-1/2 bg-status-risk/15" />
              <span className="w-1/2 bg-status-ok/15" />
            </span>
            Gap vs. even delivery
          </li>
        </ul>
      </div>
      <div className={compact ? "h-48 w-full" : "h-60 w-full sm:h-72"}>
        {animate !== null && <ResponsiveContainer width="100%" height="100%">
          <LineChart data={series} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeOpacity={0.7} vertical={false} />
            <Customized component={<DeliveryGap />} />
            <XAxis
              dataKey="date"
              tickFormatter={(date: string) => formatDate(date, false)}
              tick={axisTick}
              tickLine={false}
              axisLine={{ stroke: "var(--border)" }}
              minTickGap={28}
            />
            <YAxis
              tickFormatter={(value: number) => compactNumber.format(value)}
              tick={axisTick}
              tickLine={false}
              axisLine={false}
              width={44}
            />
            <Tooltip
              content={<ChartTooltip styles={styles} />}
              cursor={{ stroke: "var(--muted-foreground)", strokeOpacity: 0.3 }}
            />
            {showAsOf && (
              <ReferenceLine
                x={asOf}
                stroke="var(--muted-foreground)"
                strokeOpacity={0.35}
                label={{ value: "As of", position: "insideTopLeft", fill: "var(--muted-foreground)", fontSize: 12 }}
              />
            )}
            <Line
              dataKey="target"
              stroke={styles.target.stroke}
              strokeWidth={1.5}
              strokeDasharray={styles.target.dash}
              dot={false}
              activeDot={false}
              isAnimationActive={animate}
              animationDuration={700}
              animationEasing="ease-out"
              animationBegin={0}
            />
            <Line
              dataKey="projected"
              stroke={styles.projected.stroke}
              strokeWidth={2}
              strokeDasharray={styles.projected.dash}
              strokeLinecap="round"
              dot={false}
              activeDot={{ r: 3 }}
              connectNulls={false}
              isAnimationActive={animate}
              animationDuration={700}
              animationEasing="ease-out"
              animationBegin={0}
            />
            <Line
              dataKey="delivered"
              stroke={styles.delivered.stroke}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 3.5 }}
              connectNulls={false}
              isAnimationActive={animate}
              animationDuration={700}
              animationEasing="ease-out"
              animationBegin={0}
            />
          </LineChart>
        </ResponsiveContainer>}
      </div>
      {daily.length === 0 && (
        <p className="mt-2 text-xs text-muted-foreground">No impressions delivered yet.</p>
      )}
    </figure>
  );
}
