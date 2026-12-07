import type { CSSProperties, ReactNode } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CircleCheckBig,
  Layers,
  Minus,
  Target,
  TrendingDown,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";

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

import type { SectionId } from "./SectionNav";

type Tone = "neutral" | "risk" | "under" | "ok";

const TONES: Record<Tone, string> = {
  neutral: "bg-secondary text-primary",
  risk: "bg-status-risk-soft text-status-risk",
  under: "bg-status-under-soft text-status-under",
  ok: "bg-status-ok-soft text-status-ok",
};

/** Where a KPI leads: a status filter (toggled) and/or a dashboard section. */
export type KpiShortcut = { status?: string; section: SectionId };

type KpiCardProps = {
  label: string;
  value: number | null;
  icon: LucideIcon;
  /** Position in the row; staggers the badge motion. */
  order: number;
  tone?: Tone;
  formatter?: (value: number | null) => string;
  detail?: ReactNode;
  delta?: ReactNode;
  className?: string;
  shortcut?: { hint: string; pressed?: boolean; onClick: () => void };
};

function KpiCard({
  label,
  value,
  icon: Icon,
  order,
  tone = "neutral",
  formatter = (number) => formatNumber(Math.round(number ?? 0)),
  detail,
  delta,
  className,
  shortcut,
}: KpiCardProps) {
  const animatedValue = useCountUp(value, label);
  const Block = shortcut ? "span" : "div";
  const surface = cn(
    "flex min-w-0 flex-col rounded-md border border-border bg-card p-4 text-left shadow-xs",
    className,
  );
  const content = (
    <>
      <Block className="flex min-w-0 items-start justify-between gap-2">
        <span className="min-w-0 pt-0.5 text-xs leading-4 font-medium text-muted-foreground">
          {label}
        </span>
        <span
          aria-hidden="true"
          style={{ "--badge-delay": `${order * -0.55}s` } as CSSProperties}
          className={cn(
            "motion-badge inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-current/25",
            TONES[tone],
          )}
        >
          <Icon className="h-4 w-4" strokeWidth={2} />
        </span>
      </Block>
      <Block className="mt-1 block text-2xl font-semibold leading-8 tracking-tight tabular-nums text-foreground">
        <span aria-hidden="true">{formatter(animatedValue)}</span>
        <span className="sr-only">{formatter(value)}</span>
      </Block>
      {detail && (
        <Block className="mt-1 block text-xs leading-4 text-muted-foreground">{detail}</Block>
      )}
      {delta && <Block className="mt-auto block pt-2 text-xs leading-4">{delta}</Block>}
    </>
  );

  if (!shortcut) return <div className={surface}>{content}</div>;
  return (
    <button
      type="button"
      onClick={shortcut.onClick}
      aria-label={`${label}: ${formatter(value)}. ${shortcut.hint}`}
      {...(shortcut.pressed !== undefined && { "aria-pressed": shortcut.pressed })}
      className={cn(
        surface,
        "cursor-pointer transition-colors hover:border-primary/40 hover:bg-accent/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring aria-pressed:border-primary/60 aria-pressed:bg-accent aria-pressed:shadow-[inset_0_-2px_0_var(--primary)]",
      )}
    >
      {content}
    </button>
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

type Props = {
  report: PacingReport;
  activeStatus: string;
  hasPriority: boolean;
  onShortcut: (shortcut: KpiShortcut) => void;
};

export function KpiCards({ report, activeStatus, hasPriority, onShortcut }: Props) {
  const { summary, thresholds } = report;
  const count = (status: keyof typeof summary.by_status) => summary.by_status[status] ?? 0;
  const totals = summarizeActiveDelivery(report.campaigns);
  const daily = summarizeDailyDelivery(report.daily);

  const statusShortcut = (status: CampaignStatus) => {
    const pressed = activeStatus === status;
    return {
      hint: pressed ? "Clear status filter" : `Filter campaigns to ${status}`,
      pressed,
      onClick: () => onShortcut({ status: pressed ? "all" : status, section: "campaigns" }),
    };
  };

  return (
    // Container query: six across only when the page column (not the window) is wide enough.
    <section aria-label="Summary" className="@container">
      <div className="grid grid-cols-2 gap-3 @xl:grid-cols-3 @5xl:grid-cols-6">
        <KpiCard
          order={0}
          icon={Layers}
          label="Total campaigns"
          value={summary.campaigns}
          detail={`${totals.activeCampaigns} live · ${count("Not started")} upcoming · ${count("Ended")} ended`}
          shortcut={{
            hint: "Show all statuses",
            onClick: () => onShortcut({ status: "all", section: "campaigns" }),
          }}
        />
        <KpiCard
          order={1}
          icon={TriangleAlert}
          tone="under"
          label="Need attention"
          value={summary.need_attention}
          detail={`of ${totals.activeCampaigns} live campaigns`}
          {...(hasPriority && {
            shortcut: {
              hint: "Go to priority campaign",
              onClick: () => onShortcut({ section: "priority" }),
            },
          })}
        />
        <KpiCard
          order={2}
          icon={TrendingDown}
          tone="risk"
          label="At risk"
          value={count("At risk")}
          detail={`projected under ${wholePercent(thresholds.at_risk_projected_below)}`}
          shortcut={statusShortcut("At risk")}
        />
        <KpiCard
          order={3}
          icon={CircleCheckBig}
          tone="ok"
          label="On track"
          value={count("On track")}
          detail={`pacing ${wholePercent(thresholds.underpacing_below)}–${wholePercent(thresholds.overpacing_above)}`}
          shortcut={statusShortcut("On track")}
        />
        {daily && (
          <KpiCard
            order={4}
            icon={Activity}
            label={`Delivered on ${formatDate(daily.date, false)}`}
            value={daily.impressions}
            detail="impressions, all campaigns"
            delta={<DailyDelta totals={daily} />}
          />
        )}
        <KpiCard
          order={5}
          icon={Target}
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
