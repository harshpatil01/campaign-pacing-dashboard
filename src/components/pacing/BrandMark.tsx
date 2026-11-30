import { cn } from "@/lib/utils";

/** Small geometric mark: three rising bars in a rounded square. Same shape as public/favicon.svg. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("h-6 w-6 shrink-0", className)} aria-hidden="true">
      <rect width="32" height="32" rx="7" className="fill-sidebar-primary" />
      <rect x="7" y="17" width="4" height="8" rx="1" className="fill-sidebar" />
      <rect x="14" y="12" width="4" height="13" rx="1" className="fill-sidebar" />
      <rect x="21" y="7" width="4" height="18" rx="1" className="fill-sidebar" opacity="0.55" />
    </svg>
  );
}
