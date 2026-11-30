import type { ReactNode } from "react";
import { ArrowDown, BellRing, Braces, Cpu, FileSpreadsheet, LayoutDashboard, Send } from "lucide-react";

import { cn } from "@/lib/utils";

type FlowBoxProps = {
  icon: ReactNode;
  title: string;
  detail?: string;
  tone?: "default" | "highlight";
  className?: string;
};

function FlowBox({ icon, title, detail, tone = "default", className }: FlowBoxProps) {
  return (
    <div
      className={cn(
        "flex min-h-[4.25rem] min-w-0 items-center gap-2.5 rounded-md border bg-background px-3 py-2.5",
        tone === "highlight" ? "border-primary/40 border-l-2 border-l-primary" : "border-border",
        className,
      )}
    >
      <span className="shrink-0 text-muted-foreground" aria-hidden="true">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-md font-medium leading-5 text-foreground">{title}</p>
        {detail && <p className="text-xs leading-4 text-muted-foreground">{detail}</p>}
      </div>
    </div>
  );
}

/** Points down on phones; `rightOnDesktop` turns it to point right from lg up. */
function FlowArrow({ rightOnDesktop = false, className }: { rightOnDesktop?: boolean; className?: string }) {
  return (
    <div className={cn("flex items-center justify-center py-0.5 text-muted-foreground lg:py-0", className)} aria-hidden="true">
      <ArrowDown className={cn("h-4 w-4", rightOnDesktop && "lg:-rotate-90")} />
    </div>
  );
}

const ICON = "h-4 w-4";

/**
 * Phones: a 2-column stack that forks into "This dashboard" and the alert job.
 * Desktop (lg): one row to the dashboard, with the alert job branching down from pacing.json.
 */
export function AlertsFlow() {
  return (
    <figure className="rounded-md border border-border bg-card p-4 shadow-xs">
      <figcaption className="sr-only">
        Delivery data (CSV) goes into the Python pacing engine, which writes pacing.json and an Excel
        report. That output feeds this dashboard and the alert job in GitHub Actions, which sends an email
        digest, a Teams card and a Slack message.
      </figcaption>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 lg:grid-cols-[minmax(0,1fr)_1.5rem_minmax(0,1fr)_1.5rem_minmax(0,1fr)_1.5rem_minmax(0,1fr)] lg:gap-x-2 lg:gap-y-1.5">
        <FlowBox
          icon={<FileSpreadsheet className={ICON} />}
          title="Delivery data"
          detail="CSV"
          className="col-span-2 lg:col-span-1 lg:col-start-1 lg:row-start-1"
        />
        <FlowArrow rightOnDesktop className="col-span-2 lg:col-span-1 lg:col-start-2 lg:row-start-1" />
        <FlowBox
          icon={<Cpu className={ICON} />}
          title="Python pacing engine"
          detail="Status rules, tests"
          className="col-span-2 lg:col-span-1 lg:col-start-3 lg:row-start-1"
        />
        <FlowArrow rightOnDesktop className="col-span-2 lg:col-span-1 lg:col-start-4 lg:row-start-1" />
        <FlowBox
          icon={<Braces className={ICON} />}
          title="pacing.json + Excel report"
          className="col-span-2 lg:col-span-1 lg:col-start-5 lg:row-start-1"
        />
        {/* The fork: one arrow per branch. */}
        <FlowArrow rightOnDesktop className="lg:col-start-6 lg:row-start-1" />
        <FlowArrow className="lg:col-start-5 lg:row-start-2" />
        <FlowBox
          icon={<LayoutDashboard className={ICON} />}
          title="This dashboard"
          tone="highlight"
          className="lg:col-start-7 lg:row-start-1"
        />
        <FlowBox
          icon={<BellRing className={ICON} />}
          title="Alert job"
          detail="GitHub Actions"
          tone="highlight"
          className="lg:col-start-5 lg:row-start-3"
        />
        <p className="col-start-2 pt-1 text-xs leading-4 text-muted-foreground lg:col-start-5 lg:row-start-4">
          Optional AI summary, used only if every campaign and percentage it mentions matches the report.
        </p>
        <FlowArrow rightOnDesktop className="col-start-2 lg:col-start-6 lg:row-start-3" />
        <FlowBox
          icon={<Send className={ICON} />}
          title="Email digest · Teams card · Slack message"
          className="col-span-2 lg:col-span-1 lg:col-start-7 lg:row-start-3"
        />
      </div>
    </figure>
  );
}
