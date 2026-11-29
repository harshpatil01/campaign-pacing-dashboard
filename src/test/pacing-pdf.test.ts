import { describe, expect, it } from "vitest";
import { filterCampaigns, type Campaign } from "@/lib/pacing";
import { buildCampaignReport } from "@/lib/pacing-pdf";

const campaign: Campaign = {
  campaign_id: "C1", campaign_name: "Autumn_CTV", advertiser: "Example Media", format: "CTV",
  start_date: "2026-11-01", end_date: "2026-11-30", booked_impressions: 1_000_000,
  delivered: 300_000, expected_to_date: 400_000, pacing_pct: 0.75, run_rate: 30_000,
  projected_total: 480_000, projected_pct: 0.48, days_elapsed: 4, days_remaining: 6, status: "At risk",
};

describe("campaign PDF report", () => {
  it("exports only the current campaign view, preserving its order and precomputed metrics", () => {
    const campaigns = [campaign, { ...campaign, campaign_id: "C2", campaign_name: "Spring_Video", status: "On track" as const }];
    const filters = { status: "At risk", format: "CTV", query: "Autumn" };
    const report = buildCampaignReport({ asOf: "2026-11-20", totalCampaigns: 2, campaigns: filterCampaigns(campaigns, filters), filters });
    expect(report.rows).toEqual([[
      "Autumn_CTV\nExample Media · CTV\n1 Nov 2026 – 30 Nov 2026", "At risk", "1,000,000", "300,000", "75.0%", "480,000", "48.0%", "30,000", "6",
    ]]);
    expect(report.booked).toBe(1_000_000);
    expect(report.delivered).toBe(300_000);
    expect(campaign.pacing_pct).toBe(0.75);
  });

  it("uses the loaded report date and supports null pacing without recalculating it", () => {
    const report = buildCampaignReport({ asOf: "2026-12-02", totalCampaigns: 1, campaigns: [{ ...campaign, pacing_pct: null }], filters: { status: "all", format: "all", query: "" } });
    expect(report.date).toBe("2 Dec 2026");
    expect(report.rows[0]?.[4]).toBe("–");
  });
});