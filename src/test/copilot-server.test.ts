import { beforeEach, describe, expect, it, vi } from "vitest";

import type { PacingReport } from "@/lib/pacing";

const gateway = vi.hoisted(() => {
  class FakeGatewayError {
    constructor(readonly code: string) {}
  }
  const state = { calls: 0, failWith: null as unknown };
  const generateResponse = async () => {
    state.calls += 1;
    throw state.failWith;
  };
  return { state, generateResponse, FakeGatewayError };
});
const { state, FakeGatewayError } = gateway;

vi.mock("@lovable.dev/ai-gateway", () => ({
  generateResponse: gateway.generateResponse,
  GatewayError: gateway.FakeGatewayError,
}));

const report: PacingReport = {
  as_of: "2026-11-30",
  note: "",
  thresholds: { overpacing: 1.1, at_risk_projected: 0.9, underpacing: 0.95 },
  summary: { campaigns: 1, need_attention: 1, by_status: { "At risk": 1 } },
  campaigns: [
    {
      campaign_id: "C005",
      campaign_name: "2026Q4_Test_Display",
      advertiser: "Test",
      format: "Display",
      start_date: "2026-11-01",
      end_date: "2026-12-10",
      booked_impressions: 1_000_000,
      delivered: 300_000,
      expected_to_date: 431_000,
      pacing_pct: 0.695,
      run_rate: 8_000,
      projected_total: 504_000,
      projected_pct: 0.504,
      days_elapsed: 30,
      days_remaining: 10,
      status: "At risk",
    },
  ],
  daily: {},
} as unknown as PacingReport;

vi.mock("@/lib/pacing", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/pacing")>()),
  fetchPacingReport: vi.fn(async () => report),
}));

const { answerQuestion } = await import("@/lib/copilot.server");

describe("answerQuestion when the AI gateway fails", () => {
  beforeEach(() => {
    state.calls = 0;
  });

  it.each(["payment_required", "rate_limited"])(
    "returns the rule-based summary without retrying on %s",
    async (code) => {
      state.failWith = new FakeGatewayError(code);
      const result = await answerQuestion({ question: "Morning plan?", history: [] });
      expect(result.ok).toBe(true);
      expect(result.ok && result.answer.source).toBe("rules");
      expect(state.calls).toBe(1);
    },
  );

  it("retries once on other errors, then returns the rule-based summary", async () => {
    state.failWith = { message: "network down" };
    const result = await answerQuestion({ question: "Morning plan?", history: [] });
    expect(result.ok && result.answer.source).toBe("rules");
    expect(state.calls).toBe(2);
  });
});
