import { formatDate } from "@/lib/pacing";

import { BrandMark } from "./BrandMark";
import { ThemeToggle } from "./ThemeToggle";

export function AppTopBar({ asOf }: { asOf?: string }) {
  return (
    <header className="sticky top-0 z-30 border-b border-topbar-border bg-topbar text-topbar-foreground">
      <div className="mx-auto flex h-11 max-w-[1400px] items-center gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <BrandMark className="h-5 w-5" />
          <span className="truncate text-sm font-semibold tracking-tight">Pacing Monitor</span>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
          {asOf && (
            <span className="text-xs text-topbar-muted">
              <span className="hidden sm:inline">Report date </span>
              <span className="font-medium text-topbar-foreground">{formatDate(asOf)}</span>
            </span>
          )}
          <span className="hidden rounded border border-topbar-border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-topbar-muted sm:inline">
            Synthetic data
          </span>
          <span className="h-4 w-px bg-topbar-border" aria-hidden="true" />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
