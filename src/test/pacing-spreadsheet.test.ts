import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import { filterCampaigns, type Campaign } from "@/lib/pacing";
import { campaignExportRows, generateCampaignCsv, generateCampaignXlsx } from "@/lib/pacing-spreadsheet";

const campaign: Campaign = {
  campaign_id: "C1", campaign_name: "Autumn_CTV", advertiser: "Example Media", format: "CTV",
  start_date: "2026-11-01", end_date: "2026-11-30", booked_impressions: 1_000_000,
  delivered: 300_000, expected_to_date: 400_000, pacing_pct: 0.75, run_rate: 30_000,
  projected_total: 480_000, projected_pct: 0.48, days_elapsed: 4, days_remaining: 6, status: "At risk",
};
const filters = { status: "At risk", format: "CTV", query: "Autumn" };
const view = { asOf: "2026-11-20", totalCampaigns: 3, filters, campaigns: [campaign] };

function readBlob(blob: Blob, asText: boolean): Promise<string | ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => { if (reader.result !== null) resolve(reader.result); else reject(new Error("Empty result")); };
    reader.onerror = reject;
    if (asText) reader.readAsText(blob); else reader.readAsArrayBuffer(blob);
  });
}

describe("campaign spreadsheet exports", () => {
  it("exports only matching campaigns in the visible order with unchanged delivery metrics", () => {
    const campaigns = [campaign, { ...campaign, campaign_id: "C2", status: "On track" as const }, { ...campaign, campaign_id: "C3" }];
    const rows = campaignExportRows({ ...view, campaigns: filterCampaigns(campaigns, filters) });
    expect(rows.map((row) => row[1])).toEqual(["C1", "C3"]);
    expect(rows[0]).toEqual(["2026-11-20", "C1", "Autumn_CTV", "Example Media", "CTV", "At risk", "2026-11-01", "2026-11-30", 1_000_000, 300_000, 400_000, 0.75, 30_000, 480_000, 0.48, 4, 6]);
  });

  it("writes CSV percentages to one decimal and null pacing as an empty cell", async () => {
    const blob = generateCampaignCsv({ ...view, campaigns: [{ ...campaign, pacing_pct: null }] });
    const text = await readBlob(blob, true);
    expect(blob.type).toBe("text/csv;charset=utf-8");
    expect(text).toContain('1000000,300000,400000,,30000,480000,"48.0%",4,6');
    expect(await readBlob(generateCampaignCsv(view), true)).toContain('"75.0%"');
  });

  it("escapes CSV commas, quotes and line breaks, and neutralizes formula text", async () => {
    const text = await readBlob(generateCampaignCsv({ ...view, campaigns: [{ ...campaign, campaign_name: 'Autumn, "CTV"\nFlight', advertiser: '=HYPERLINK("bad")' }] }), true);
    expect(text).toContain('"Autumn, ""CTV""\nFlight"');
    expect(text).toContain('"\'=HYPERLINK(""bad"")"');
  });

  it("writes XLSX native numeric metrics, null pacing and report filter metadata without formulas", async () => {
    document.documentElement.style.setProperty("--report-ink", "#1f2a44");
    document.documentElement.style.setProperty("--report-paper", "#ffffff");
    document.documentElement.style.setProperty("--report-zebra", "#f5f6f8");
    const blob = await generateCampaignXlsx({ ...view, campaigns: [campaign, { ...campaign, campaign_id: "C3", pacing_pct: null }] });
    const bytes = await readBlob(blob, false);
    if (typeof bytes === "string") throw new Error("Expected workbook bytes");
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(bytes);
    const sheet = workbook.getWorksheet("Campaigns");
    expect(sheet?.rowCount).toBe(3);
    expect(sheet?.getCell("I2").value).toBe(1_000_000);
    expect(sheet?.getCell("L2").value).toBe(0.75);
    expect(sheet?.getCell("O2").value).toBe(0.48);
    expect(sheet?.getCell("L3").value).toBeNull();
    expect(workbook.getWorksheet("Report details")?.getCell("B2").value).toBe("2026-11-20");
    expect(workbook.getWorksheet("Report details")?.getCell("B5").value).toBe("At risk");
    sheet?.eachRow((row) => row.eachCell((cell) => expect(cell.type).not.toBe(ExcelJS.ValueType.Formula)));
  });
});