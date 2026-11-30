import type { ReactNode } from "react";

import { AppTopBar } from "./AppTopBar";

/** Top bar plus the centred page column shared by every page. */
export function AppShell({ asOf, children }: { asOf?: string; children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <AppTopBar {...(asOf ? { asOf } : {})} />
      <main className="mx-auto max-w-[1400px] space-y-5 px-4 py-5 sm:px-6 sm:py-6">{children}</main>
    </div>
  );
}
