import type { ReactNode } from "react";

import { AppSidebar } from "./AppSidebar";
import { AppTopBar } from "./AppTopBar";

/**
 * Sidebar, top bar and page column shared by every page. The SidebarProvider lives in
 * __root.tsx so the collapsed state survives page changes.
 */
export function AppShell({ title, asOf, simulatedLive = false, note = "", children }: {
  title: string;
  asOf?: string;
  simulatedLive?: boolean;
  note?: string;
  children: ReactNode;
}) {
  return (
    <>
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppTopBar title={title} {...(asOf ? { asOf } : {})} simulatedLive={simulatedLive} note={note} />
        <main className="mx-auto w-full min-w-0 max-w-[1600px] flex-1 space-y-4 px-4 py-4 sm:px-6 sm:py-5">
          {children}
        </main>
      </div>
    </>
  );
}
