import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { useEntranceMotion } from "@/hooks/use-entrance-motion";

import {
  CartesianGrid,
  Customized,
  Line,
  LineChart,
  ReferenceLine,
  ReferenceDot,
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

import { cn } from "@/lib/utils";

import { STATUS_STYLES } from "./status-styles";

const compactNumber = new Intl.NumberFormat("en-GB", {
  notation: "compact",
  maximumFractionDigits: 1,
});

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
      <line
        x1="1"
        y1="4"
        x2="17"
        y2="4"
        stroke={stroke}
        strokeWidth="2"
        strokeDasharray={dash}
        strokeLinecap="round"
      />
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
  const actual =
    formattedGraphicalItems.find((entry) => entry.item.props.dataKey === "delivered")?.props
      .points ?? [];
  const target =
    formattedGraphicalItems.find((entry) => entry.item.props.dataKey === "target")?.props.points ??
    [];

  return (
    <g aria-hidden="true" pointerEvents="none" fillOpacity={0.12}>
      {actual.slice(1).map((end, index) => {
        const start = actual[index];
        const targetStart = target[index];
        const targetEnd = target[index + 1];
        if (
          !start ||
          !targetStart ||
          !targetEnd ||
          start.y === null ||
          end.y === null ||
          targetStart.y === null ||
          targetEnd.y === null
        )
          return null;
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
              <polygon
                fill={startFill}
                points={`${start.x},${start.y} ${x},${y} ${targetStart.x},${targetStart.y}`}
              />
              <polygon
                fill={endFill}
                points={`${x},${y} ${end.x},${end.y} ${targetEnd.x},${targetEnd.y}`}
              />
            </g>
          );
        }
        return (
          <polygon
            key={index}
            fill={startGap === 0 ? endFill : startFill}
            points={`${start.x},${start.y} ${end.x},${end.y} ${targetEnd.x},${targetEnd.y} ${targetStart.x},${targetStart.y}`}
          />
        );
      })}
    </g>
  );
}

const SERIES_KEYS = ["delivered", "target", "projected"] as const;

type DayDetailProps = {
  point: ChartPoint;
  /** Impressions delivered on that day alone, when the daily series has it. */
  dayImpressions: number | undefined;
  styles: Record<SeriesKey, SeriesStyle>;
  inline?: boolean;
};

/** The plotted values for one day; shared by the hover tooltip and the selected-day readout. */
function DayDetail({ point, dayImpressions, styles, inline = false }: DayDetailProps) {
  const gap = point.delivered === null ? null : point.delivered - point.target;
  const row = inline
    ? "inline-flex items-center gap-1.5"
    : "grid grid-cols-[18px_minmax(0,1fr)_auto] items-center gap-2";
  const value = "font-medium tabular-nums text-popover-foreground";

  return (
    <dl className={inline ? "flex flex-wrap gap-x-4 gap-y-1" : "space-y-1"}>
      {SERIES_KEYS.filter((key) => point[key] !== null).map((key) => (
        <div key={key} className={row}>
          <LineSwatch stroke={styles[key].stroke} dash={styles[key].dash} />
          <dt className="text-muted-foreground">{styles[key].label}</dt>
          <dd className={value}>{formatNumber(point[key] ?? 0)}</dd>
        </div>
      ))}
      {dayImpressions !== undefined && (
        <div className={row}>
          <span aria-hidden="true" className="h-2 w-[18px] rounded-xs bg-muted-foreground/30" />
          <dt className="text-muted-foreground">That day</dt>
          <dd className={value}>{formatNumber(dayImpressions)}</dd>
        </div>
      )}
      {gap !== null && (
        <div className={row}>
          <span aria-hidden="true" className="flex h-2 w-[18px] overflow-hidden rounded-xs">
            <span className="w-1/2 bg-status-risk/15" />
            <span className="w-1/2 bg-status-ok/15" />
          </span>
          <dt className="text-muted-foreground">Gap vs. even delivery</dt>
          <dd
            className={cn(
              "font-medium tabular-nums",
              gap < 0 ? "text-status-risk" : gap > 0 ? "text-status-ok" : "text-popover-foreground",
            )}
          >
            {gap > 0 ? "+" : gap < 0 ? "−" : ""}
            {formatNumber(Math.abs(gap))}
          </dd>
        </div>
      )}
    </dl>
  );
}

