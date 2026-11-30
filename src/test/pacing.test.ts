import { describe, expect, it } from "vitest";

import {
  buildChartSeries,
  filterCampaigns,
  formatDate,
  formatNumber,
  formatPercent,
  parseSimulatedLive,
  summarizeActiveDelivery,
  summarizeDailyDelivery,
  isReportFromToday,
  type Campaign,
} from "@/lib/pacing";

const baseCampaign: Campaign = {
  campaign_id: "C1",
  campaign_name: "2026Q4_Acme_CTV",
  advertiser: "Acme Corp",
  format: "CTV",
  start_date: "2026-11-01",
  end_date: "2026-11-11",
  booked_impressions: 1_000_000,
  delivered: 300_000,
  expected_to_date: 400_000,
  pacing_pct: 0.75,
  run_rate: 30_000,
  projected_total: 480_000,
  projected_pct: 0.48,
  days_elapsed: 4,
  days_remaining: 6,
  status: "At risk",
};

describe("parseSimulatedLive", () => {
  it("defaults a missing flag to false", () => {
    expect(parseSimulatedLive(undefined)).toBe(false);
  });

  it("preserves explicit true and false flags", () => {
    expect(parseSimulatedLive(true)).toBe(true);
    expect(parseSimulatedLive(false)).toBe(false);
  });
});

describe("formatting", () => {
  it("adds thousands separators to big numbers", () => {
    expect(formatNumber(2951559)).toBe("2,951,559");
  });

  it("shows percentages with one decimal place", () => {
    expect(formatPercent(0.7247)).toBe("72.5%");
    expect(formatPercent(1.3739)).toBe("137.4%");
  });

  it("shows null pacing as a dash", () => {
    expect(formatPercent(null)).toBe("–");
  });

  it("formats the report date as day, short month and year", () => {
    expect(formatDate("2026-11-20")).toBe("20 Nov 2026");
  });
});

describe("filterCampaigns", () => {
  const campaigns: Campaign[] = [
    baseCampaign,
    { ...baseCampaign, campaign_id: "C2", campaign_name: "Q4_Beta_Video", advertiser: "Beta Bank", format: "Video", status: "On track" },
  ];

  it("filters by status and format", () => {
    expect(filterCampaigns(campaigns, { status: "On track", format: "all", query: "" }).map((c) => c.campaign_id)).toEqual(["C2"]);
    expect(filterCampaigns(campaigns, { status: "all", format: "CTV", query: "" }).map((c) => c.campaign_id)).toEqual(["C1"]);
  });

  it("searches campaign name or advertiser, ignoring case", () => {
    expect(filterCampaigns(campaigns, { status: "all", format: "all", query: "beta bank" }).map((c) => c.campaign_id)).toEqual(["C2"]);
    expect(filterCampaigns(campaigns, { status: "all", format: "all", query: "acme_ctv" }).map((c) => c.campaign_id)).toEqual(["C1"]);
  });
});

describe("buildChartSeries", () => {
  const daily = [
    { date: "2026-11-01", impressions: 100_000, cumulative: 100_000 },
    { date: "2026-11-02", impressions: 100_000, cumulative: 200_000 },
    { date: "2026-11-03", impressions: 100_000, cumulative: 300_000 },
  ];
  const series = buildChartSeries(baseCampaign, daily);

  it("draws the target from 0 on the start date to booked on the end date", () => {
    expect(series[0]).toMatchObject({ date: "2026-11-01", target: 0 });
    expect(series.at(-1)).toMatchObject({ date: "2026-11-11", target: 1_000_000 });
  });

  it("projects from the last delivered point to projected_total on the end date", () => {
    expect(series[1]?.projected).toBeNull();
    expect(series[2]).toMatchObject({ date: "2026-11-03", delivered: 300_000, projected: 300_000 });
    expect(series.at(-1)?.projected).toBe(480_000);
  });

  it("draws no projection for a campaign without delivery", () => {
    const notStarted = buildChartSeries({ ...baseCampaign, status: "Not started" }, []);
    expect(notStarted.every((point) => point.projected === null && point.delivered === null)).toBe(true);
  });
});

describe("summarizeActiveDelivery", () => {
  it("sums booked and projected impressions over live campaigns only", () => {
    const totals = summarizeActiveDelivery([
      baseCampaign, // At risk: 1,000,000 booked, 480,000 projected
      { ...baseCampaign, campaign_id: "C2", status: "On track", booked_impressions: 500_000, projected_total: 520_000 },
      { ...baseCampaign, campaign_id: "C3", status: "Not started", booked_impressions: 900_000, projected_total: 0 },
      { ...baseCampaign, campaign_id: "C4", status: "Ended", booked_impressions: 700_000, projected_total: 690_000 },
    ]);
    expect(totals).toEqual({ activeCampaigns: 2, booked: 1_500_000, projected: 1_000_000, projectedPct: 1_000_000 / 1_500_000 });
  });

  it("returns no percentage when nothing is live", () => {
    expect(summarizeActiveDelivery([]).projectedPct).toBeNull();
  });
});

describe("summarizeDailyDelivery", () => {
  it("sums the latest day over all campaigns and compares it with the day before", () => {
    const result = summarizeDailyDelivery({
      C1: [
        { date: "2026-11-28", impressions: 100, cumulative: 100 },
        { date: "2026-11-29", impressions: 150, cumulative: 250 },
      ],
      C2: [
        { date: "2026-11-28", impressions: 100, cumulative: 100 },
        { date: "2026-11-29", impressions: 70, cumulative: 170 },
      ],
    });
    expect(result).toEqual({
      date: "2026-11-29",
      impressions: 220,
      previous: { date: "2026-11-28", impressions: 200, change: 20, changePct: 0.1 },
    });
  });

  it("omits the comparison when the previous calendar day is missing", () => {
    const result = summarizeDailyDelivery({
      C1: [
        { date: "2026-11-26", impressions: 100, cumulative: 100 },
        { date: "2026-11-29", impressions: 150, cumulative: 250 },
      ],
    });
    expect(result?.previous).toBeNull();
  });

  it("returns null when there is no daily data", () => {
    expect(summarizeDailyDelivery({})).toBeNull();
  });
});

describe("isReportFromToday", () => {
  it("matches the report date against today's UTC date", () => {
    expect(isReportFromToday("2026-11-30", new Date("2026-11-30T23:59:00Z"))).toBe(true);
    expect(isReportFromToday("2026-11-29", new Date("2026-11-30T00:01:00Z"))).toBe(false);
  });
});
