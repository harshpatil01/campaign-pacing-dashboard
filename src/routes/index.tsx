import { DeliverySimulation } from "@/components/pacing/DeliverySimulation";
import { useMemo, useState } from "react";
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
import { StatusOverview } from "@/components/pacing/StatusOverview";
import {
  DashboardError,
  DashboardSkeleton,
  NoMatchingCampaigns,
} from "@/components/pacing/DashboardStates";
import { KpiCards, type KpiShortcut } from "@/components/pacing/KpiCards";
import { jumpToSection, sectionDomId } from "@/components/pacing/SectionNav";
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

const PAGE_TITLE = "Campaign Pacing Monitor · Campaign Delivery & Pacing Analysis";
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
      { name: "twitter:title", content: "Campaign Pacing Monitor" },
      { property: "og:title", content: "Campaign Pacing Monitor" },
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

function PendingPage() {
  return (
    <PageShell title={PAGE_HEADING}>
      <DashboardSkeleton />
    </PageShell>
  );
}

function ErrorPage({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <PageShell title={PAGE_HEADING}>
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
  const [focusId, setFocusId] = useState("");
  const [paused, setPaused] = useState(false);
  const focusIndex = Math.max(0, visibleCampaigns.findIndex(c => c.campaign_id === focusId));
  const focus = visibleCampaigns[focusIndex];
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
      {focus && (
        <div id={sectionDomId("priority")} tabIndex={-1} className="section-anchor outline-hidden">
          <DeliverySimulation
            key={focus.campaign_id}
            campaign={focus}
            daily={report.daily[focus.campaign_id] ?? []}
            onSelect={selectCampaign}
            paused={paused}
            onPause={setPaused}
            multiple={visibleCampaigns.length > 1}
            onCycle={delta => {
              const size = visibleCampaigns.length;
              const next = visibleCampaigns[(focusIndex + size + delta) % size];
              if (next) setFocusId(next.campaign_id);
            }}
          />
        </div>
      )}

      <details className="desk-summary" id={sectionDomId("summary")}>
        <summary>
          <strong>Portfolio totals</strong>
          <span>{report.summary.campaigns} campaigns</span>
          <span>{report.summary.need_attention} need attention</span>
        </summary>
        <KpiCards
          report={report}
          activeStatus={filters.status}
          hasPriority={visibleCampaigns[0] !== undefined}
          onShortcut={followShortcut}
        />
      </details>

      <section
        id={sectionDomId("campaigns")}
        tabIndex={-1}
        aria-labelledby="campaigns-heading"
        className="desk-list section-anchor space-y-3 outline-hidden"
      >
        <div className="grid grid-cols-1 gap-3 lg:flex lg:items-center lg:justify-between">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <div className="flex items-center gap-3">
              <h2 id="campaigns-heading" className="text-xl font-semibold tracking-tight text-foreground">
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
              {visibleCampaigns.length} of {report.campaigns.length} · most urgent first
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
