import { useState } from "react";
import { ChevronDown } from "lucide-react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import { formatPercent, type PacingReport } from "@/lib/pacing";

import { StatusPill } from "./StatusPill";

function wholePercent(ratio: number): string {
  return formatPercent(ratio).replace(".0%", "%");
}

export function StatusRules({ thresholds }: { thresholds: PacingReport["thresholds"] }) {
  const [open, setOpen] = useState(false);

  const rules = [
    { status: "Not started", rule: "The flight has not begun yet." },
    { status: "Ended", rule: "The flight end date has passed." },
    { status: "Overpacing", rule: `Pacing above ${wholePercent(thresholds.overpacing_above)}.` },
    { status: "At risk", rule: `Projected below ${wholePercent(thresholds.at_risk_projected_below)}.` },
    { status: "Underpacing", rule: `Pacing below ${wholePercent(thresholds.underpacing_below)}.` },
    { status: "On track", rule: "Everything else." },
  ] as const;

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="rounded-md border border-border bg-card">
      <CollapsibleTrigger className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-[11px] font-medium uppercase tracking-wider text-muted-foreground hover:text-foreground">
        How the status is decided
        <ChevronDown
          className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
          aria-hidden="true"
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="grid gap-6 border-t border-border px-4 py-4 text-sm md:grid-cols-2">
          <div className="space-y-3">
            <p>
              <span className="font-medium text-foreground">Pacing %</span>
              <span className="text-muted-foreground"> = delivered ÷ expected to date</span>
            </p>
            <p>
              <span className="font-medium text-foreground">Projected %</span>
              <span className="text-muted-foreground">
                {" "}
                = (delivered + {thresholds.run_rate_days}-day run rate × days left) ÷ booked
              </span>
            </p>
            <p className="text-muted-foreground">
              Expected to date assumes impressions are delivered evenly across the flight.
            </p>
          </div>
          <div>
            <p className="mb-2 text-muted-foreground">Rules are checked in this order; the first match wins:</p>
            <ol className="space-y-2">
              {rules.map(({ status, rule }, index) => (
                <li key={status} className="grid grid-cols-[1.25rem_auto_minmax(0,1fr)] items-center gap-2">
                  <span className="text-xs tabular-nums text-muted-foreground">{index + 1}.</span>
                  <StatusPill status={status} />
                  <span className="text-muted-foreground">{rule}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
