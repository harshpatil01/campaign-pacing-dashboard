import { cn } from "@/lib/utils";
import { formatPercent, type CampaignStatus } from "@/lib/pacing";

import { STATUS_STYLES } from "./status-styles";

const VISUAL_CAP = 1.5; // bars stop growing at 150%
const TARGET_POSITION = `${(1 / VISUAL_CAP) * 100}%`; // tick at 100%

type Props = { pacing: number | null; status: CampaignStatus; className?: string };

export function PacingBar({ pacing, status, className }: Props) {
  const fill = pacing === null ? 0 : (Math.min(Math.max(pacing, 0), VISUAL_CAP) / VISUAL_CAP) * 100;

  return (
    <div className={cn("flex items-center justify-end gap-2", className)}>
      <div className="relative h-1.5 w-14 shrink-0 rounded-full bg-muted" aria-hidden="true">
        <div className={cn("h-full rounded-full", STATUS_STYLES[status].dot)} style={{ width: `${fill}%` }} />
        <span className="absolute -top-0.5 h-2.5 w-px bg-foreground/50" style={{ left: TARGET_POSITION }} />
      </div>
      <span className="w-12 text-right tabular-nums">{formatPercent(pacing)}</span>
    </div>
  );
}
