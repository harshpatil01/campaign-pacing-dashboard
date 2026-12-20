import type { CSSProperties } from "react";
import { ArrowDown } from "lucide-react";

import { cn } from "@/lib/utils";
import { formatNumber, formatPercent, type Campaign, type DailyPoint } from "@/lib/pacing";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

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

const headCell =
  "sticky top-0 z-10 h-9 border-b border-border bg-muted px-3 text-left align-middle text-xs font-medium whitespace-nowrap text-muted-foreground";
const numberHead = `${headCell} text-right`;
const cell = "h-10 px-3 py-1 align-middle";
const numberCell = `${cell} text-right tabular-nums whitespace-nowrap`;

export function CampaignTable({ campaigns, daily, onSelect, selectedId }: Props) {
  return (
    <div
      data-testid="campaign-table"
      className="hidden max-h-[70vh] overflow-auto rounded-md border border-border bg-card @4xl:block"
    >
      <table className="w-full border-separate border-spacing-0 text-md">
        <thead>
          <tr>
            {/* Rows arrive sorted by urgency from the pipeline; the table has no other sort. */}
            <th className={`${headCell} pl-4`} aria-sort="descending">
              <span
                className="inline-flex items-center gap-1"
                title="Sorted by urgency, most urgent first"
              >
                Status
                <ArrowDown className="h-3 w-3 text-foreground" aria-hidden="true" />
                <span className="sr-only">(sorted by urgency, most urgent first)</span>
              </span>
            </th>
            <th className={headCell}>Campaign</th>
            <th className={`${headCell} hidden @5xl:table-cell`}>Format</th>
            <th className={numberHead}>Booked</th>
            <th className={numberHead}>Delivered</th>
            <th className={numberHead}>Pacing %</th>
            <th className={numberHead}>Projected %</th>
            <th className={`${numberHead} hidden @5xl:table-cell`}>Daily imps</th>
            <th className={`${numberHead} pr-4`}>Days left</th>
          </tr>
        </thead>
        <tbody>
          {campaigns.map((campaign, index) => {
            const isAtRisk = campaign.status === "At risk";
            return (
              <tr
                key={campaign.campaign_id}
                onClick={() => onSelect(campaign.campaign_id)}
                aria-selected={campaign.campaign_id === selectedId}
                style={{ "--row-index": index } as CSSProperties}
                className="row-settle group cursor-pointer even:bg-zebra hover:bg-accent aria-selected:bg-accent aria-selected:shadow-[inset_2px_0_0_var(--primary)] [&>td]:border-b [&>td]:border-border last:[&>td]:border-b-0"
              >
                <td
                  className={cn(
                    cell,
                    "border-l-2 pl-3.5",
                    isAtRisk ? "border-l-status-risk/70" : "border-l-transparent",
                  )}
                >
                  <StatusPill status={campaign.status} />
                </td>
                <td className={`${cell} max-w-56 @5xl:max-w-72`}>
                  <Tooltip delayDuration={400}>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          onSelect(campaign.campaign_id);
                        }}
                        className="block max-w-full truncate text-left font-medium leading-4 text-foreground group-hover:underline focus-visible:underline focus-visible:outline-hidden"
                      >
                        {campaign.campaign_name}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top" align="start" className="max-w-sm">
                      <p className="font-medium">{campaign.campaign_name}</p>
                      <p className="opacity-80">
                        {campaign.advertiser} · {campaign.format}
                      </p>
                    </TooltipContent>
                  </Tooltip>
                  <span className="block truncate text-xs leading-4 text-muted-foreground">
                    {campaign.advertiser}
                    <span className="@5xl:hidden"> · {campaign.format}</span>
                  </span>
                </td>
                <td className={`${cell} hidden text-muted-foreground @5xl:table-cell`}>
                  {campaign.format}
                </td>
                <td className={numberCell}>{formatNumber(campaign.booked_impressions)}</td>
                <td className={numberCell}>{formatNumber(campaign.delivered)}</td>
                <td className={numberCell}>
                  <PacingBar pacing={campaign.pacing_pct} status={campaign.status} />
                </td>
                <td className={numberCell}>{formatPercent(campaign.projected_pct)}</td>
                <td className={`${numberCell} hidden @5xl:table-cell`}>
                  <Sparkline
                    daily={(daily[campaign.campaign_id] ?? []).slice(-7)}
                    label={`Last 7 days delivery for ${campaign.campaign_name}`}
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
