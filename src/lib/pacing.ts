import { queryOptions } from "@tanstack/react-query";

export const PACING_DATA_URL =
  "https://raw.githubusercontent.com/harshpatil01/campaign-pacing-monitor/main/web_data/pacing.json";

export const STATUSES = [
  "At risk",
  "Underpacing",
  "Overpacing",
  "On track",
  "Not started",
  "Ended",
] as const;

export type CampaignStatus = (typeof STATUSES)[number];

export type Campaign = {
  campaign_id: string;
  campaign_name: string;
  advertiser: string;
  format: string;
  start_date: string;
  end_date: string;
  booked_impressions: number;
  delivered: number;
  expected_to_date: number;
  pacing_pct: number | null;
  run_rate: number;
  projected_total: number;
  projected_pct: number;
  days_elapsed: number;
  days_remaining: number;
  status: CampaignStatus;
};

export type DailyPoint = { date: string; impressions: number; cumulative: number };

export type PacingReport = {
  as_of: string;
  simulated_live?: boolean;
  note: string;
  thresholds: {
    underpacing_below: number;
    overpacing_above: number;
    at_risk_projected_below: number;
    run_rate_days: number;
  };
  summary: {
    campaigns: number;
    need_attention: number;
    by_status: Partial<Record<CampaignStatus, number>>;
  };
  campaigns: Campaign[];
  daily: Record<string, DailyPoint[]>;
};

export function parseSimulatedLive(value: unknown): boolean {
  return value === true;
}

export async function fetchPacingReport(): Promise<PacingReport> {
  const response = await fetch(PACING_DATA_URL);
  if (!response.ok) {
    throw new Error(`The pacing data request failed (HTTP ${response.status}).`);
  }
  const report = (await response.json()) as PacingReport;
  if (!report || !Array.isArray(report.campaigns) || typeof report.as_of !== "string") {
    throw new Error("The pacing data is not in the expected format.");
  }
  return { ...report, simulated_live: parseSimulatedLive(report.simulated_live) };
}

export const pacingReportQuery = queryOptions({
  queryKey: ["pacing-report"],
  queryFn: fetchPacingReport,
  staleTime: 5 * 60 * 1000,
});

// ---------- Formatting ----------

const numberFormat = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 });

export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

/** 0.7247 -> "72.5%"; null -> "–" */
export function formatPercent(ratio: number | null): string {
  if (ratio === null || Number.isNaN(ratio)) return "–";
  return `${(ratio * 100).toFixed(1)}%`;
}

/** "2026-11-20" -> "20 Nov 2026" (read as a calendar date, never shifted by time zone) */
export function formatDate(isoDate: string, withYear = true): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
    timeZone: "UTC",
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

// ---------- Filtering ----------

export type CampaignFilters = { status: string; format: string; query: string };

export function filterCampaigns(campaigns: Campaign[], filters: CampaignFilters): Campaign[] {
  const query = filters.query.trim().toLowerCase();
  return campaigns.filter((campaign) => {
    if (filters.status !== "all" && campaign.status !== filters.status) return false;
    if (filters.format !== "all" && campaign.format !== filters.format) return false;
    if (!query) return true;
    return (
      campaign.campaign_name.toLowerCase().includes(query) ||
      campaign.advertiser.toLowerCase().includes(query)
    );
  });
}

// ---------- Chart series ----------

export type ChartPoint = {
  date: string;
  delivered: number | null;
  target: number;
  projected: number | null;
};

function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function daysBetween(from: string, to: string): number {
  return Math.round(
    (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000,
  );
}

/**
 * One point per flight day:
 * - delivered: cumulative impressions where daily data exists
 * - target: straight line from 0 on the start date to booked on the end date
 * - projected: straight line from the last delivered point to projected_total on the end date
 */
export function buildChartSeries(campaign: Campaign, daily: DailyPoint[]): ChartPoint[] {
  const totalDays = Math.max(daysBetween(campaign.start_date, campaign.end_date), 1);
  const deliveredByDate = new Map(daily.map((point) => [point.date, point.cumulative]));
  const lastPoint = daily.at(-1);
  const projectionDays = lastPoint ? daysBetween(lastPoint.date, campaign.end_date) : 0;
  const hasProjection = lastPoint !== undefined && projectionDays > 0;

  const series: ChartPoint[] = [];
  for (let day = 0; day <= totalDays; day++) {
    const date = addDays(campaign.start_date, day);
    let projected: number | null = null;
    if (hasProjection && date >= lastPoint.date) {
      const progress = daysBetween(lastPoint.date, date) / projectionDays;
      projected = Math.round(
        lastPoint.cumulative + (campaign.projected_total - lastPoint.cumulative) * progress,
      );
    }
    series.push({
      date,
      delivered: deliveredByDate.get(date) ?? null,
      target: Math.round((campaign.booked_impressions * day) / totalDays),
      projected,
    });
  }
  return series;
}

// ---------- Portfolio totals ----------

const INACTIVE_STATUSES: CampaignStatus[] = ["Not started", "Ended"];

export type ActiveDeliveryTotals = {
  activeCampaigns: number;
  booked: number;
  projected: number;
  /** projected ÷ booked; null when nothing is booked */
  projectedPct: number | null;
};

/** Booked and projected impressions summed over live campaigns (not "Not started" or "Ended"). */
export function summarizeActiveDelivery(campaigns: Campaign[]): ActiveDeliveryTotals {
  const active = campaigns.filter((campaign) => !INACTIVE_STATUSES.includes(campaign.status));
  const booked = active.reduce((sum, campaign) => sum + campaign.booked_impressions, 0);
  const projected = active.reduce((sum, campaign) => sum + campaign.projected_total, 0);
  return {
    activeCampaigns: active.length,
    booked,
    projected,
    projectedPct: booked > 0 ? projected / booked : null,
  };
}

// ---------- Day-over-day delivery ----------

export type DailyDeliveryTotals = {
  /** Latest date in the daily series (delivery runs one day behind as_of). */
  date: string;
  impressions: number;
  /** The calendar day before `date`; null when the series has no row for it. */
  previous: { date: string; impressions: number; change: number; changePct: number | null } | null;
};

function previousIsoDay(isoDate: string): string {
  const day = new Date(`${isoDate}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() - 1);
  return day.toISOString().slice(0, 10);
}

/**
 * Impressions delivered on the latest day of the daily series, summed over every campaign,
 * compared with the calendar day before. Returns null when there is no daily data.
 */
export function summarizeDailyDelivery(daily: Record<string, DailyPoint[]>): DailyDeliveryTotals | null {
  const byDate = new Map<string, number>();
  for (const points of Object.values(daily)) {
    for (const point of points) {
      byDate.set(point.date, (byDate.get(point.date) ?? 0) + point.impressions);
    }
  }
  const latest = [...byDate.keys()].sort().at(-1);
  if (latest === undefined) return null;
  const impressions = byDate.get(latest) ?? 0;
  const previousDate = previousIsoDay(latest);
  const previousImpressions = byDate.get(previousDate);
  return {
    date: latest,
    impressions,
    previous:
      previousImpressions === undefined
        ? null
        : {
            date: previousDate,
            impressions: previousImpressions,
            change: impressions - previousImpressions,
            changePct: previousImpressions > 0 ? (impressions - previousImpressions) / previousImpressions : null,
          },
  };
}

// ---------- Report freshness ----------

/** True when the report date (as_of) is today's date in UTC. */
export function isReportFromToday(asOf: string, now: Date): boolean {
  return asOf === now.toISOString().slice(0, 10);
}
