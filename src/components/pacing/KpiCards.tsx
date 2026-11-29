import { cn } from "@/lib/utils";
import { formatNumber, type PacingReport } from "@/lib/pacing";

type KpiCardProps = { label: string; value: number; hint: string; accentClass?: string };

function KpiCard({ label, value, hint, accentClass }: KpiCardProps) {
  return (
    <div className="rounded-lg border border-border bg-card p-4 sm:p-5">
      <div className="flex items-center gap-2">
        {accentClass && <span className={cn("h-2 w-2 rounded-full", accentClass)} aria-hidden="true" />}
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
      </div>
      <p className="mt-2 text-3xl font-semibold tabular-nums text-foreground">{formatNumber(value)}</p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

export function KpiCards({ summary }: { summary: PacingReport["summary"] }) {
  const atRisk = summary.by_status["At risk"] ?? 0;
  const onTrack = summary.by_status["On track"] ?? 0;

  return (
    <section aria-label="Summary" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      <KpiCard label="Total campaigns" value={summary.campaigns} hint="In this report" />
      <KpiCard
        label="Need attention"
        value={summary.need_attention}
        hint="At risk, under- or overpacing"
        accentClass="bg-primary"
      />
      <KpiCard label="At risk" value={atRisk} hint="Projected to miss booking" accentClass="bg-status-risk" />
      <KpiCard label="On track" value={onTrack} hint="Delivering as planned" accentClass="bg-status-ok" />
    </section>
  );
}
