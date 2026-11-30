import { GatewayError, generateResponse } from "@lovable.dev/ai-gateway";

import {
  buildAnswerJsonSchema,
  buildCompactView,
  buildFallbackAnswer,
  validateModelAnswer,
  type CopilotInput,
  type CopilotResult,
} from "./copilot";
import { fetchPacingReport, type PacingReport } from "./pacing";

// Fast, low-cost model with zero data retention on the Responses surface.
const COPILOT_MODEL = "openai/gpt-6-luna";
const MAX_OUTPUT_TOKENS = 350;

const SYSTEM_PROMPT = `You are an ad operations assistant for a campaign pacing dashboard.
Rules:
- Use only the pacing data provided below. Never invent campaigns, advertisers or numbers.
- Refer to campaigns by their id (for example C005) in all text, never by name.
- Quote percentages exactly as given in the data (one decimal place, e.g. 69.5%). Do not calculate or quote any other percentage.
- If the data cannot answer the question, say so in the summary and return no items.
- Keep it short: summary at most 2 sentences; each diagnosis and action at most 20 words; at most 5 items, most urgent first.
- Choose actions only from these ad operations levers: raise or lower daily caps or frequency caps; shift budget or impressions between line items; reweight line items; request a flight extension from the planner; check creative approval and ad tag or trafficking issues; review targeting that is too narrow. Suggest nothing outside ad operations.
Return JSON matching the schema.`;

function outputText(response: Awaited<ReturnType<typeof callModel>>): string {
  return (response.output ?? [])
    .flatMap((item) => (item.type === "message" ? item.content : []))
    .map((part) => (part.type === "output_text" ? part.text : ""))
    .join("")
    .trim();
}

function callModel(input: CopilotInput, report: PacingReport) {
  const data = JSON.stringify(buildCompactView(report));
  return generateResponse({
    model: COPILOT_MODEL,
    instructions: `${SYSTEM_PROMPT}\n\nPacing data (JSON):\n${data}`,
    input: [
      ...input.history.map((turn) => ({ role: turn.role, content: turn.content })),
      { role: "user" as const, content: input.question },
    ],
    reasoning: { effort: "none" },
    temperature: 0.2,
    max_output_tokens: MAX_OUTPUT_TOKENS,
    text: {
      format: {
        type: "json_schema",
        name: "pacing_answer",
        strict: true,
        schema: buildAnswerJsonSchema(report.campaigns.map((campaign) => campaign.campaign_id)),
      },
    },
  });
}

function gatewayErrorMessage(error: GatewayError): string {
  switch (error.code) {
    case "rate_limited":
      return "The Copilot is busy right now. Wait a minute and try again.";
    case "payment_required":
      return "The Copilot is unavailable because the AI usage allowance has run out.";
    default:
      return "The Copilot couldn't reach the AI service. Try again in a moment.";
  }
}

/**
 * Stateless: fetches today's pacing data itself, asks the model, validates the answer and
 * retries once; after a second failure returns the rule-based summary. Questions are never
 * logged or stored.
 */
export async function answerQuestion(input: CopilotInput): Promise<CopilotResult> {
  let report: PacingReport;
  try {
    report = await fetchPacingReport();
  } catch {
    return { ok: false, error: "Today's pacing data couldn't be loaded. Try again in a moment." };
  }

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const result = validateModelAnswer(outputText(await callModel(input, report)), report);
      if (result.ok) return { ok: true, answer: result.answer };
      console.warn(`[copilot] answer failed validation (attempt ${attempt}): ${result.reason}`);
    } catch (error) {
      if (!(error instanceof GatewayError)) throw error;
      console.warn(`[copilot] gateway error (attempt ${attempt}): ${error.code}`, error.ids ?? {});
      // A failed first call is shown as an error; a failed retry still gets the rule-based answer.
      if (attempt === 1) return { ok: false, error: gatewayErrorMessage(error) };
    }
  }
  return { ok: true, answer: buildFallbackAnswer(report) };
}
