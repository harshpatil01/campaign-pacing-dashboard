import { z } from "zod";

import { formatDate, formatPercent, type Campaign, type CampaignStatus, type PacingReport } from "./pacing";

// ---------- Limits ----------

export const QUESTION_MAX_CHARS = 300;
export const TURN_MAX_CHARS = 1200;
export const HISTORY_MAX_TURNS = 4;
export const SESSION_QUESTION_LIMIT = 5;
export const ANSWER_MAX_ITEMS = 5;

export const QUICK_PROMPTS = [
  "Generate morning action plan",
  "Which campaigns need budget reallocation today?",
  "At-risk campaigns with fewer than 7 days left",
  "Any video campaigns overpacing?",
] as const;

// ---------- Server function input ----------

export const copilotTurnSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(TURN_MAX_CHARS),
});

export const copilotInputSchema = z.object({
  question: z.string().trim().min(1).max(QUESTION_MAX_CHARS),
  history: z.array(copilotTurnSchema).max(HISTORY_MAX_TURNS),
});

export type CopilotTurn = z.infer<typeof copilotTurnSchema>;
export type CopilotInput = z.infer<typeof copilotInputSchema>;

// ---------- Answer types ----------

export type CopilotCampaignRef = { name: string; status: CampaignStatus };

export type CopilotAnswerItem = { campaign_id: string; diagnosis: string; action: string };

export type CopilotAnswer = {
  /** "ai" passed validation; "rules" is the deterministic fallback built from the data. */
  source: "ai" | "rules";
  as_of: string;
  summary: string;
  items: CopilotAnswerItem[];
  /** Every campaign the answer refers to, with its name and status from the data. */
  campaigns: Record<string, CopilotCampaignRef>;
};

export type CopilotResult = { ok: true; answer: CopilotAnswer } | { ok: false; error: string };

// ---------- Compact data view sent to the model ----------

/** Pipeline ratio -> the exact one-decimal percentage shown in the dashboard ("69.5%"), null stays null. */
function percentText(ratio: number | null): string | null {
  return ratio === null ? null : formatPercent(ratio);
}

export function buildCompactView(report: PacingReport) {
  const { thresholds } = report;
  return {
    as_of: report.as_of,
    thresholds: {
      underpacing_below: percentText(thresholds.underpacing_below),
      overpacing_above: percentText(thresholds.overpacing_above),
      at_risk_projected_below: percentText(thresholds.at_risk_projected_below),
      run_rate_days: thresholds.run_rate_days,
    },
    campaigns: report.campaigns.map((campaign) => ({
      id: campaign.campaign_id,
      name: campaign.campaign_name,
      advertiser: campaign.advertiser,
      format: campaign.format,
      status: campaign.status,
      booked: campaign.booked_impressions,
      delivered: campaign.delivered,
      pacing_pct: percentText(campaign.pacing_pct),
      projected_pct: percentText(campaign.projected_pct),
      run_rate: campaign.run_rate,
      days_remaining: campaign.days_remaining,
      end_date: campaign.end_date,
    })),
  };
}

// ---------- Model output schema ----------

/** Strict JSON schema for the model's structured output (every property required). */
export function buildAnswerJsonSchema(campaignIds: string[]) {
  return {
    type: "object",
    additionalProperties: false,
    required: ["summary", "items"],
    properties: {
      summary: { type: "string", description: "At most 2 short sentences." },
      items: {
        type: "array",
        description: `At most ${ANSWER_MAX_ITEMS} campaigns, most urgent first.`,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["campaign_id", "diagnosis", "action"],
          properties: {
            campaign_id: campaignIds.length > 0 ? { type: "string", enum: campaignIds } : { type: "string" },
            diagnosis: { type: "string" },
            action: { type: "string" },
          },
        },
      },
    },
  };
}

const modelAnswerSchema = z.object({
  summary: z.string().trim().min(1).max(500),
  items: z.array(
    z.object({
      campaign_id: z.string().trim(),
      diagnosis: z.string().trim().min(1).max(400),
      action: z.string().trim().min(1).max(400),
    }),
  ),
});

// ---------- Validation ----------

/** Percent values (to one decimal) the answer may quote: pacing %, projected % and thresholds. */
export function allowedPercentages(report: PacingReport): Set<string> {
  const ratios: number[] = [
    report.thresholds.underpacing_below,
    report.thresholds.overpacing_above,
    report.thresholds.at_risk_projected_below,
  ];
  for (const campaign of report.campaigns) {
    if (campaign.pacing_pct !== null) ratios.push(campaign.pacing_pct);
    ratios.push(campaign.projected_pct);
  }
  return new Set(ratios.map((ratio) => (ratio * 100).toFixed(1)));
}

const PERCENT_PATTERN = /(\d+(?:[.,]\d+)?)\s*(?:%|per\s?cent\b)/gi;

/** Every percentage quoted in the text, normalised to one decimal ("69.5"). */
export function extractPercentages(text: string): string[] {
  return [...text.matchAll(PERCENT_PATTERN)].map((match) =>
    Number((match[1] ?? "").replace(",", ".")).toFixed(1),
  );
}

/** Tokens shaped like a campaign ID (letter + digits, e.g. "C005"). */
const ID_PATTERN = /\b[A-Z]\d{2,}\b/g;

