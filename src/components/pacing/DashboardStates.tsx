import { SearchX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

const SKELETON_ROWS = [0, 1, 2, 3, 4, 5, 6, 7];

/** Placeholder matching the final layout: KPI row, toolbar, status bar, then table rows (cards on small screens). */
export function DashboardSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <span className="sr-only">Loading campaign data…</span>
      <div className="@container">
        <div className="grid grid-cols-2 gap-3 @xl:grid-cols-3 @5xl:grid-cols-6">
          {[0, 1, 2, 3, 4, 5].map((key) => (
            <div
              key={key}
              className="space-y-2 rounded-md border border-border bg-card p-4 shadow-xs"
            >
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-7 w-16" />
              <Skeleton className="h-3 w-28" />
            </div>
          ))}
        </div>
      </div>
      <div className="grid gap-3 lg:flex lg:items-center lg:justify-between">
        <Skeleton className="h-5 w-56" />
        <div className="grid grid-cols-2 gap-2 md:flex">
          <Skeleton className="col-span-2 h-8 md:w-72" />
          <Skeleton className="h-8 md:w-40" />
          <Skeleton className="h-8 md:w-36" />
        </div>
      </div>
      <Skeleton className="h-2 w-full" />
      <div className="@container">
        <div className="hidden overflow-hidden rounded-md border border-border bg-card shadow-xs @4xl:block">
          <div className="h-9 border-b border-border bg-muted" />
          {SKELETON_ROWS.map((key) => (
            <div
              key={key}
              className="grid h-10 grid-cols-[6rem_minmax(0,1fr)_repeat(4,6rem)_4rem] items-center gap-6 border-b border-border px-4 last:border-b-0"
            >
              <Skeleton className="h-5 w-20" />
              <div className="space-y-1.5">
                <Skeleton className="h-3 w-48 max-w-full" />
                <Skeleton className="h-2.5 w-28" />
              </div>
              {[0, 1, 2, 3].map((cell) => (
                <Skeleton key={cell} className="ml-auto h-3 w-16" />
              ))}
              <Skeleton className="ml-auto h-3 w-6" />
            </div>
          ))}
        </div>
        <div className="grid gap-2 @2xl:grid-cols-2 @4xl:hidden">
          {SKELETON_ROWS.slice(0, 4).map((key) => (
            <div key={key} className="space-y-3 rounded-md border border-border bg-card p-3.5">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                <div className="space-y-1.5">
                  <Skeleton className="h-3.5 w-40 max-w-full" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <Skeleton className="h-5 w-16" />
              </div>
              <Skeleton className="h-8 w-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Shown when the filters hide every campaign. */
export function NoMatchingCampaigns({ onClear }: { onClear?: () => void }) {
  return (
    <div className="flex flex-col items-center rounded-md border border-border bg-card px-4 py-12 text-center shadow-xs">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <SearchX className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="mt-3 text-sm font-medium text-foreground">No campaigns match these filters</p>
      <p className="mt-1 text-md text-muted-foreground">
        Try another status, format or search term.
      </p>
      {onClear && (
        <Button type="button" variant="outline" size="sm" onClick={onClear} className="mt-4">
          Clear filters
        </Button>
      )}
    </div>
  );
}

type DashboardErrorProps = {
  message: string;
  onRetry: () => void;
  title?: string;
  description?: string;
};

export function DashboardError({
  message,
  onRetry,
  title = "Couldn't load the campaign data",
  description = "The pacing report could not be fetched from GitHub. Check your connection and try again.",
}: DashboardErrorProps) {
  return (
    <div
      role="alert"
      className="rounded-md border border-status-risk/30 border-l-2 border-l-status-risk bg-card p-5 shadow-xs"
    >
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      <p className="mt-1 text-sm text-foreground">{description}</p>
      <p className="mt-1 text-xs text-muted-foreground">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex h-8 items-center rounded-md bg-primary px-3 text-md font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary/90"
      >
        Try again
      </button>
    </div>
  );
}
