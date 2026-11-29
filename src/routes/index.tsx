import { useMemo, type ReactNode } from "react";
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
import { CampaignPdfExport } from "@/components/pacing/CampaignPdfExport";
import { DashboardFooter } from "@/components/pacing/DashboardFooter";
import { AppTopBar } from "@/components/pacing/AppTopBar";
import { PageHeader } from "@/components/pacing/PageHeader";
import { StatusOverview } from "@/components/pacing/StatusOverview";
import { DashboardError, DashboardSkeleton } from "@/components/pacing/DashboardStates";
import { KpiCards } from "@/components/pacing/KpiCards";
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

const PAGE_TITLE = "Campaign Pacing Monitor";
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
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  pendingMs: 150,
  pendingComponent: PendingPage,
  errorComponent: ErrorPage,
  notFoundComponent: () => <PageShell>Not found.</PageShell>,
  component: Dashboard,
});

function PageShell({ asOf, children }: { asOf?: string; children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <AppTopBar {...(asOf ? { asOf } : {})} />
      <main className="mx-auto max-w-[1400px] space-y-5 px-4 py-5 sm:px-6 sm:py-6">{children}</main>
    </div>
  );
}

function PendingPage() {
  return (
    <PageShell>
      <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">Campaign delivery</h1>
      <DashboardSkeleton />
    </PageShell>
  );
}

function ErrorPage({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <PageShell>
      <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">Campaign delivery</h1>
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

  const filters: CampaignFilters = { status: search.status, format: search.format, query: search.q };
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
      search: (prev) => ({
        ...prev,
        ...(next.status !== undefined && { status: next.status }),
        ...(next.format !== undefined && { format: next.format }),
        ...(next.query !== undefined && { q: next.query }),
      }),
    });

  const selectCampaign = (campaignId: string) =>
    navigate({ to: ".", search: (prev) => ({ ...prev, campaign: campaignId }) });

  const isFiltered = filters.status !== "all" || filters.format !== "all" || filters.query !== "";

  return (
    <PageShell asOf={report.as_of}>
      <PageHeader asOf={report.as_of} />
      <KpiCards report={report} />

      <section aria-labelledby="campaigns-heading" className="space-y-3">
        <div className="grid grid-cols-1 gap-3 lg:flex lg:items-center lg:justify-between">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <div className="flex items-center gap-3">
              <h2 id="campaigns-heading" className="text-sm font-semibold text-foreground">
                Campaigns
              </h2>
              <CampaignPdfExport asOf={report.as_of} campaigns={visibleCampaigns} totalCampaigns={report.campaigns.length} filters={filters} />
            </div>
            <p className="text-xs text-muted-foreground">
              {visibleCampaigns.length} of {report.campaigns.length} · most urgent first · select a row
              for delivery detail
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
          <>
            <CampaignTable campaigns={visibleCampaigns} daily={report.daily} onSelect={selectCampaign} />
            <CampaignCardList campaigns={visibleCampaigns} daily={report.daily} onSelect={selectCampaign} />
          </>
        ) : (
          <div className="rounded-md border border-dashed border-border bg-card px-4 py-10 text-center">
            <p className="text-sm text-muted-foreground">No campaigns match these filters.</p>
            {isFiltered && (
              <button
                type="button"
                onClick={() => updateFilters({ status: "all", format: "all", query: "" })}
                className="mt-3 text-sm font-medium text-primary underline underline-offset-4"
              >
                Clear filters
              </button>
            )}
          </div>
        )}
      </section>

      <StatusRules thresholds={report.thresholds} />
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
