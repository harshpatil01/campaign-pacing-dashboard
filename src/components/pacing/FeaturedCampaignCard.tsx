import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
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
import { STATUS_STYLES } from "./status-styles";

type Props = {
  campaign: Campaign;
  daily: DailyPoint[];
  asOf: string;
  onSelect: (campaignId: string) => void;
};

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 bg-card px-3 py-2">
      <dt className="truncate text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 truncate text-base font-semibold tabular-nums text-foreground">
        {value}
      </dd>
    </div>
  );
}

/** The first campaign in the report's urgency order, after the active filters. */
export function FeaturedCampaignCard({ campaign, daily, asOf, onSelect }: Props) {
  return (
    <section
      aria-labelledby="featured-campaign-heading"
      className={cn(
        "@container overflow-hidden rounded-md border border-l-2 border-border bg-card",
        STATUS_STYLES[campaign.status].accent,
      )}
    >
      <div className="grid @4xl:grid-cols-[minmax(18rem,0.8fr)_minmax(0,1.4fr)]">
        <div className="flex min-w-0 flex-col border-b border-border p-4 @4xl:border-r @4xl:border-b-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="featured-campaign-heading"
              className="text-xs font-medium tracking-wide text-muted-foreground uppercase"
            >
              Priority campaign
            </h2>
            <StatusPill status={campaign.status} />
          </div>

          <h3 className="mt-3 break-words text-xl font-semibold leading-7 tracking-tight text-foreground">
            {campaign.advertiser}
          </h3>
          <p className="mt-1 break-words text-xs text-muted-foreground">
            {campaign.format} · {campaign.campaign_name}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Flight {formatDate(campaign.start_date)} – {formatDate(campaign.end_date)}
          </p>

          {campaign.days_remaining > 0 && campaign.delivered < campaign.booked_impressions && (
            <p className="mt-4 border-l-2 border-primary pl-3 text-sm">
              <strong className="text-lg tabular-nums">
                {formatNumber(Math.ceil((campaign.booked_impressions - campaign.delivered) / campaign.days_remaining))}
              </strong>{" "}
              impressions per day needed to finish on target
            </p>
          )}

          <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-3 @4xl:grid-cols-2">
            <Metric label="Booked" value={formatNumber(campaign.booked_impressions)} />
            <Metric label="Delivered" value={formatNumber(campaign.delivered)} />
            <Metric label="Pacing" value={formatPercent(campaign.pacing_pct)} />
            <Metric label="Projected" value={formatPercent(campaign.projected_pct)} />
            <Metric label="Run rate / day" value={formatNumber(campaign.run_rate)} />
            <Metric label="Days left" value={String(campaign.days_remaining)} />
          </dl>

          <Button
            type="button"
            variant="default"
            size="sm"
            className="mt-4 self-start"
            onClick={() => onSelect(campaign.campaign_id)}
            aria-label={`View details for ${campaign.campaign_name}`}
          >
            View details
            <ArrowRight aria-hidden="true" />
          </Button>
        </div>

        <div className="min-w-0 p-4 [&>figure]:border-0 [&>figure]:p-0 [&>figure]:shadow-none">
          <DeliveryChart key={campaign.campaign_id + asOf} campaign={campaign} daily={daily} asOf={asOf} compact />
        </div>
      </div>
    </section>
  );
}
