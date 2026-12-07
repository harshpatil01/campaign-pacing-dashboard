import { Link, useRouterState } from "@tanstack/react-router";
import { BellRing, Database, LayoutDashboard, MessageSquareText } from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { useCopilot } from "@/components/copilot/CopilotProvider";

import { BrandMark } from "./BrandMark";

const PAGES = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/alerts", label: "Alerts", icon: BellRing },
] as const;

const ITEM_CLASS =
  "h-9 text-md text-sidebar-foreground data-[active=true]:font-medium data-[active=true]:text-sidebar-primary data-[active=true]:shadow-[inset_2px_0_0_var(--sidebar-primary)]";

/** Collapsible navigation rail: icons and labels on desktop, a sheet behind the menu button on phones. */
export function AppSidebar() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { isMobile, setOpenMobile } = useSidebar();
  const copilot = useCopilot();
  const closeOnPhone = () => {
    if (isMobile) setOpenMobile(false);
  };

  return (
    <Sidebar collapsible="icon" className="border-r-sidebar-border">
      <SidebarHeader className="h-14 flex-row items-center gap-2.5 border-b border-sidebar-border px-3 py-0">
        <BrandMark className="h-6 w-6" />
        <span className="min-w-0 text-sm font-semibold text-sidebar-primary group-data-[collapsible=icon]:hidden">
          Campaign Pacing Monitor
        </span>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className="pt-3">
          <SidebarGroupContent>
            <nav aria-label="Main">
              <SidebarMenu className="gap-0.5">
                {PAGES.map(({ to, label, icon: Icon }) => {
                  const active = pathname === to;
                  return (
                    <SidebarMenuItem key={to}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        tooltip={label}
                        className={ITEM_CLASS}
                      >
                        <Link
                          to={to}
                          onClick={closeOnPhone}
                          aria-current={active ? "page" : undefined}
                        >
                          <Icon aria-hidden="true" />
                          <span>{label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
                {copilot && (
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      type="button"
                      isActive={copilot.isOpen}
                      aria-haspopup="dialog"
                      aria-expanded={copilot.isOpen}
                      tooltip="Copilot"
                      className={ITEM_CLASS}
                      onClick={() => {
                        closeOnPhone();
                        copilot.openCopilot();
                      }}
                    >
                      <MessageSquareText aria-hidden="true" />
                      <span>Copilot</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )}
              </SidebarMenu>
            </nav>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border px-3 py-3">
        <div
          className="flex min-w-0 items-center gap-2 text-xs text-sidebar-foreground"
          title="All data is synthetic."
        >
          <Database className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 group-data-[collapsible=icon]:sr-only">
            <span className="block font-medium">Synthetic data</span>
            <span className="block truncate opacity-75">No real campaigns or advertisers</span>
          </span>
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
