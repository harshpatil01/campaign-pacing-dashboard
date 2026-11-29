import { formatDate } from "@/lib/pacing";

export function PageHeader({ asOf }: { asOf: string }) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:flex sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Campaign delivery
        </h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Which campaigns will miss their booked impressions, and which are delivering too fast.
        </p>
      </div>
      <p className="text-xs text-muted-foreground sm:hidden">
        As of <span className="font-medium text-foreground">{formatDate(asOf)}</span>
        <span> · Synthetic data</span>
      </p>
    </div>
  );
}
