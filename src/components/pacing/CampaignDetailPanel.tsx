import { useRef } from "react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import {
  formatDate,
  formatNumber,
  formatPercent,
  type Campaign,
  type DailyPoint,
} from "@/lib/pacing";

import { DeliveryChart } from "./DeliveryChart";
import { StatusPill } from "./StatusPill";

type Props = {
  campaign: Campaign | undefined;
  daily: Record<string, DailyPoint[]>;
  asOf: string;
  runRateDays: number;
  onClose: () => void;
};

function Metric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: string | undefined;
}) {
  return (
    <div className="min-w-0 bg-card px-3 py-3">
      <dt className="truncate text-xs font-medium text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "mt-1 truncate text-base font-semibold leading-6 tabular-nums text-foreground",
          tone,
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function formatGap(projectedTotal: number, booked: number): string {
  const gap = projectedTotal - booked;
  if (gap === 0) return "0";
  return `${gap > 0 ? "+" : "−"}${formatNumber(Math.abs(gap))}`;
}

export function CampaignDetailPanel({ campaign, daily, asOf, runRateDays, onClose }: Props) {
  // Keep showing the last campaign while the panel slides closed.
  const lastCampaign = useRef(campaign);
  if (campaign) lastCampaign.current = campaign;
  const shown = lastCampaign.current;

  return (
    <Sheet open={campaign !== undefined} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full overflow-y-auto p-0 sm:max-w-3xl"
        onEscapeKeyDown={(event) => {
          // Escape first clears a selected chart day; the next press closes the panel.
          const target = event.target instanceof Element ? event.target : null;
          if (target?.closest("[data-chart-selection='true']")) event.preventDefault();
        }}
      >
        {shown && (
          <div>
            <SheetHeader className="space-y-1.5 border-b border-border bg-card px-4 py-4 pr-12 text-left sm:px-6">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <StatusPill status={shown.status} />
                <span className="text-xs text-muted-foreground">{shown.campaign_id}</span>
              </div>
              <SheetTitle className="break-words text-xl font-semibold leading-7 tracking-tight text-foreground">
                {shown.campaign_name}
              </SheetTitle>
              <SheetDescription className="text-xs">
                {shown.advertiser} · {shown.format} · Flight {formatDate(shown.start_date)} –{" "}
                {formatDate(shown.end_date)}
              </SheetDescription>
            </SheetHeader>

            <div className="space-y-4 px-4 py-4 sm:px-6">
              <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border shadow-xs sm:grid-cols-5">
                <Metric label="Booked" value={formatNumber(shown.booked_impressions)} />
                <Metric label="Delivered" value={formatNumber(shown.delivered)} />
                <Metric label="Expected to date" value={formatNumber(shown.expected_to_date)} />
                <Metric label="Pacing %" value={formatPercent(shown.pacing_pct)} />
                <Metric
                  label={`${runRateDays}-day run rate`}
                  value={`${formatNumber(shown.run_rate)}/day`}
                />
                <Metric label="Projected total" value={formatNumber(shown.projected_total)} />
                <Metric label="Projected %" value={formatPercent(shown.projected_pct)} />
                <Metric
                  label="Gap to booked"
                  value={formatGap(shown.projected_total, shown.booked_impressions)}
                  tone={
                    shown.projected_total < shown.booked_impressions
                      ? "text-status-risk"
                      : undefined
                  }
                />
                <Metric label="Days elapsed" value={String(shown.days_elapsed)} />
                <Metric label="Days left" value={String(shown.days_remaining)} />
              </dl>

              <DeliveryChart campaign={shown} daily={daily[shown.campaign_id] ?? []} asOf={asOf} />
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
