import type { ReactNode } from "react";

/** A labelled frame around one channel preview. */
export function PreviewCard({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section aria-label={`${label} preview`} className="flex min-w-0 flex-col overflow-hidden rounded-md border border-border bg-card shadow-xs">
      <h3 className="border-b border-border flex h-10 items-center px-4 text-md font-medium text-foreground">
        {label}
      </h3>
      {children}
    </section>
  );
}
