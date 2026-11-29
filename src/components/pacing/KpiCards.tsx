import { cn } from "@/lib/utils";
import {
  formatNumber,
  formatPercent,
  summarizeActiveDelivery,
  type PacingReport,
} from "@/lib/pacing";

type KpiCardProps = {
  label: string;
  value: string;
  detail: string;
  accentClass?: string;
  className?: string;
};

function KpiCard({ label, value, detail, accentClass, className }: KpiCardProps) {
  return (
    <div
      className={cn(
        "min-w-0 rounded-md border border-l-[3px] border-border bg-card px-3.5 py-3",
        accentClass ?? "border-l-border",
        className,
      )}
    >
      <p className="truncate text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-2xl font-semibold leading-8 tabular-nums text-foreground">{value}</p>
      <p className="mt-0.5 text-xs leading-4 text-muted-foreground">{detail}</p>
    </div>
  );
}

function wholePercent(ratio: number): string {
  return formatPercent(ratio).replace(".0%", "%");
}

export function KpiCards({ report }: { report: PacingReport }) {
  const { summary, thresholds } = report;
  const count = (status: keyof typeof summary.by_status) => summary.by_status[status] ?? 0;
  const totals = summarizeActiveDelivery(report.campaigns);

  return (
    <section aria-label="Summary" className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
      <KpiCard
        label="Total campaigns"
        value={formatNumber(summary.campaigns)}
        detail={`${totals.activeCampaigns} live · ${count("Not started")} upcoming · ${count("Ended")} ended`}
        accentClass="border-l-primary"
      />
      <KpiCard
        label="Need attention"
        value={formatNumber(summary.need_attention)}
        detail={`of ${totals.activeCampaigns} live campaigns`}
        accentClass="border-l-status-under"
      />
      <KpiCard
        label="At risk"
        value={formatNumber(count("At risk"))}
        detail={`projected under ${wholePercent(thresholds.at_risk_projected_below)}`}
        accentClass="border-l-status-risk"
      />
      <KpiCard
        label="On track"
        value={formatNumber(count("On track"))}
        detail={`pacing ${wholePercent(thresholds.underpacing_below)}–${wholePercent(thresholds.overpacing_above)}`}
        accentClass="border-l-status-ok"
      />
      <div className="col-span-2 min-w-0 rounded-md border border-l-[3px] border-border border-l-chart-2 bg-card px-3.5 py-3 sm:col-span-2 lg:col-span-1">
        <p className="truncate text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          Booked vs projected
        </p>
        <p className="mt-1 text-2xl font-semibold leading-8 tabular-nums text-foreground">
          {formatPercent(totals.projectedPct)}
        </p>
        <dl className="mt-0.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 text-xs tabular-nums">
          <dt className="text-muted-foreground">Projected</dt>
          <dd className="truncate text-right font-medium text-foreground">{formatNumber(totals.projected)}</dd>
          <dt className="text-muted-foreground">Booked</dt>
          <dd className="truncate text-right text-muted-foreground">{formatNumber(totals.booked)}</dd>
        </dl>
      </div>
    </section>
  );
}
