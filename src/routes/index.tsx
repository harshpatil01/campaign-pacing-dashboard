import { useMemo } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  stripSearchParams,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { z } from "zod";

import { CampaignCardList } from "@/components/pacing/CampaignCardList";
import { CampaignDetailPanel } from "@/components/pacing/CampaignDetailPanel";
import { CampaignFiltersBar } from "@/components/pacing/CampaignFiltersBar";
import { CampaignTable } from "@/components/pacing/CampaignTable";
import { CampaignExport } from "@/components/pacing/CampaignPdfExport";
import { DashboardFooter } from "@/components/pacing/DashboardFooter";
import { AppShell as PageShell } from "@/components/pacing/AppShell";
import { PageHeader } from "@/components/pacing/PageHeader";
import { StatusOverview } from "@/components/pacing/StatusOverview";
import {
  DashboardError,
  DashboardSkeleton,
  NoMatchingCampaigns,
} from "@/components/pacing/DashboardStates";
import { FeaturedCampaignCard } from "@/components/pacing/FeaturedCampaignCard";
import { KpiCards, type KpiShortcut } from "@/components/pacing/KpiCards";
import { SectionNav, jumpToSection, sectionDomId } from "@/components/pacing/SectionNav";
import { StatusRules } from "@/components/pacing/StatusRules";
import { filterCampaigns, pacingReportQuery, type CampaignFilters } from "@/lib/pacing";

const searchDefaults = { status: "all", format: "all", q: "", campaign: "" };

// zod 4 implements Standard Schema, which validateSearch accepts directly.
const searchSchema = z.object({
  status: z.string().default(searchDefaults.status).catch(searchDefaults.status),
  format: z.string().default(searchDefaults.format).catch(searchDefaults.format),
  q: z.string().default(searchDefaults.q).catch(searchDefaults.q),
  campaign: z.string().default(searchDefaults.campaign).catch(searchDefaults.campaign),
});

const PAGE_TITLE = "Campaign Pacing Monitor — interactive demo";
const PAGE_HEADING = "Campaign delivery";
const PAGE_DESCRIPTION =
  "Daily check of which ad campaigns will miss their booked impressions or deliver too fast.";

