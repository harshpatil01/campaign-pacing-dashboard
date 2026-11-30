import { describe, expect, it } from "vitest";

import {
  buildCompactView,
  buildFallbackAnswer,
  copilotInputSchema,
  recentHistory,
  validateModelAnswer,
} from "@/lib/copilot";
import type { Campaign, PacingReport } from "@/lib/pacing";

function campaign(overrides: Partial<Campaign>): Campaign {
  return {
    campaign_id: "C001",
    campaign_name: "2026Q4_Harbor_Display",
    advertiser: "Harbor",
    format: "Display",
    start_date: "2026-11-01",
    end_date: "2026-12-20",
    booked_impressions: 1_000_000,
    delivered: 400_000,
    expected_to_date: 400_000,
    pacing_pct: 1.0063,
    run_rate: 20_000,
    projected_total: 1_011_800,
    projected_pct: 1.0118,
    days_elapsed: 20,
    days_remaining: 10,
    status: "On track",
    ...overrides,
  };
}

const report: PacingReport = {
  as_of: "2026-11-30",
  note: "",
  thresholds: { underpacing_below: 0.95, overpacing_above: 1.1, at_risk_projected_below: 0.9, run_rate_days: 7 },
  summary: { campaigns: 4, need_attention: 2, by_status: {} },
  campaigns: [
    campaign({ campaign_id: "C005", campaign_name: "2026Q4_Brightwater_CTV", status: "At risk", pacing_pct: 0.6947, projected_pct: 0.5043, days_remaining: 12 }),
    campaign({ campaign_id: "C007", campaign_name: "2026Q4_Vela_Video", status: "Overpacing", pacing_pct: 1.3064, projected_pct: 1.3274, days_remaining: 8 }),
    campaign({ campaign_id: "C001" }),
    campaign({ campaign_id: "C010", campaign_name: "2026Q4_Lumen_CTV", status: "Not started", pacing_pct: null, projected_pct: 0 }),
  ],
  daily: {},
};

const answer = (value: unknown) => JSON.stringify(value);

describe("validateModelAnswer", () => {
  it("passes a valid answer and takes campaign names from the data", () => {
    const result = validateModelAnswer(
      answer({
        summary: "C005 is at risk at 50.4% projected; C007 is above the 110% threshold.",
        items: [{ campaign_id: "C005", diagnosis: "Pacing 69.5%, projected 50.4%.", action: "Raise daily caps." }],
      }),
      report,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.answer.source).toBe("ai");
    expect(result.answer.items).toHaveLength(1);
    expect(result.answer.campaigns["C005"]?.name).toBe("2026Q4_Brightwater_CTV");
    expect(result.answer.campaigns["C007"]?.name).toBe("2026Q4_Vela_Video");
  });

  it("drops items for campaigns that are not in the data", () => {
    const result = validateModelAnswer(
      answer({
        summary: "Two campaigns need attention.",
        items: [
          { campaign_id: "C999", diagnosis: "Invented.", action: "Lower caps." },
          { campaign_id: "C007", diagnosis: "Pacing 130.6%.", action: "Lower daily caps." },
        ],
      }),
      report,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.answer.items.map((item) => item.campaign_id)).toEqual(["C007"]);
    expect(result.answer.campaigns["C999"]).toBeUndefined();
  });

  it("rejects a percentage that is not in the data or thresholds", () => {
    const result = validateModelAnswer(
      answer({
        summary: "C005 is projected at 52.0%.",
        items: [{ campaign_id: "C005", diagnosis: "Pacing 69.5%.", action: "Raise daily caps." }],
      }),
      report,
    );
    expect(result).toEqual({ ok: false, reason: "unknown_percentage:52.0" });
  });

  it("rejects a percentage rounded differently from the data", () => {
    const result = validateModelAnswer(
      answer({ summary: "C005 is pacing at 69%.", items: [] }),
      report,
    );
    expect(result.ok).toBe(false);
  });

  it("rejects text that names an unknown campaign ID", () => {
    const result = validateModelAnswer(answer({ summary: "C123 needs attention.", items: [] }), report);
    expect(result).toEqual({ ok: false, reason: "unknown_campaign:C123" });
  });

  it("rejects text that is not JSON or has the wrong shape", () => {
    expect(validateModelAnswer("Here is your plan: ...", report)).toEqual({ ok: false, reason: "not_json" });
    expect(validateModelAnswer(answer({ summary: "Hi" }), report)).toEqual({ ok: false, reason: "wrong_shape" });
  });
});

