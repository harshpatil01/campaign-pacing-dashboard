import regularFont from "@/assets/report-sans.ttf.asset.json";
import boldFont from "@/assets/report-sans-bold.ttf.asset.json";
import { formatDate, formatNumber, formatPercent, type Campaign, type CampaignFilters } from "./pacing";

export type CampaignReportView = {
  asOf: string;
  campaigns: Campaign[];
  totalCampaigns: number;
  filters: CampaignFilters;
};

export function buildCampaignReport(view: CampaignReportView) {
  return {
    date: formatDate(view.asOf),
    count: `${view.campaigns.length} of ${view.totalCampaigns} campaigns`,
    filters: `Status: ${view.filters.status === "all" ? "All statuses" : view.filters.status} · Format: ${view.filters.format === "all" ? "All formats" : view.filters.format}${view.filters.query ? ` · Search: ${view.filters.query}` : ""}`,
    booked: view.campaigns.reduce((sum, campaign) => sum + campaign.booked_impressions, 0),
    delivered: view.campaigns.reduce((sum, campaign) => sum + campaign.delivered, 0),
    rows: view.campaigns.map((campaign) => [
      `${campaign.campaign_name}\n${campaign.advertiser} · ${campaign.format}\n${formatDate(campaign.start_date)} – ${formatDate(campaign.end_date)}`,
      campaign.status,
      formatNumber(campaign.booked_impressions),
      formatNumber(campaign.delivered),
      formatPercent(campaign.pacing_pct),
      formatNumber(campaign.projected_total),
      formatPercent(campaign.projected_pct),
      formatNumber(campaign.run_rate),
      String(campaign.days_remaining),
    ]),
  };
}

// Fixed paper palette comes from CSS tokens, independent of the screen's dark mode.
function reportColor(token: string): [number, number, number] {
  const hex = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error("Report colour is unavailable.");
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

async function fontBase64(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Could not load the report font. Please try again.");
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  }
  return btoa(binary);
}

export async function generateCampaignPdf(view: CampaignReportView): Promise<Blob> {
  const [{ jsPDF }, { autoTable }, regular, bold] = await Promise.all([
    import("jspdf"), import("jspdf-autotable"), fontBase64(regularFont.url), fontBase64(boldFont.url),
  ]);
  const report = buildCampaignReport(view);
  const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4", compress: true });
  pdf.addFileToVFS("ReportSans.ttf", regular);
  pdf.addFont("ReportSans.ttf", "ReportSans", "normal");
  pdf.addFileToVFS("ReportSansBold.ttf", bold);
  pdf.addFont("ReportSansBold.ttf", "ReportSans", "bold");
  pdf.setProperties({ title: "Campaign Pacing Monitor — Campaign delivery", subject: `Campaign view as of ${report.date}`, author: "Pacing Monitor" });
  const ink = reportColor("--report-ink");
  const muted = reportColor("--report-muted");
  const paper = reportColor("--report-paper");
  const border = reportColor("--report-border");
  const zebra = reportColor("--report-zebra");
  pdf.setFont("ReportSans", "bold");
  pdf.setFontSize(18);
  pdf.setTextColor(...ink);
  pdf.text("Campaign Pacing Monitor", 12, 17);
  pdf.setFont("ReportSans", "normal");
  pdf.setFontSize(10);
  pdf.text(`Campaign delivery · As of ${report.date}`, 12, 25);
  pdf.setTextColor(...muted);
  pdf.setFontSize(8);
  pdf.text(`${report.count} · All data is synthetic.`, 12, 32);
  const filterLines = pdf.splitTextToSize(report.filters, 273) as string[];
  pdf.text(filterLines, 12, 38);
  const summaryY = 43 + (filterLines.length - 1) * 4;
  pdf.setTextColor(...ink);
  pdf.text(`View totals    Booked: ${formatNumber(report.booked)}    Delivered: ${formatNumber(report.delivered)}`, 12, summaryY);
  autoTable(pdf, {
    startY: summaryY + 5,
    margin: { top: 18, bottom: 18, left: 12, right: 12 },
    head: [["Campaign / flight", "Status", "Booked", "Delivered", "Pacing %", "Projected imps", "Projected %", "Daily run rate", "Days left"]],
    body: report.rows,
    theme: "grid",
    styles: { font: "ReportSans", fontStyle: "normal", fontSize: 7, cellPadding: 2.2, textColor: ink, lineColor: border, lineWidth: 0.15, overflow: "linebreak", valign: "middle" },
    headStyles: { fontStyle: "bold", fillColor: ink, textColor: paper },
    alternateRowStyles: { fillColor: zebra },
    columnStyles: {
      0: { cellWidth: 76 }, 1: { cellWidth: 24 },
      2: { halign: "right", cellWidth: 26 }, 3: { halign: "right", cellWidth: 26 },
      4: { halign: "right", cellWidth: 19 }, 5: { halign: "right", cellWidth: 29 },
      6: { halign: "right", cellWidth: 23 }, 7: { halign: "right", cellWidth: 27 },
      8: { halign: "right", cellWidth: 23 },
    },
    rowPageBreak: "avoid",
    showHead: "everyPage",
  });
  const pages = pdf.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    pdf.setPage(page);
    pdf.setFont("ReportSans", "normal");
    pdf.setFontSize(7);
    pdf.setTextColor(...muted);
    if (page > 1) pdf.text(`Campaign delivery · As of ${report.date}`, 12, 11);
    pdf.text("Pacing logic in Python; dashboard UI built with Lovable.", 12, 198);
    pdf.textWithLink("GitHub · All data is synthetic.", 12, 202, { url: "https://github.com/harshpatil01/campaign-pacing-monitor" });
    pdf.text(`${page} / ${pages}`, 285, 202, { align: "right" });
  }
  return pdf.output("blob");
}

/** Called synchronously from the ready-file button, preserving mobile user activation. */
export async function deliverCampaignPdf(blob: Blob, filename: string): Promise<void> {
  const file = new File([blob], filename, { type: "application/pdf" });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}