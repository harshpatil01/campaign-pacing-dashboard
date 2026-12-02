import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { AlertsFlow } from "@/components/alerts/AlertsFlow";
import { EmailPreview } from "@/components/alerts/EmailPreview";
import { HowItRuns } from "@/components/alerts/HowItRuns";
import { TeamsCardPreview } from "@/components/alerts/TeamsCardPreview";
import { TodaysAlert } from "@/components/alerts/TodaysAlert";
import { AppShell } from "@/components/pacing/AppShell";
import { DashboardFooter } from "@/components/pacing/DashboardFooter";
import { DashboardError } from "@/components/pacing/DashboardStates";
import { Skeleton } from "@/components/ui/skeleton";
import { alertEmailQuery, alertSummaryQuery, alertTeamsCardQuery } from "@/lib/alerts";
import { pacingReportQuery } from "@/lib/pacing";

const PAGE_TITLE = "Alerts · Campaign Pacing Monitor — interactive demo";
const PAGE_DESCRIPTION =
  "How the Python pipeline pushes flagged campaigns to the team every morning, with sample email and Teams previews.";

export const Route = createFileRoute("/alerts")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(alertSummaryQuery),
      context.queryClient.ensureQueryData(alertEmailQuery),
      context.queryClient.ensureQueryData(alertTeamsCardQuery),
    ]),
  head: () => ({
    meta: [
      { title: PAGE_TITLE },
      { name: "description", content: PAGE_DESCRIPTION },
      { property: "og:title", content: PAGE_TITLE },
      { property: "og:description", content: PAGE_DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://campaign-pacing-monitor.lovable.app/alerts" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://campaign-pacing-monitor.lovable.app/alerts" }],
  }),
  pendingMs: 150,
  pendingComponent: AlertsPending,
  errorComponent: AlertsErrorPage,
  notFoundComponent: () => <AppShell title="Alerts">Not found.</AppShell>,
  component: AlertsPage,
});

function AlertsIntro() {
  return (
    <div className="min-w-0">
      <p className="max-w-3xl text-sm text-muted-foreground">
        Flagged campaigns are pushed to the team every morning by the Python pipeline, so nobody has
        to open the dashboard to find out something is wrong.
      </p>
    </div>
  );
}

function AlertsPending() {
  return (
    <AppShell title="Alerts">
      <AlertsIntro />
      <AlertsFlow />
      <div role="status" aria-live="polite" className="space-y-3">
        <p className="text-sm text-muted-foreground">Loading the sample alert…</p>
        <Skeleton className="h-40 w-full rounded-md" />
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-[480px] rounded-md" />
          <Skeleton className="h-[480px] rounded-md" />
        </div>
      </div>
    </AppShell>
  );
}

function AlertsErrorPage({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <AppShell title="Alerts">
      <AlertsIntro />
      <AlertsFlow />
      <DashboardError
        title="Couldn't load the sample alert"
        description="The sample alert files could not be fetched from GitHub. Check your connection and try again."
        message={error instanceof Error ? error.message : "Unknown error."}
        onRetry={() => {
          router.invalidate();
          reset();
        }}
      />
    </AppShell>
  );
}

function AlertsPage() {
  const { data: report } = useQuery(pacingReportQuery);
  const { data: summary } = useSuspenseQuery(alertSummaryQuery);
  const { data: emailHtml } = useSuspenseQuery(alertEmailQuery);
  const { data: teamsCard } = useSuspenseQuery(alertTeamsCardQuery);

  return (
    <AppShell
      title="Alerts"
      {...(report ? { asOf: report.as_of } : {})}
      simulatedLive={report?.simulated_live ?? false}
      note={report?.note ?? ""}
    >
      <AlertsIntro />
      <AlertsFlow />
      <TodaysAlert summary={summary} />

      <section aria-labelledby="previews-heading" className="space-y-2">
        <h2 id="previews-heading" className="text-sm font-semibold text-foreground">
          What the team receives
        </h2>
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <EmailPreview html={emailHtml} />
          <TeamsCardPreview card={teamsCard} />
        </div>
      </section>

      <HowItRuns />
      <DashboardFooter />
    </AppShell>
  );
}