export function extractCampaignIds(text: string): string[] {
  return text.match(ID_PATTERN) ?? [];
}

export type ValidationResult = { ok: true; answer: CopilotAnswer } | { ok: false; reason: string };

function campaignRefs(ids: Iterable<string>, byId: Map<string, Campaign>): Record<string, CopilotCampaignRef> {
  const refs: Record<string, CopilotCampaignRef> = {};
  for (const id of ids) {
    const campaign = byId.get(id);
    if (campaign) refs[id] = { name: campaign.campaign_name, status: campaign.status };
  }
  return refs;
}

/**
 * Checks raw model text against the data. Items for unknown campaigns are dropped; an answer
 * that is not valid JSON, has the wrong shape, quotes a percentage that is not in the data or
 * names an unknown campaign ID in its text fails as a whole.
 */
export function validateModelAnswer(rawText: string, report: PacingReport): ValidationResult {
  let json: unknown;
  try {
    json = JSON.parse(rawText);
  } catch {
    return { ok: false, reason: "not_json" };
  }
  const parsed = modelAnswerSchema.safeParse(json);
  if (!parsed.success) return { ok: false, reason: "wrong_shape" };

  const byId = new Map(report.campaigns.map((campaign) => [campaign.campaign_id, campaign]));
  const seen = new Set<string>();
  const items = parsed.data.items
    .filter((item) => {
      if (!byId.has(item.campaign_id) || seen.has(item.campaign_id)) return false;
      seen.add(item.campaign_id);
      return true;
    })
    .slice(0, ANSWER_MAX_ITEMS);

  const texts = [parsed.data.summary, ...items.flatMap((item) => [item.diagnosis, item.action])];
  const allowed = allowedPercentages(report);
  const badPercent = texts.flatMap(extractPercentages).find((value) => !allowed.has(value));
  if (badPercent !== undefined) return { ok: false, reason: `unknown_percentage:${badPercent}` };

  const mentioned = texts.flatMap(extractCampaignIds);
  const unknownId = mentioned.find((id) => !byId.has(id));
  if (unknownId !== undefined) return { ok: false, reason: `unknown_campaign:${unknownId}` };

  return {
    ok: true,
    answer: {
      source: "ai",
      as_of: report.as_of,
      summary: parsed.data.summary,
      items,
      campaigns: campaignRefs([...items.map((item) => item.campaign_id), ...mentioned], byId),
    },
  };
}

// ---------- Rule-based fallback ----------

const FALLBACK_LEVERS: Partial<Record<CampaignStatus, string>> = {
  "At risk":
    "Raise daily caps and review targeting that is too narrow; if the gap remains, request a flight extension from the planner.",
  Overpacing: "Lower daily or frequency caps, or shift impressions to under-delivering line items.",
};

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** Deterministic answer built only from the data: At risk and Overpacing campaigns, most urgent first. */
export function buildFallbackAnswer(report: PacingReport): CopilotAnswer {
  const flagged = report.campaigns.filter(
    (campaign) => campaign.status === "At risk" || campaign.status === "Overpacing",
  );
  const atRisk = flagged.filter((campaign) => campaign.status === "At risk").length;
  const overpacing = flagged.length - atRisk;
  const asOf = formatDate(report.as_of);

  const summary =
    flagged.length === 0
      ? `No campaigns are at risk or overpacing as of ${asOf}.`
      : `${plural(atRisk, "campaign is", "campaigns are")} at risk and ${plural(overpacing, "is", "are")} overpacing as of ${asOf}.` +
        (flagged.length > ANSWER_MAX_ITEMS ? ` Showing the ${ANSWER_MAX_ITEMS} most urgent.` : "");

  const items = flagged.slice(0, ANSWER_MAX_ITEMS).map((campaign) => ({
    campaign_id: campaign.campaign_id,
    diagnosis: `${campaign.status}: pacing ${formatPercent(campaign.pacing_pct)}, projected ${formatPercent(campaign.projected_pct)} of booked, ${plural(campaign.days_remaining, "day", "days")} left.`,
    action: FALLBACK_LEVERS[campaign.status] ?? "",
  }));

  const byId = new Map(report.campaigns.map((campaign) => [campaign.campaign_id, campaign]));
  return {
    source: "rules",
    as_of: report.as_of,
    summary,
    items,
    campaigns: campaignRefs(
      items.map((item) => item.campaign_id),
      byId,
    ),
  };
}

// ---------- Conversation history ----------

/** Plain-text version of an answer, sent back as an assistant turn for follow-ups. */
export function answerToTurnText(answer: CopilotAnswer): string {
  const lines = [answer.summary, ...answer.items.map((item) => `${item.campaign_id}: ${item.diagnosis} ${item.action}`)];
  return lines.join("\n").slice(0, TURN_MAX_CHARS);
}

/** The most recent turns that fit the server limits. */
export function recentHistory(turns: CopilotTurn[]): CopilotTurn[] {
  return turns
    .slice(-HISTORY_MAX_TURNS)
    .map((turn) => ({ role: turn.role, content: turn.content.trim().slice(0, TURN_MAX_CHARS) }))
    .filter((turn) => turn.content.length > 0);
}

export function questionsLeft(used: number): number {
  return Math.max(0, SESSION_QUESTION_LIMIT - used);
}
