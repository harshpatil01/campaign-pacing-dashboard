import { useRef } from "react";

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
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

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-border py-2 last:border-b-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium tabular-nums text-foreground">{value}</dd>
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
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-4xl">
        {shown && (
          <div className="space-y-6">
            <SheetHeader className="space-y-2 pr-8 text-left">
              <StatusPill status={shown.status} className="w-fit" />
              <SheetTitle className="break-words text-xl text-primary">{shown.campaign_name}</SheetTitle>
              <SheetDescription>
                {shown.advertiser} · {shown.format} · {formatDate(shown.start_date)} to{" "}
                {formatDate(shown.end_date)}
              </SheetDescription>
            </SheetHeader>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_240px]">
              <DeliveryChart campaign={shown} daily={daily[shown.campaign_id] ?? []} asOf={asOf} />
              <dl className="rounded-lg border border-border bg-muted/40 px-4 py-1">
                <Stat label="Booked" value={formatNumber(shown.booked_impressions)} />
                <Stat label="Delivered" value={formatNumber(shown.delivered)} />
                <Stat label="Expected to date" value={formatNumber(shown.expected_to_date)} />
                <Stat label="Pacing %" value={formatPercent(shown.pacing_pct)} />
                <Stat label={`${runRateDays}-day run rate`} value={`${formatNumber(shown.run_rate)} / day`} />
                <Stat label="Projected total" value={formatNumber(shown.projected_total)} />
                <Stat label="Projected %" value={formatPercent(shown.projected_pct)} />
                <Stat
                  label="Projected vs booked"
                  value={formatGap(shown.projected_total, shown.booked_impressions)}
                />
                <Stat label="Days elapsed" value={String(shown.days_elapsed)} />
                <Stat label="Days left" value={String(shown.days_remaining)} />
              </dl>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
