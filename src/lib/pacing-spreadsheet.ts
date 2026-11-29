import type { CampaignReportView } from "./pacing-pdf";

export const CAMPAIGN_COLUMNS = [
  "Report date", "Campaign ID", "Campaign", "Advertiser", "Format", "Status",
  "Start date", "End date", "Booked impressions", "Delivered impressions",
  "Expected impressions to date", "Pacing %", "Daily run rate (impressions)",
  "Projected impressions", "Projected %", "Days elapsed", "Days left",
];

/** Preserve the supplied visible order and all pipeline-computed values. */
export function campaignExportRows(view: CampaignReportView) {
  return view.campaigns.map((campaign) => [
    view.asOf, campaign.campaign_id, campaign.campaign_name, campaign.advertiser,
    campaign.format, campaign.status, campaign.start_date, campaign.end_date,
    campaign.booked_impressions, campaign.delivered, campaign.expected_to_date,
    campaign.pacing_pct, campaign.run_rate, campaign.projected_total,
    campaign.projected_pct, campaign.days_elapsed, campaign.days_remaining,
  ]);
}

function csvCell(value: string | number | null): string {
  if (value === null) return "";
  if (typeof value === "number") return String(value);
  // Neutralize spreadsheet formulas in externally supplied text, before quoting.
  const safe = /^[\s\uFEFF]*[=+@-]/.test(value) || /^[\t\r\n]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function generateCampaignCsv(view: CampaignReportView): Blob {
  const rows = campaignExportRows(view).map((row) => row.map((value, index) =>
    csvCell((index === 11 || index === 14) && typeof value === "number" ? `${(value * 100).toFixed(1)}%` : value),
  ).join(","));
  return new Blob(["\uFEFF", [CAMPAIGN_COLUMNS.map(csvCell).join(","), ...rows].join("\r\n"), "\r\n"], { type: "text/csv;charset=utf-8" });
}

export async function generateCampaignXlsx(view: CampaignReportView): Promise<Blob> {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Pacing Monitor";
  workbook.title = "Campaign delivery";
  const sheet = workbook.addWorksheet("Campaigns");
  sheet.addRow(CAMPAIGN_COLUMNS);
  sheet.addRows(campaignExportRows(view));
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.autoFilter = { from: "A1", to: "Q1" };
  const css = getComputedStyle(document.documentElement);
  const color = (token: string) => {
    const hex = css.getPropertyValue(token).trim();
    if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error("Report colour is unavailable.");
    return `FF${hex.slice(1).toUpperCase()}`;
  };
  const ink = color("--report-ink");
  const paper = color("--report-paper");
  const zebra = color("--report-zebra");
  sheet.columns.forEach((column, index) => { column.width = index === 2 || index === 3 ? 32 : index >= 8 ? 24 : 16; });
  sheet.eachRow((row, rowNumber) => {
    row.height = rowNumber === 1 ? 36 : 23;
    row.eachCell({ includeEmpty: true }, (cell, column) => {
      cell.font = { name: "Arial", size: 10, bold: rowNumber === 1, color: { argb: rowNumber === 1 ? paper : ink } };
      cell.alignment = { vertical: "middle", horizontal: rowNumber > 1 && column >= 9 ? "right" : "left", wrapText: rowNumber === 1 };
      if (rowNumber === 1 || rowNumber % 2 === 0) cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: rowNumber === 1 ? ink : zebra } };
      if (rowNumber > 1 && column >= 9) cell.numFmt = column === 12 || column === 15 ? '0.0%;(0.0%);"-"' : '#,##0;(#,##0);"-"';
    });
  });
  const info = workbook.addWorksheet("Report details");
  info.addRows([
    ["Report", "Campaign Pacing Monitor"], ["As of", view.asOf],
    ["Exported campaigns", view.campaigns.length], ["Total campaigns", view.totalCampaigns],
    ["Status filter", view.filters.status === "all" ? "All statuses" : view.filters.status],
    ["Format filter", view.filters.format === "all" ? "All formats" : view.filters.format],
    ["Search", view.filters.query], ["Data", "All data is synthetic."],
    ["Source", "https://github.com/harshpatil01/campaign-pacing-monitor"],
  ]);
  info.columns = [{ width: 24 }, { width: 75 }];
  info.eachRow((row) => row.eachCell((cell, column) => { cell.font = { name: "Arial", size: 10, bold: column === 1 }; }));
  // No formulas: delivery calculations remain exclusively in the Python pipeline.
  const buffer = await workbook.xlsx.writeBuffer();
  return new Blob([new Uint8Array(buffer)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}