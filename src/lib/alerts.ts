import { queryOptions } from "@tanstack/react-query";

const SAMPLE_ALERT_BASE =
  "https://raw.githubusercontent.com/harshpatil01/campaign-pacing-monitor/main/docs/sample-alert";

export const ALERT_SUMMARY_URL = `${SAMPLE_ALERT_BASE}/summary.md`;
export const ALERT_EMAIL_URL = `${SAMPLE_ALERT_BASE}/email.html`;
export const ALERT_TEAMS_CARD_URL = `${SAMPLE_ALERT_BASE}/teams_card.json`;
export const ALERT_CODE_URL = "https://github.com/harshpatil01/campaign-pacing-monitor#pacing-alerts";

// ---------- summary.md ----------

export type AlertSummary = {
  subject: string;
  /** e.g. "template" or "ai"; null when the file has no "Summary source:" line. */
  source: string | null;
  bullets: string[];
};

function stripInlineMarkdown(text: string): string {
  return text.replace(/\*\*|__|`/g, "").trim();
}

/**
 * Reads the pipeline's summary.md: "## <subject>", a "Summary source: ..." line, then "- " bullets.
 * Everything from the first table row ("|") on is ignored.
 */
export function parseAlertSummary(markdown: string): AlertSummary {
  let subject: string | null = null;
  let source: string | null = null;
  const bullets: string[] = [];

  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith("|")) break;
    if (subject === null && line.startsWith("## ")) {
      subject = stripInlineMarkdown(line.slice(3));
    } else if (source === null && /^summary source:/i.test(line)) {
      source = stripInlineMarkdown(line.replace(/^summary source:/i, "")) || null;
    } else if (line.startsWith("- ")) {
      const bullet = stripInlineMarkdown(line.slice(2));
      if (bullet) bullets.push(bullet);
    }
  }

  if (!subject) throw new Error("The sample alert has no subject line.");
  return { subject, source, bullets };
}

/** Splits "C005 Campaign_Name: projected to finish…" into the campaign part and the action. */
export function splitAlertBullet(bullet: string): { campaign: string | null; detail: string } {
  const index = bullet.indexOf(": ");
  if (index <= 0) return { campaign: null, detail: bullet };
  return { campaign: bullet.slice(0, index), detail: bullet.slice(index + 2) };
}

// ---------- teams_card.json (Adaptive Card) ----------

export type CardNode =
  | { kind: "text"; text: string; bold: boolean; size: "small" | "default" | "medium" | "large"; subtle: boolean }
  | { kind: "facts"; facts: { title: string; value: string }[] }
  | { kind: "columns"; columns: CardNode[][] }
  | { kind: "container"; items: CardNode[] };

export type CardAction = { title: string; url: string };

export type TeamsCard = { body: CardNode[]; actions: CardAction[] };

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function textSize(value: unknown): "small" | "default" | "medium" | "large" {
  const size = asString(value).toLowerCase();
  if (size === "small") return "small";
  if (size === "medium") return "medium";
  if (size === "large" || size === "extralarge") return "large";
  return "default";
}

function toCardNodes(elements: unknown): CardNode[] {
  if (!Array.isArray(elements)) return [];
  const nodes: CardNode[] = [];
  for (const element of elements) {
    if (!isRecord(element)) continue;
    const type = element["type"];
    if (type === "TextBlock") {
      const text = asString(element["text"]);
      if (!text) continue;
      nodes.push({
        kind: "text",
        text,
        bold: asString(element["weight"]).toLowerCase() === "bolder",
        size: textSize(element["size"]),
        subtle: element["isSubtle"] === true,
      });
    } else if (type === "FactSet") {
      const facts = (Array.isArray(element["facts"]) ? element["facts"] : [])
        .filter(isRecord)
        .map((fact) => ({ title: asString(fact["title"]), value: asString(fact["value"]) }))
        .filter((fact) => fact.title || fact.value);
      if (facts.length > 0) nodes.push({ kind: "facts", facts });
    } else if (type === "ColumnSet") {
      const columns = (Array.isArray(element["columns"]) ? element["columns"] : [])
        .filter(isRecord)
        .map((column) => toCardNodes(column["items"]));
      if (columns.some((column) => column.length > 0)) nodes.push({ kind: "columns", columns });
    } else if (type === "Container") {
      const items = toCardNodes(element["items"]);
      if (items.length > 0) nodes.push({ kind: "container", items });
    }
    // Other element types (images, inputs, …) are skipped.
  }
  return nodes;
}

function toCardActions(actions: unknown): CardAction[] {
  if (!Array.isArray(actions)) return [];
  return actions.filter(isRecord).flatMap((action) => {
    const url = asString(action["url"]);
    // Only plain web links: never render javascript: or other schemes as clickable.
    if (action["type"] !== "Action.OpenUrl" || !/^https?:\/\//i.test(url)) return [];
    return [{ title: asString(action["title"]) || url, url }];
  });
}

/** Reads attachments[0].content of a Teams message into a small, safe-to-render tree. */
export function parseTeamsCard(message: unknown): TeamsCard {
  const attachments = isRecord(message) ? message["attachments"] : undefined;
  const first: unknown = Array.isArray(attachments) ? attachments[0] : undefined;
  const content = isRecord(first) ? first["content"] : undefined;
  if (!isRecord(content)) throw new Error("The Teams card is not in the expected format.");
  return { body: toCardNodes(content["body"]), actions: toCardActions(content["actions"]) };
}

// ---------- Fetching ----------

async function fetchSampleFile(url: string, label: string): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`The ${label} request failed (HTTP ${response.status}).`);
  return response;
}

const SAMPLE_STALE_TIME = 5 * 60 * 1000;

export const alertSummaryQuery = queryOptions({
  queryKey: ["sample-alert", "summary"],
  queryFn: async () => parseAlertSummary(await (await fetchSampleFile(ALERT_SUMMARY_URL, "alert summary")).text()),
  staleTime: SAMPLE_STALE_TIME,
});

export const alertEmailQuery = queryOptions({
  queryKey: ["sample-alert", "email"],
  queryFn: async () => (await fetchSampleFile(ALERT_EMAIL_URL, "email preview")).text(),
  staleTime: SAMPLE_STALE_TIME,
});

export const alertTeamsCardQuery = queryOptions({
  queryKey: ["sample-alert", "teams-card"],
  queryFn: async () =>
    parseTeamsCard(await (await fetchSampleFile(ALERT_TEAMS_CARD_URL, "Teams card")).json()),
  staleTime: SAMPLE_STALE_TIME,
});
