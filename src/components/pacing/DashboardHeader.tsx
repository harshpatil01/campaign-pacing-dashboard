import { formatDate } from "@/lib/pacing";

export function DashboardHeader({ asOf }: { asOf: string }) {
  return (
    <header className="grid grid-cols-1 gap-4 sm:flex sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-primary sm:text-3xl">
          Campaign Pacing Monitor
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground sm:text-base">
          Which campaigns will miss their booked impressions, and which are delivering too fast.
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <span className="text-sm font-medium text-foreground">As of {formatDate(asOf)}</span>
        <span className="rounded-md border border-border bg-card px-2 py-0.5 text-xs font-medium text-muted-foreground">
          Synthetic data
        </span>
      </div>
    </header>
  );
}
