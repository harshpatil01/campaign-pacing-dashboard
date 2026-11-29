import { cn } from "@/lib/utils";
import type { CampaignStatus } from "@/lib/pacing";

import { STATUS_STYLES } from "./status-styles";

export function StatusPill({ status, className }: { status: CampaignStatus; className?: string }) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-medium leading-4",
        style.pill,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", style.dot)} aria-hidden="true" />
      {status}
    </span>
  );
}
