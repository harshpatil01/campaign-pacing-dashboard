import { useEffect, useRef, useState } from "react";
import { useHydrated } from "@tanstack/react-router";

import { formatDate, isReportFromToday } from "@/lib/pacing";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { CopilotButton } from "@/components/copilot/CopilotButton";

import { ThemeToggle } from "./ThemeToggle";

/** Time of the pipeline's daily data refresh, as stated by the project owner. */
const DAILY_REFRESH_LABEL = "05:00 UTC";

const BADGE =
  "inline-flex shrink-0 items-center gap-1.5 rounded border border-border bg-muted px-1.5 text-xs font-medium leading-5 text-muted-foreground";

/**
 * Compact page header. A container query (the page column, not the window, since the sidebar
 * takes space) puts the report metadata under the title when wide, or on its own row when narrow.
 */
export function AppTopBar({
  title,
  asOf,
  simulatedLive = false,
  note = "",
}: {
  title: string;
  asOf?: string;
  simulatedLive?: boolean;
  note?: string;
}) {
  // Publish the bar's height so sticky page controls can sit directly under it.
  const headerRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const header = headerRef.current;
    if (!header || typeof ResizeObserver === "undefined") return;
    const publish = () =>
      document.documentElement.style.setProperty("--topbar-h", `${header.offsetHeight}px`);
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  return (
    <header
      ref={headerRef}
      className="console-scan @container sticky top-0 z-20 border-b border-border bg-card"
    >
      <div className="grid min-h-14 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 px-4 py-2 sm:px-6 @4xl:gap-y-0">
        <div className="col-start-1 row-start-1 flex items-center gap-3 @4xl:row-span-2">
          <SidebarTrigger
            aria-label="Toggle navigation"
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
          />
          <span className="h-5 w-px bg-border" aria-hidden="true" />
        </div>
        <h1 className="col-start-2 row-start-1 truncate text-base font-semibold leading-6 tracking-tight text-foreground">
          {title}
        </h1>
        <div className="col-start-3 row-start-1 flex shrink-0 items-center gap-1.5 sm:gap-2 @4xl:row-span-2">
          <ThemeToggle />
          <CopilotButton />
        </div>
        <div className="col-span-3 col-start-1 row-start-2 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 @4xl:col-span-1 @4xl:col-start-2">
          {asOf && (
            <span className="text-xs text-muted-foreground">
              As of{" "}
              <span className="font-medium tabular-nums text-foreground">{formatDate(asOf)}</span>
            </span>
          )}
          {asOf && <RefreshStamp asOf={asOf} />}
          <span className={BADGE}>Synthetic data</span>
          {simulatedLive && <LiveBadge note={note} />}
        </div>
      </div>
    </header>
  );
}

/** "Updated today" only when as_of is today's UTC date; read after hydration so markup matches. */
function RefreshStamp({ asOf }: { asOf: string }) {
  const hydrated = useHydrated();
  const fromToday = hydrated ? isReportFromToday(asOf, new Date()) : null;

  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
      {fromToday === true && (
        <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
          <span
            aria-hidden="true"
            className="refresh-dot refresh-dot-today h-1.5 w-1.5 shrink-0 rounded-full bg-status-ok"
          />
          Updated today
        </span>
      )}
      {fromToday === false && (
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 shrink-0 rounded-full bg-status-neutral"
          />
          Last update {formatDate(asOf)}
        </span>
      )}
      {fromToday !== null && <span aria-hidden="true">·</span>}
      <span className="tabular-nums">
        <span className="hidden sm:inline">Last refreshed </span>
        {DAILY_REFRESH_LABEL}
      </span>
    </span>
  );
}

function LiveBadge({ note }: { note: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className={BADGE}>
          <span
            aria-hidden="true"
            className="refresh-dot refresh-dot-today h-1.5 w-1.5 shrink-0 rounded-full bg-status-ok"
          />
          <span className="sm:hidden">Simulated live</span>
          <span className="hidden sm:inline">Simulated live feed · refreshed daily</span>
          <ConsoleClock />
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-[280px] whitespace-normal">{note}</TooltipContent>
    </Tooltip>
  );
}

/**
 * Console clock: the viewer's current UTC time, ticking each second. It is the time now,
 * not a data timestamp, so it never implies fresher data than the daily refresh.
 */
function ConsoleClock() {
  const hydrated = useHydrated();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    if (!hydrated) return;
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [hydrated]);
  if (!now) return null;
  return (
    <span className="hidden tabular-nums text-foreground sm:inline" aria-hidden="true">
      {now.toISOString().slice(11, 19)} UTC
    </span>
  );
}
