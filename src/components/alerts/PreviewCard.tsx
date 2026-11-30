import type { ReactNode } from "react";

/** A labelled frame around one channel preview. */
export function PreviewCard({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section aria-label={`${label} preview`} className="flex min-w-0 flex-col overflow-hidden rounded-md border border-border bg-card">
      <h3 className="border-b border-border px-4 py-2.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </h3>
      {children}
    </section>
  );
}