function ChartTooltip({
  active,
  payload,
  label,
  styles,
  dayImpressions,
}: TooltipProps<number, string> & {
  styles: Record<SeriesKey, SeriesStyle>;
  dayImpressions: Map<string, number>;
}) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload as ChartPoint | undefined;
  if (!point) return null;

  return (
    <div className="min-w-48 rounded-md border border-border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="mb-1.5 font-medium text-popover-foreground">{formatDate(String(label))}</p>
      <DayDetail point={point} dayImpressions={dayImpressions.get(point.date)} styles={styles} />
    </div>
  );
}

type Props = { campaign: Campaign; daily: DailyPoint[]; asOf: string; compact?: boolean };

export function DeliveryChart({ campaign, daily, asOf, compact = false }: Props) {
  const series = useMemo(() => buildChartSeries(campaign, daily), [campaign, daily]);
  const entrance = useEntranceMotion(800);
  const animate = compact ? false : entrance;
  const history = useMemo(
    () => series.filter(point => point.date <= asOf && point.delivered !== null).slice(-7),
    [series, asOf],
  );
  const [index, setIndex] = useState(history.length - 1);
  const [playing, setPlaying] = useState(false);
  const [reduced, setReduced] = useState(true);
  const replayable = compact && history.length > 1;
  useEffect(() => {
    if (!replayable || !window.matchMedia) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReduced(media.matches);
      setPlaying(false);
      setIndex(history.length - 1);
    };
    sync();
    if (!media.matches) {
      setIndex(0);
      setPlaying(true);
    }
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, [replayable, history.length]);

  useEffect(() => {
    if (!playing || reduced || !replayable) return;
    if (index >= history.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => setIndex(index + 1), 2000);
    return () => window.clearTimeout(timer);
  }, [index, playing, reduced, replayable, history.length]);
  const styles = seriesStyles(campaign);
  const showAsOf = asOf > campaign.start_date && asOf < campaign.end_date;
  const axisTick = { fill: "var(--muted-foreground)", fontSize: 12 };

  // Presentation state only: an emphasised line and a selected day (kept per campaign).
  const [emphasis, setEmphasis] = useState<SeriesKey | null>(null);
  const [selection, setSelection] = useState<{ campaignId: string; date: string } | null>(null);
  const dayImpressions = useMemo(
    () => new Map(daily.map((point) => [point.date, point.impressions])),
    [daily],
  );
  const selectedDate = selection?.campaignId === campaign.campaign_id ? selection.date : null;
  const selectedIndex = series.findIndex((point) => point.date === selectedDate);
  const selected = series[selectedIndex];
  const cursor = replayable && !selected ? history[index] : undefined;
  const selectDate = (date: string | null) => {
    setPlaying(false);
    setSelection(date === null ? null : { campaignId: campaign.campaign_id, date });
  };
  const selectAt = (index: number) => {
    const point = series[Math.max(0, Math.min(series.length - 1, index))];
    if (point) selectDate(point.date);
  };
  // Keyboard selection starts at the report date, or the last day with delivery.
  const asOfIndex = series.findIndex((point) => point.date === asOf);
  const startIndex =
    asOfIndex >= 0
      ? asOfIndex
      : series.reduce((last, point, index) => (point.delivered !== null ? index : last), 0);
  const lineOpacity = (key: SeriesKey) => (emphasis !== null && emphasis !== key ? 0.25 : 1);

  return (
    <figure className="min-w-0 rounded-md border border-border bg-card p-4">
      <div className="mb-3 grid grid-cols-1 gap-2 sm:flex sm:items-center sm:justify-between">
        <figcaption className="text-md font-medium text-foreground">
          Cumulative impressions
        </figcaption>
        <ul className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          {SERIES_KEYS.map((key) => (
            <li key={key}>
              <button
                type="button"
                aria-pressed={emphasis === key}
                onClick={() => setEmphasis(emphasis === key ? null : key)}
                className="inline-flex h-6 items-center gap-1.5 rounded px-1.5 transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-accent aria-pressed:font-medium aria-pressed:text-foreground"
              >
                <LineSwatch stroke={styles[key].stroke} dash={styles[key].dash} />
                {styles[key].label}
              </button>
            </li>
          ))}
          <li className="inline-flex items-center gap-1.5 px-1.5">
            <span
              aria-hidden="true"
              className="flex h-2 w-[18px] shrink-0 overflow-hidden rounded-xs"
            >
              <span className="w-1/2 bg-status-risk/15" />
              <span className="w-1/2 bg-status-ok/15" />
            </span>
            Gap vs. even delivery
          </li>
        </ul>
      </div>
      <div
        role="group"
        tabIndex={0}
        aria-label={`Cumulative impressions chart. Left and right arrow keys select a day; Escape clears the selection.${
          selected ? ` Selected ${formatDate(selected.date)}.` : ""
        }`}
        data-chart-selection={selected ? "true" : undefined}
        onKeyDown={(event) => {
          if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
            event.preventDefault();
            if (event.key === "Home") selectAt(0);
            else if (event.key === "End") selectAt(series.length - 1);
            else if (selectedIndex < 0) selectAt(startIndex);
            else selectAt(selectedIndex + (event.key === "ArrowRight" ? 1 : -1));
          }
          if (event.key === "Escape" && selected) {
            event.stopPropagation();
            selectDate(null);
          }
        }}
        className={cn(
          "w-full rounded-sm select-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring [&_.recharts-surface]:cursor-pointer",
          compact ? "h-48" : "h-60 sm:h-72",
        )}
      >
        {animate !== null && (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={series}
              margin={{ top: 6, right: 8, bottom: 0, left: 0 }}
              onClick={(state) => {
                const date = state?.activeLabel;
                if (typeof date === "string") selectDate(date === selectedDate ? null : date);
              }}
            >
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
                content={<ChartTooltip styles={styles} dayImpressions={dayImpressions} />}
                isAnimationActive={false}
                cursor={{ stroke: "var(--muted-foreground)", strokeOpacity: 0.3 }}
              />
              {showAsOf && (
                <ReferenceLine
                  x={asOf}
                  stroke="var(--muted-foreground)"
                  strokeOpacity={0.35}
                  label={{
                    value: "As of",
                    position: "insideTopLeft",
                    fill: "var(--muted-foreground)",
                    fontSize: 12,
                  }}
                />
              )}
              {selected && (
                <ReferenceLine x={selected.date} stroke="var(--primary)" strokeWidth={1.5} />
              )}
              <Line
                dataKey="target"
                strokeOpacity={lineOpacity("target")}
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
                strokeOpacity={lineOpacity("projected")}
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
                strokeOpacity={lineOpacity("delivered")}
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
              {cursor && cursor.delivered !== null && (
                <ReferenceDot x={cursor.date} y={cursor.delivered} r={5}
                  fill="var(--primary)" stroke="var(--card)" strokeWidth={2} />
              )}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
      {cursor && cursor.delivered !== null && (
        <div className="mt-3 space-y-2 border-t pt-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong>Delivery replay · {formatDate(cursor.date, false)}</strong>
            {!reduced && (
              <button type="button" className="rounded border px-3 py-1.5 font-medium hover:bg-muted"
                onClick={() => {
                  if (index === history.length - 1) setIndex(0);
                  setPlaying(!playing);
                }}>
                {playing ? "Pause" : index === history.length - 1 ? "Replay" : "Resume"}
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground">
            <span>Delivered <b className="text-foreground">{formatNumber(cursor.delivered)}</b></span>
            <span>Plan {formatNumber(cursor.target)}</span>
            <span className="font-medium text-foreground">
              {cursor.delivered === cursor.target ? "On plan" :
                formatNumber(Math.abs(cursor.delivered - cursor.target)) +
                (cursor.delivered < cursor.target ? " behind plan" : " ahead of plan")}
            </span>
          </div>
          <input type="range" min={0} max={history.length - 1} value={index}
            aria-label="Delivery replay day" aria-valuetext={formatDate(cursor.date)}
            className="w-full cursor-pointer accent-primary"
            onChange={event => {
              setPlaying(false);
              setIndex(event.currentTarget.valueAsNumber);
            }} />
        </div>
      )}
      <div aria-live="polite">
        {selected && (
          <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 rounded-md border border-border bg-muted/50 px-3 py-2 text-xs">
            <div className="min-w-0 space-y-1">
              <p className="font-medium text-foreground">{formatDate(selected.date)}</p>
              <DayDetail
                point={selected}
                dayImpressions={dayImpressions.get(selected.date)}
                styles={styles}
                inline
              />
            </div>
            <button
              type="button"
              aria-label="Clear selected day"
              onClick={() => selectDate(null)}
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      {daily.length === 0 && (
        <p className="mt-2 text-xs text-muted-foreground">No impressions delivered yet.</p>
      )}
    </figure>
  );
}
