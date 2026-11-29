import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { buildChartSeries, formatDate, formatNumber, type Campaign, type DailyPoint } from "@/lib/pacing";

import { STATUS_STYLES } from "./status-styles";

const compactNumber = new Intl.NumberFormat("en-GB", { notation: "compact", maximumFractionDigits: 1 });

const SERIES_LABELS = {
  delivered: "Delivered (cumulative)",
  target: "Even-delivery target",
  projected: "Projected",
} as const;

type Props = { campaign: Campaign; daily: DailyPoint[]; asOf: string };

function LegendItem({ label, stroke, dash }: { label: string; stroke: string; dash?: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg width="24" height="8" aria-hidden="true">
        <line x1="1" y1="4" x2="23" y2="4" stroke={stroke} strokeWidth="2" strokeDasharray={dash} strokeLinecap="round" />
      </svg>
      {label}
    </span>
  );
}

export function DeliveryChart({ campaign, daily, asOf }: Props) {
  const series = buildChartSeries(campaign, daily);
  const projectedStroke = STATUS_STYLES[campaign.status].stroke;
  const showAsOf = asOf > campaign.start_date && asOf < campaign.end_date;

  return (
    <figure className="min-w-0">
      <div className="h-64 w-full sm:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={series} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={(date: string) => formatDate(date, false)}
              tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: "var(--border)" }}
              minTickGap={28}
            />
            <YAxis
              tickFormatter={(value: number) => compactNumber.format(value)}
              tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={48}
            />
            <Tooltip
              labelFormatter={(date) => formatDate(String(date))}
              formatter={(value, name) => [
                formatNumber(Number(value)),
                SERIES_LABELS[name as keyof typeof SERIES_LABELS] ?? String(name),
              ]}
              contentStyle={{
                borderRadius: 8,
                border: "1px solid var(--border)",
                fontSize: 12,
                background: "var(--card)",
              }}
            />
            {showAsOf && (
              <ReferenceLine
                x={asOf}
                stroke="var(--muted-foreground)"
                strokeOpacity={0.4}
                label={{ value: "As of", position: "insideTopLeft", fill: "var(--muted-foreground)", fontSize: 11 }}
              />
            )}
            <Line
              dataKey="target"
              name="target"
              stroke="var(--chart-2)"
              strokeWidth={1.5}
              strokeDasharray="6 4"
              dot={false}
              isAnimationActive={false}
            />
            <Line
              dataKey="projected"
              name="projected"
              stroke={projectedStroke}
              strokeWidth={2}
              strokeDasharray="1 5"
              strokeLinecap="round"
              dot={false}
              connectNulls={false}
              isAnimationActive={false}
            />
            <Line
              dataKey="delivered"
              name="delivered"
              stroke="var(--chart-1)"
              strokeWidth={2.25}
              dot={false}
              connectNulls={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
        <LegendItem label={SERIES_LABELS.delivered} stroke="var(--chart-1)" />
        <LegendItem label={SERIES_LABELS.target} stroke="var(--chart-2)" dash="6 4" />
        <LegendItem label={SERIES_LABELS.projected} stroke={projectedStroke} dash="1 4" />
      </figcaption>
      {daily.length === 0 && (
        <p className="mt-2 text-sm text-muted-foreground">No impressions delivered yet.</p>
      )}
    </figure>
  );
}
