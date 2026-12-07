import { cn } from "@/lib/utils";
import { STATUSES, type CampaignStatus, type PacingReport } from "@/lib/pacing";

import { STATUS_STYLES } from "./status-styles";

type Props = {
  summary: PacingReport["summary"];
  activeStatus: string;
  onSelectStatus: (status: string) => void;
};

/** Stacked bar of campaigns per status; clicking a segment toggles the status filter. */
export function StatusOverview({ summary, activeStatus, onSelectStatus }: Props) {
  const counts = STATUSES.map((status) => ({ status, count: summary.by_status[status] ?? 0 }));
  const total = Math.max(summary.campaigns, 1);
  const toggle = (status: CampaignStatus) =>
    onSelectStatus(activeStatus === status ? "all" : status);
  const isDimmed = (status: CampaignStatus) => activeStatus !== "all" && activeStatus !== status;

  return (
    <div className="space-y-2">
      <div
        className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-sm"
        role="group"
        aria-label="Campaigns by status"
      >
        {counts
          .filter(({ count }) => count > 0)
          .map(({ status, count }) => (
            <button
              key={status}
              type="button"
              onClick={() => toggle(status)}
              aria-label={`${status}: ${count} campaign${count === 1 ? "" : "s"}`}
              aria-pressed={activeStatus === status}
              title={`${status}: ${count}`}
              style={{ width: `${(count / total) * 100}%` }}
              className={cn(
                "h-full transition-opacity hover:opacity-80 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                STATUS_STYLES[status].dot,
                isDimmed(status) && "opacity-25",
              )}
            />
          ))}
      </div>
      <ul className="flex flex-wrap gap-x-2 gap-y-1">
        {counts.map(({ status, count }) => (
          <li key={status}>
            <button
              type="button"
              onClick={() => toggle(status)}
              disabled={count === 0}
              aria-pressed={activeStatus === status}
              className={cn(
                "inline-flex h-6 items-center gap-1.5 rounded border border-transparent px-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
                activeStatus === status &&
                  "border-border bg-card font-medium text-foreground shadow-xs",
                isDimmed(status) && "opacity-60",
              )}
            >
              <span
                className={cn("h-2 w-2 rounded-sm", STATUS_STYLES[status].dot)}
                aria-hidden="true"
              />
              {status}
              <span className="tabular-nums text-foreground">{count}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
