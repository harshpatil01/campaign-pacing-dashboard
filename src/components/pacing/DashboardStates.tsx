import { Skeleton } from "@/components/ui/skeleton";

export function DashboardSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-8">
      <p className="text-sm text-muted-foreground">Loading campaign data…</p>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        {[0, 1, 2, 3, 4].map((key) => (
          <Skeleton key={key} className="h-24 rounded-md" />
        ))}
      </div>
      <Skeleton className="h-10 w-full max-w-xl" />
      <div className="space-y-2">
        {[0, 1, 2, 3, 4, 5].map((key) => (
          <Skeleton key={key} className="h-12 w-full" />
        ))}
      </div>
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
    <div role="alert" className="rounded-md border border-status-risk/30 bg-status-risk-soft p-6">
      <h2 className="font-semibold text-status-risk">{title}</h2>
      <p className="mt-1 text-sm text-foreground">{description}</p>
      <p className="mt-1 text-xs text-muted-foreground">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
      >
        Try again
      </button>
    </div>
  );
}
