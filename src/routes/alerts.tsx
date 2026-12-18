import { useEffect, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { AppShell } from "@/components/pacing/AppShell";
import { DashboardError } from "@/components/pacing/DashboardStates";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber, formatPercent, pacingReportQuery, type Campaign } from "@/lib/pacing";

const PAGE_TITLE = "Alerts · Campaign Pacing Monitor — interactive demo";
const PAGE_DESCRIPTION = "Review flagged campaigns, check delivery forecasts and copy a team update.";

export const Route = createFileRoute("/alerts")({
  loader: ({ context }) => context.queryClient.ensureQueryData(pacingReportQuery),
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

function AlertsPending() {
  return (
    <AppShell title="Alerts">
      <div role="status" className="space-y-3">
        <p>Checking campaign delivery…</p>
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    </AppShell>
  );
}

function AlertsErrorPage({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <AppShell title="Alerts">
      <DashboardError
        title="Couldn't check delivery"
        description="The campaign report is unavailable. Check your connection and try again."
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
  const { data: report } = useSuspenseQuery(pacingReportQuery);
  const flagged = report.campaigns
    .filter((c) => ["At risk", "Underpacing", "Overpacing"].includes(c.status))
    .sort((a, b) => Number(b.status === "At risk") - Number(a.status === "At risk")
      || a.days_remaining - b.days_remaining || a.projected_pct - b.projected_pct);

  return (
    <AppShell title="Alerts" asOf={report.as_of} simulatedLive={report.simulated_live ?? false}
      note={report.note ?? ""}>
      <section aria-labelledby="attention" className="space-y-3">
        <h2 id="attention" className="text-xl font-semibold tracking-tight">
          {flagged.length === 0 ? "No campaigns need attention" :
            flagged.length === 1 ? "1 campaign needs attention" :
              flagged.length + " campaigns need attention"}
        </h2>
        {flagged.map((campaign) => (
          <AlertRow key={report.as_of + ":" + campaign.campaign_id} campaign={campaign} date={report.as_of} />
        ))}
      </section>
    </AppShell>
  );
}

function AlertRow({ campaign: c, date }: { campaign: Campaign; date: string }) {
  const [feedback, setFeedback] = useState("");
  const [channel, setChannel] = useState("Teams");
  const [reviewed, setReviewed] = useState(false);
  const reviewKey = "demo-alert:" + date + ":" + c.campaign_id;
  useEffect(() => {
    try {
      setReviewed(sessionStorage.getItem(reviewKey) === "yes");
    } catch {
      // Storage is optional in private browsing.
    }
  }, [reviewKey]);

  function markReviewed(value: boolean) {
    setReviewed(value);
    try {
      if (value) sessionStorage.setItem(reviewKey, "yes");
      else sessionStorage.removeItem(reviewKey);
    } catch {
      // The checkbox still works for the current page.
    }
  }

  const gap = Math.round(c.projected_total - c.booked_impressions);
  const forecast = gap === 0 ? "Projected to meet goal" :
    formatNumber(Math.abs(gap)) + " impressions " + (gap < 0 ? "short" : "above goal");
  const days = c.days_remaining + (c.days_remaining === 1 ? " day left" : " days left");
  const action = c.status === "Overpacing" ? "Review delivery caps and frequency." :
    !c.run_rate ? "Check activation, tracking and creative approval." :
    "Check available inventory and targeting.";
  const title = c.advertiser + " · " + c.format;
  const details = forecast + " · " + formatPercent(c.projected_pct) + " projected · " + days;
  const subject = title + " — " + c.status;
  const message = (channel === "Email" ? "Subject: " + subject + "\n\n" : channel === "Slack" ? "*" + subject + "*\n" : subject + "\n") +
    "Demo report · " + date + " · " + c.campaign_id + "\n" + details + "\n" + action;
  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setFeedback("Copied");
    } catch {
      setFeedback("Select the preview and copy it manually.");
    }
  }

  return (
    <article className="min-w-0 rounded-xl border bg-card p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="break-words font-semibold">{title}</h3>
            <span className={c.status === "At risk" ? "text-sm font-semibold text-status-risk" : "text-sm font-semibold"}>
              {c.status}
            </span>
          </div>
          <p className="text-sm tabular-nums">{details}</p>
          <p className="text-sm text-muted-foreground">{action}</p>
        </div>
        <a className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"
          href={"/?campaign=" + encodeURIComponent(c.campaign_id)}>View campaign →</a>
      </div>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-3 border-t pt-3 text-sm">
        <details className="min-w-0 flex-1 basis-44">
          <summary className="cursor-pointer font-medium">Preview team update</summary>
          <div className="mt-3 space-y-2">
            <select aria-label="Message format" className="rounded-md border bg-background p-2"
              value={channel} onChange={(event) => { setChannel(event.target.value); setFeedback(""); }}>
              <option>Teams</option>
              <option>Email</option>
              <option>Slack</option>
            </select>
            <p className="whitespace-pre-wrap break-words rounded-lg bg-muted p-3">{message}</p>
            <button type="button" className="rounded-md border px-3 py-2 font-medium" onClick={copy}>
              Copy message
            </button>
            <span role="status" className="ml-2">{feedback || "Preview only. Nothing is sent."}</span>
          </div>
        </details>
        <label className="flex cursor-pointer items-center gap-2 text-muted-foreground">
          <input type="checkbox" checked={reviewed} onChange={(e) => markReviewed(e.target.checked)} />
          Reviewed
        </label>
      </div>
    </article>
  );
}
