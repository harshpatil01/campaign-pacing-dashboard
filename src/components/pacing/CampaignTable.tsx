import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatNumber, formatPercent, type Campaign } from "@/lib/pacing";

import { StatusPill } from "./StatusPill";

type Props = { campaigns: Campaign[]; onSelect: (campaignId: string) => void };

const numberCell = "text-right tabular-nums";

export function CampaignTable({ campaigns, onSelect }: Props) {
  return (
    <div className="hidden overflow-hidden rounded-lg border border-border bg-card md:block">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="pl-4">Status</TableHead>
            <TableHead>Campaign</TableHead>
            <TableHead>Advertiser</TableHead>
            <TableHead>Format</TableHead>
            <TableHead className="text-right">Booked</TableHead>
            <TableHead className="text-right">Delivered</TableHead>
            <TableHead className="text-right">Pacing %</TableHead>
            <TableHead className="text-right">Projected %</TableHead>
            <TableHead className="pr-4 text-right">Days left</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {campaigns.map((campaign) => (
            <TableRow
              key={campaign.campaign_id}
              onClick={() => onSelect(campaign.campaign_id)}
              className="cursor-pointer"
            >
              <TableCell className="py-3 pl-4">
                <StatusPill status={campaign.status} />
              </TableCell>
              <TableCell className="max-w-72">
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelect(campaign.campaign_id);
                  }}
                  className="block max-w-full truncate text-left font-medium text-foreground hover:underline focus-visible:underline focus-visible:outline-hidden"
                >
                  {campaign.campaign_name}
                </button>
              </TableCell>
              <TableCell className="text-muted-foreground">{campaign.advertiser}</TableCell>
              <TableCell className="text-muted-foreground">{campaign.format}</TableCell>
              <TableCell className={numberCell}>{formatNumber(campaign.booked_impressions)}</TableCell>
              <TableCell className={numberCell}>{formatNumber(campaign.delivered)}</TableCell>
              <TableCell className={numberCell}>{formatPercent(campaign.pacing_pct)}</TableCell>
              <TableCell className={numberCell}>{formatPercent(campaign.projected_pct)}</TableCell>
              <TableCell className={`${numberCell} pr-4`}>{campaign.days_remaining}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
