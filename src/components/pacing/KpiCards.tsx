import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

import { cn } from "@/lib/utils";
import { useCountUp } from "@/hooks/use-entrance-motion";
import {
  formatDate,
  formatNumber,
  formatPercent,
  summarizeActiveDelivery,
  summarizeDailyDelivery,
  type CampaignStatus,
  type DailyDeliveryTotals,
  type PacingReport,
} from "@/lib/pacing";

import { STATUS_STYLES } from "./status-styles";

type KpiCardProps = {
  label: string;
  value: number | null;
  formatter?: (value: number | null) => string;
  detail?: ReactNode;
  delta?: ReactNode;
  status?: CampaignStatus;
  className?: string;
};

function KpiCard({ label, value, formatter = (number) => formatNumber(Math.round(number ?? 0)), detail, delta, status, className }: KpiCardProps) {
  const animatedValue = useCountUp(value, label);
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col rounded-md border border-border bg-card p-4 shadow-xs",
        className,
      )}
    >
      <p className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {status && (
          <span
            aria-hidden="true"
            className={cn("h-2 w-2 shrink-0 rounded-full", STATUS_STYLES[status].dot)}
          />
        )}
        <span className="truncate">{label}</span>
      </p>
      <p className="mt-2 text-2xl font-semibold leading-8 tracking-tight tabular-nums text-foreground">
        <span aria-hidden="true">{formatter(animatedValue)}</span>
        <span className="sr-only">{formatter(value)}</span>
      </p>
      {detail && <div className="mt-1 text-xs leading-4 text-muted-foreground">{detail}</div>}
      {delta && <div className="mt-auto pt-2 text-xs leading-4">{delta}</div>}
    </div>
  );
}

function wholePercent(ratio: number): string {
  return formatPercent(ratio).replace(".0%", "%");
}

/** Day-over-day change, only when the daily series has the previous calendar day. */
function DailyDelta({ totals }: { totals: DailyDeliveryTotals }) {
  const { previous } = totals;
  if (!previous) return null;
  const Icon = previous.change > 0 ? ArrowUpRight : previous.change < 0 ? ArrowDownRight : Minus;
  const sign = previous.change > 0 ? "+" : previous.change < 0 ? "−" : "";
  const amount = `${sign}${formatNumber(Math.abs(previous.change))} impressions`;
  const versus = `vs ${formatDate(previous.date, false)}`;
  return (
    <span
      title={`${amount} ${versus}`}
      className="inline-flex min-w-0 items-center gap-1 tabular-nums text-muted-foreground"
    >
      <Icon className="h-3.5 w-3.5 shrink-0 text-foreground" aria-hidden="true" />
      <span className="font-medium text-foreground">
        {previous.changePct === null
          ? amount
          : `${sign}${formatPercent(Math.abs(previous.changePct))}`}
      </span>
      <span className="truncate">{versus}</span>
      <span className="sr-only">({amount})</span>
    </span>
  );
}

export function KpiCards({ report }: { report: PacingReport }) {
  const { summary, thresholds } = report;
  const count = (status: keyof typeof summary.by_status) => summary.by_status[status] ?? 0;
  const totals = summarizeActiveDelivery(report.campaigns);
  const daily = summarizeDailyDelivery(report.daily);

  return (
    // Container query: six across only when the page column (not the window) is wide enough.
    <section aria-label="Summary" className="@container">
      <div className="grid grid-cols-2 gap-3 @xl:grid-cols-3 @5xl:grid-cols-6">
        <KpiCard
          label="Total campaigns"
          value={summary.campaigns}
          detail={`${totals.activeCampaigns} live · ${count("Not started")} upcoming · ${count("Ended")} ended`}
        />
        <KpiCard
          label="Need attention"
          value={summary.need_attention}
          detail={`of ${totals.activeCampaigns} live campaigns`}
          status="Underpacing"
        />
        <KpiCard
          label="At risk"
          value={count("At risk")}
          detail={`projected under ${wholePercent(thresholds.at_risk_projected_below)}`}
          status="At risk"
        />
        <KpiCard
          label="On track"
          value={count("On track")}
          detail={`pacing ${wholePercent(thresholds.underpacing_below)}–${wholePercent(thresholds.overpacing_above)}`}
          status="On track"
        />
        {daily && (
          <KpiCard
            label={`Delivered on ${formatDate(daily.date, false)}`}
            value={daily.impressions}
            detail="impressions, all campaigns"
            delta={<DailyDelta totals={daily} />}
          />
        )}
        <KpiCard
          label="Booked vs projected"
          value={totals.projectedPct}
          formatter={formatPercent}
          {...(daily ? {} : { className: "col-span-2 @xl:col-span-1" })}
          detail={
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 tabular-nums">
              <dt>Projected</dt>
              <dd className="truncate text-right font-medium text-foreground">
                {formatNumber(totals.projected)}
              </dd>
              <dt>Booked</dt>
              <dd className="truncate text-right">{formatNumber(totals.booked)}</dd>
            </dl>
          }
        />
      </div>
    </section>
  );
}
