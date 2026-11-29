import { formatNumber, formatPercent, type Campaign } from "@/lib/pacing";

import { StatusPill } from "./StatusPill";

type Props = { campaigns: Campaign[]; onSelect: (campaignId: string) => void };

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium tabular-nums text-foreground">{value}</dd>
    </div>
  );
}

/** Phone layout of the campaign table: one card per campaign. */
export function CampaignCardList({ campaigns, onSelect }: Props) {
  return (
    <ul className="space-y-3 md:hidden">
      {campaigns.map((campaign) => (
        <li key={campaign.campaign_id}>
          <button
            type="button"
            onClick={() => onSelect(campaign.campaign_id)}
            className="w-full rounded-lg border border-border bg-card p-4 text-left transition-colors hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">{campaign.campaign_name}</p>
                <p className="truncate text-sm text-muted-foreground">
                  {campaign.advertiser} · {campaign.format}
                </p>
              </div>
              <StatusPill status={campaign.status} className="shrink-0" />
            </div>
            <dl className="mt-3 grid grid-cols-3 gap-2">
              <Figure label="Pacing" value={formatPercent(campaign.pacing_pct)} />
              <Figure label="Projected" value={formatPercent(campaign.projected_pct)} />
              <Figure label="Days left" value={String(campaign.days_remaining)} />
            </dl>
            <p className="mt-2 text-xs tabular-nums text-muted-foreground">
              {formatNumber(campaign.delivered)} of {formatNumber(campaign.booked_impressions)} delivered
            </p>
          </button>
        </li>
      ))}
    </ul>
  );
}
