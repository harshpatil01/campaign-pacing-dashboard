import { cn } from "@/lib/utils";
import { formatNumber, formatPercent, type Campaign, type DailyPoint } from "@/lib/pacing";
import type { ReactNode } from "react";

import { PacingBar } from "./PacingBar";
import { Sparkline } from "./Sparkline";
import { StatusPill } from "./StatusPill";

type Props = {
  campaigns: Campaign[];
  daily: Record<string, DailyPoint[]>;
  onSelect: (campaignId: string) => void;
  /** The campaign open in the detail panel, if any. */
  selectedId?: string;
};

function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium tabular-nums text-foreground">{children}</dd>
    </div>
  );
}

/** Phone layout of the campaign table: one compact card per campaign. */
export function CampaignCardList({ campaigns, daily, onSelect, selectedId }: Props) {
  return (
    <ul className="grid gap-2 @2xl:grid-cols-2 @4xl:hidden">
      {campaigns.map((campaign) => (
        <li key={campaign.campaign_id} className="overflow-hidden rounded-md border border-border bg-card shadow-xs">
          <button
            type="button"
            onClick={() => onSelect(campaign.campaign_id)}
            aria-current={campaign.campaign_id === selectedId ? "true" : undefined}
            className={cn(
              "w-full border-l-2 px-3.5 py-3 text-left transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-hidden aria-[current=true]:bg-accent",
              campaign.status === "At risk" ? "border-l-status-risk/60" : "border-l-transparent",
            )}
          >
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">{campaign.campaign_name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {campaign.advertiser} · {campaign.format}
                </p>
              </div>
              <StatusPill status={campaign.status} className="shrink-0" />
            </div>
            <dl className="mt-2.5 grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] gap-3">
              <Figure label="Pacing">
                <PacingBar pacing={campaign.pacing_pct} status={campaign.status} className="justify-start" />
              </Figure>
              <Figure label="Projected">{formatPercent(campaign.projected_pct)}</Figure>
              <Figure label="Days left">{campaign.days_remaining}</Figure>
            </dl>
            <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <p className="truncate text-xs tabular-nums text-muted-foreground">
                {formatNumber(campaign.delivered)} of {formatNumber(campaign.booked_impressions)} delivered
              </p>
              <Sparkline
                daily={daily[campaign.campaign_id] ?? []}
                label={`Daily impressions for ${campaign.campaign_name}`}
              />
            </div>
          </button>
        </li>
      ))}
    </ul>
  );
}