export const Route = createFileRoute("/")({
  validateSearch: searchSchema,
  search: { middlewares: [stripSearchParams(searchDefaults)] },
  loader: ({ context }) => context.queryClient.ensureQueryData(pacingReportQuery),
  head: () => ({
    meta: [
      { title: PAGE_TITLE },
      { name: "description", content: PAGE_DESCRIPTION },
      { property: "og:title", content: PAGE_TITLE },
      { property: "og:description", content: PAGE_DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://campaign-pacing-monitor.lovable.app" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://campaign-pacing-monitor.lovable.app" }],
  }),
  pendingMs: 150,
  pendingComponent: PendingPage,
  errorComponent: ErrorPage,
  notFoundComponent: () => <PageShell title={PAGE_HEADING}>Not found.</PageShell>,
  component: Dashboard,
});

function CampaignWorkspaceLink() {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
      <div>
        <p className="font-semibold">Working with your own report?</p>
        <p className="text-sm text-muted-foreground">
          Import a CSV, test recovery options and export your morning action list.
        </p>
      </div>
      <a
        href="/my-campaigns.html"
        className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
      >
        My Campaigns →
      </a>
    </div>
  );
}

function PendingPage() {
  return (
    <PageShell title={PAGE_HEADING}>
      <PageHeader />
      <CampaignWorkspaceLink />
      <DashboardSkeleton />
    </PageShell>
  );
}

function ErrorPage({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <PageShell title={PAGE_HEADING}>
      <PageHeader />
      <CampaignWorkspaceLink />
      <DashboardError
        message={error instanceof Error ? error.message : "Unknown error."}
        onRetry={() => {
          router.invalidate();
          reset();
        }}
      />
    </PageShell>
  );
}

function Dashboard() {
  const { data: report } = useSuspenseQuery(pacingReportQuery);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  const filters: CampaignFilters = {
    status: search.status,
    format: search.format,
    query: search.q,
  };
  const formats = useMemo(
    () => [...new Set(report.campaigns.map((campaign) => campaign.format))].sort(),
    [report.campaigns],
  );
  const visibleCampaigns = filterCampaigns(report.campaigns, filters);
  const selectedCampaign = report.campaigns.find(
    (campaign) => campaign.campaign_id === search.campaign,
  );

  const updateFilters = (next: Partial<CampaignFilters>) =>
    navigate({
      to: ".",
      replace: true,
      resetScroll: false,
      search: (prev) => ({
        ...prev,
        ...(next.status !== undefined && { status: next.status }),
        ...(next.format !== undefined && { format: next.format }),
        ...(next.query !== undefined && { q: next.query }),
      }),
    });

  const selectCampaign = (campaignId: string) =>
    navigate({ to: ".", search: (prev) => ({ ...prev, campaign: campaignId }) });

  const followShortcut = ({ status, section }: KpiShortcut) => {
    if (status === undefined) return jumpToSection(section);
    void updateFilters({ status }).then(() => jumpToSection(section));
  };

  const isFiltered = filters.status !== "all" || filters.format !== "all" || filters.query !== "";

  return (
    <PageShell
      title={PAGE_HEADING}
      asOf={report.as_of}
      simulatedLive={report.simulated_live ?? false}
      note={report.note}
    >
      <PageHeader />
      <CampaignWorkspaceLink />
      <SectionNav unavailable={visibleCampaigns[0] ? [] : ["priority"]} />

      <div id={sectionDomId("summary")} tabIndex={-1} className="section-anchor outline-hidden">
        <KpiCards
          report={report}
          activeStatus={filters.status}
          hasPriority={visibleCampaigns[0] !== undefined}
          onShortcut={followShortcut}
        />
      </div>

      {visibleCampaigns[0] && (
        <div id={sectionDomId("priority")} tabIndex={-1} className="section-anchor outline-hidden">
          <FeaturedCampaignCard
            campaign={visibleCampaigns[0]}
            daily={report.daily[visibleCampaigns[0].campaign_id] ?? []}
            asOf={report.as_of}
            onSelect={selectCampaign}
          />
        </div>
      )}

      <section
        id={sectionDomId("campaigns")}
        tabIndex={-1}
        aria-labelledby="campaigns-heading"
        className="section-anchor space-y-3 outline-hidden"
      >
        <div className="grid grid-cols-1 gap-3 lg:flex lg:items-center lg:justify-between">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <div className="flex items-center gap-3">
              <h2 id="campaigns-heading" className="text-sm font-semibold text-foreground">
                Campaigns
              </h2>
              <CampaignExport
                asOf={report.as_of}
                campaigns={visibleCampaigns}
                totalCampaigns={report.campaigns.length}
                filters={filters}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              {visibleCampaigns.length} of {report.campaigns.length} · most urgent first · select a
              row for delivery detail
            </p>
          </div>
          <CampaignFiltersBar filters={filters} formats={formats} onChange={updateFilters} />
        </div>

        <StatusOverview
          summary={report.summary}
          activeStatus={filters.status}
          onSelectStatus={(status) => updateFilters({ status })}
        />

        {visibleCampaigns.length > 0 ? (
          // Table or cards by the page column's width (the sidebar takes space), not the window's.
          <div className="@container">
            <CampaignTable
              campaigns={visibleCampaigns}
              daily={report.daily}
              onSelect={selectCampaign}
              {...(selectedCampaign && { selectedId: selectedCampaign.campaign_id })}
            />
            <CampaignCardList
              campaigns={visibleCampaigns}
              daily={report.daily}
              onSelect={selectCampaign}
              {...(selectedCampaign && { selectedId: selectedCampaign.campaign_id })}
            />
          </div>
        ) : (
          <NoMatchingCampaigns
            {...(isFiltered && {
              onClear: () => updateFilters({ status: "all", format: "all", query: "" }),
            })}
          />
        )}
      </section>

      <div id={sectionDomId("rules")} tabIndex={-1} className="section-anchor outline-hidden">
        <StatusRules thresholds={report.thresholds} />
      </div>
      <DashboardFooter />

      <CampaignDetailPanel
        campaign={selectedCampaign}
        daily={report.daily}
        asOf={report.as_of}
        runRateDays={report.thresholds.run_rate_days}
        onClose={() => navigate({ to: ".", search: (prev) => ({ ...prev, campaign: "" }) })}
      />
    </PageShell>
  );
}
