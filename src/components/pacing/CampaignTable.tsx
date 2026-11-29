import { cn } from "@/lib/utils";
import { formatNumber, formatPercent, type Campaign, type DailyPoint } from "@/lib/pacing";

import { PacingBar } from "./PacingBar";
import { Sparkline } from "./Sparkline";
import { StatusPill } from "./StatusPill";

type Props = {
  campaigns: Campaign[];
  daily: Record<string, DailyPoint[]>;
  onSelect: (campaignId: string) => void;
};

const headCell =
  "sticky top-0 z-10 h-8 border-b border-border bg-muted px-3 text-left align-middle text-[11px] font-medium uppercase tracking-wider whitespace-nowrap text-muted-foreground";
const numberHead = `${headCell} text-right`;
const cell = "px-3 py-2 align-middle";
const numberCell = `${cell} text-right tabular-nums whitespace-nowrap`;

export function CampaignTable({ campaigns, daily, onSelect }: Props) {
  return (
    <div data-testid="campaign-table" className="hidden max-h-[70vh] overflow-auto rounded-md border border-border bg-card lg:block">
      <table className="w-full border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            <th className={`${headCell} pl-4`}>Status</th>
            <th className={headCell}>Campaign</th>
            <th className={`${headCell} hidden xl:table-cell`}>Format</th>
            <th className={numberHead}>Booked</th>
            <th className={numberHead}>Delivered</th>
            <th className={numberHead}>Pacing %</th>
            <th className={numberHead}>Projected %</th>
            <th className={`${numberHead} hidden xl:table-cell`}>Daily imps</th>
            <th className={`${numberHead} pr-4`}>Days left</th>
          </tr>
        </thead>
        <tbody>
          {campaigns.map((campaign) => {
            const isAtRisk = campaign.status === "At risk";
            return (
              <tr
                key={campaign.campaign_id}
                onClick={() => onSelect(campaign.campaign_id)}
                className="group cursor-pointer even:bg-zebra hover:bg-accent [&>td]:border-b [&>td]:border-border last:[&>td]:border-b-0"
              >
                <td
                  className={cn(
                    cell,
                    "border-l-[3px] pl-3.5",
                    isAtRisk ? "border-l-status-risk/60" : "border-l-transparent",
                  )}
                >
                  <StatusPill status={campaign.status} />
                </td>
                <td className={`${cell} max-w-64 xl:max-w-80`}>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onSelect(campaign.campaign_id);
                    }}
                    className="block max-w-full truncate text-left font-medium text-foreground group-hover:underline focus-visible:underline focus-visible:outline-hidden"
                  >
                    {campaign.campaign_name}
                  </button>
                  <span className="block truncate text-xs text-muted-foreground">
                    {campaign.advertiser}
                    <span className="xl:hidden"> · {campaign.format}</span>
                  </span>
                </td>
                <td className={`${cell} hidden text-muted-foreground xl:table-cell`}>{campaign.format}</td>
                <td className={numberCell}>{formatNumber(campaign.booked_impressions)}</td>
                <td className={numberCell}>{formatNumber(campaign.delivered)}</td>
                <td className={numberCell}>
                  <PacingBar pacing={campaign.pacing_pct} status={campaign.status} />
                </td>
                <td className={numberCell}>{formatPercent(campaign.projected_pct)}</td>
                <td className={`${numberCell} hidden xl:table-cell`}>
                  <Sparkline
                    daily={daily[campaign.campaign_id] ?? []}
                    label={`Daily impressions for ${campaign.campaign_name}`}
                  />
                </td>
                <td className={`${numberCell} pr-4`}>{campaign.days_remaining}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