describe("buildFallbackAnswer", () => {
  it("lists At risk and Overpacing campaigns with their pacing and projected %", () => {
    const fallback = buildFallbackAnswer(report);
    expect(fallback.source).toBe("rules");
    expect(fallback.items.map((item) => item.campaign_id)).toEqual(["C005", "C007"]);
    expect(fallback.items[0]?.diagnosis).toContain("pacing 69.5%");
    expect(fallback.items[0]?.diagnosis).toContain("projected 50.4%");
    expect(fallback.items[0]?.action).toMatch(/daily caps/);
    expect(fallback.items[1]?.action).toMatch(/Lower daily or frequency caps/);
    expect(fallback.summary).toBe("1 campaign is at risk and 1 is overpacing as of 30 Nov 2026.");
    expect(fallback.campaigns["C007"]?.name).toBe("2026Q4_Vela_Video");
  });

  it("passes its own validation rules", () => {
    const fallback = buildFallbackAnswer(report);
    const result = validateModelAnswer(answer({ summary: fallback.summary, items: fallback.items }), report);
    expect(result.ok).toBe(true);
  });

  it("says so when nothing is flagged", () => {
    const calm = { ...report, campaigns: report.campaigns.filter((c) => c.status === "On track") };
    expect(buildFallbackAnswer(calm)).toMatchObject({ items: [], summary: "No campaigns are at risk or overpacing as of 30 Nov 2026." });
  });
});

describe("copilot input limits", () => {
  const turn = (content: string) => ({ role: "user" as const, content });

  it("accepts a 300-character question and four 1,200-character turns", () => {
    const input = { question: "q".repeat(300), history: Array.from({ length: 4 }, () => turn("t".repeat(1200))) };
    expect(copilotInputSchema.safeParse(input).success).toBe(true);
  });

  it("trims the question before checking its length", () => {
    const parsed = copilotInputSchema.parse({ question: `  ${"q".repeat(300)}  `, history: [] });
    expect(parsed.question).toHaveLength(300);
  });

  it("rejects an empty or 301-character question", () => {
    expect(copilotInputSchema.safeParse({ question: "   ", history: [] }).success).toBe(false);
    expect(copilotInputSchema.safeParse({ question: "q".repeat(301), history: [] }).success).toBe(false);
  });

  it("rejects more than 4 turns or a turn over 1,200 characters", () => {
    const five = Array.from({ length: 5 }, () => turn("t"));
    expect(copilotInputSchema.safeParse({ question: "q", history: five }).success).toBe(false);
    expect(copilotInputSchema.safeParse({ question: "q", history: [turn("t".repeat(1201))] }).success).toBe(false);
  });

  it("client history keeps the last 4 turns within the limits", () => {
    const history = recentHistory(Array.from({ length: 6 }, (_, i) => turn(`${i}`.repeat(1500))));
    expect(history).toHaveLength(4);
    expect(history[0]?.content.startsWith("2")).toBe(true);
    expect(copilotInputSchema.safeParse({ question: "q", history }).success).toBe(true);
  });
});

describe("buildCompactView", () => {
  it("sends one-decimal percentages and no daily series", () => {
    const view = buildCompactView(report);
    expect(view.thresholds.overpacing_above).toBe("110.0%");
    expect(view.campaigns[0]).toMatchObject({ id: "C005", pacing_pct: "69.5%", projected_pct: "50.4%" });
    expect(view.campaigns[3]?.pacing_pct).toBeNull();
    expect(view).not.toHaveProperty("daily");
  });
});
