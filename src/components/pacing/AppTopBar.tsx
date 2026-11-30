import { Link } from "@tanstack/react-router";

import { formatDate } from "@/lib/pacing";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

import { CopilotButton } from "@/components/copilot/CopilotButton";

import { BrandMark } from "./BrandMark";
import { ThemeToggle } from "./ThemeToggle";

const TAB_CLASS =
  "inline-flex items-center border-b-2 px-2 text-[13px] font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-topbar-muted";

function NavTab({ to, label }: { to: "/" | "/alerts"; label: string }) {
  return (
    <Link
      to={to}
      activeOptions={{ exact: true, includeSearch: false }}
      className={TAB_CLASS}
      activeProps={{ className: "border-topbar-foreground text-topbar-foreground", "aria-current": "page" }}
      inactiveProps={{ className: "border-transparent text-topbar-muted hover:text-topbar-foreground" }}
    >
      {label}
    </Link>
  );
}

export function AppTopBar({ asOf, simulatedLive = false, note = "" }: {
  asOf?: string;
  simulatedLive?: boolean;
  note?: string;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-topbar-border bg-topbar text-topbar-foreground">
      {/* Phones: brand and controls on one row, tabs underneath. sm and up: one row. */}
      <div className="mx-auto grid max-w-[1400px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-4 sm:flex sm:min-h-11 sm:flex-wrap sm:px-6">
        <div className="flex h-11 min-w-0 items-center gap-2 sm:h-auto">
          <BrandMark className="h-5 w-5 shrink-0" />
          <span className="truncate text-sm font-semibold tracking-tight">Pacing Monitor</span>
        </div>
        <nav
          aria-label="Main"
          className="col-span-2 row-start-2 -mx-2 flex h-9 items-stretch gap-1 sm:mx-0 sm:ml-4 sm:h-full"
        >
          <NavTab to="/" label="Dashboard" />
          <NavTab to="/alerts" label="Alerts" />
        </nav>
        <div className="flex shrink-0 items-center gap-2 sm:ml-auto sm:gap-3">
          {asOf && (
            <span className="text-xs text-topbar-muted">
              <span className="hidden sm:inline">Report date </span>
              <span className="font-medium text-topbar-foreground">{formatDate(asOf)}</span>
            </span>
          )}
          <span className="hidden rounded border border-topbar-border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-topbar-muted sm:inline">
            Synthetic data
          </span>
          {simulatedLive && <span className="hidden sm:inline-flex"><LiveBadge note={note} /></span>}
          <CopilotButton />
          <span className="h-4 w-px bg-topbar-border" aria-hidden="true" />
          <ThemeToggle />
        </div>
      </div>
      {simulatedLive && (
        <div className="mx-auto max-w-[1400px] px-4 pb-2 sm:hidden">
          <LiveBadge note={note} compact />
        </div>
      )}
    </header>
  );
}

function LiveBadge({ note, compact = false }: { note: string; compact?: boolean }) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span tabIndex={0} className="inline-flex shrink-0 items-center gap-1.5 rounded border border-topbar-border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-topbar-muted">
            <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-topbar-muted" />
            {compact ? "Refreshed daily" : "Simulated live data · refreshed daily"}
          </span>
        </TooltipTrigger>
        <TooltipContent className="max-w-[280px] whitespace-normal">{note}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
