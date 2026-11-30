import { describe, expect, it } from "vitest";

import { parseAlertSummary, parseTeamsCard, splitAlertBullet } from "@/lib/alerts";

const SAMPLE = [
  "## Pacing alert 20 Nov 2026: 5 at risk, 1 overpacing",
  "",
  "Summary source: **template**",
  "",
  "- C005 2026Q4_BrightwaterTelecom_CTV: projected to finish at 52.5% of booked. Raise delivery.",
  "- C007 2026Q4_VelaTravel_Video: pacing at 137.4%. Cap daily delivery.",
  "",
  "| Status | Campaign | Pacing |",
  "|---|---|---:|",
  "| At risk | 2026Q4_BrightwaterTelecom_CTV | 72.5% |",
  "- not a real bullet after the table",
].join("\n");

describe("parseAlertSummary", () => {
  it("reads the subject, the summary source and the bullets in order", () => {
    expect(parseAlertSummary(SAMPLE)).toEqual({
      subject: "Pacing alert 20 Nov 2026: 5 at risk, 1 overpacing",
      source: "template",
      bullets: [
        "C005 2026Q4_BrightwaterTelecom_CTV: projected to finish at 52.5% of booked. Raise delivery.",
        "C007 2026Q4_VelaTravel_Video: pacing at 137.4%. Cap daily delivery.",
      ],
    });
  });

  it("ignores the table and anything after it", () => {
    const { bullets } = parseAlertSummary(SAMPLE);
    expect(bullets.some((bullet) => bullet.includes("table"))).toBe(false);
  });

  it("handles Windows line endings and a missing source line", () => {
    const summary = parseAlertSummary("## Subject\r\n- one\r\n- two\r\n");
    expect(summary).toEqual({ subject: "Subject", source: null, bullets: ["one", "two"] });
  });

  it("rejects a file without a subject line", () => {
    expect(() => parseAlertSummary("- just a bullet")).toThrow(/subject/);
  });
});

describe("splitAlertBullet", () => {
  it("separates the campaign from the action", () => {
    expect(splitAlertBullet("C007 VelaTravel_Video: pacing at 137.4%.")).toEqual({
      campaign: "C007 VelaTravel_Video",
      detail: "pacing at 137.4%.",
    });
  });
});

describe("parseTeamsCard", () => {
  it("keeps known elements, skips unknown ones and only links http(s) actions", () => {
    const card = parseTeamsCard({
      attachments: [
        {
          content: {
            body: [
              { type: "TextBlock", text: "Title", weight: "Bolder", size: "Medium" },
              { type: "Image", url: "https://example.com/x.png" },
              { type: "FactSet", facts: [{ title: "C005", value: "At risk" }] },
              { type: "Container", items: [{ type: "TextBlock", text: "Inside", isSubtle: true }] },
            ],
            actions: [
              { type: "Action.OpenUrl", title: "Open dashboard", url: "https://example.com" },
              { type: "Action.OpenUrl", title: "Bad", url: "javascript:alert(1)" },
              { type: "Action.Submit", title: "Submit" },
            ],
          },
        },
      ],
    });
    expect(card.body).toEqual([
      { kind: "text", text: "Title", bold: true, size: "medium", subtle: false },
      { kind: "facts", facts: [{ title: "C005", value: "At risk" }] },
      { kind: "container", items: [{ kind: "text", text: "Inside", bold: false, size: "default", subtle: true }] },
    ]);
    expect(card.actions).toEqual([{ title: "Open dashboard", url: "https://example.com" }]);
  });

  it("rejects a message without a card", () => {
    expect(() => parseTeamsCard({ attachments: [] })).toThrow();
  });
});
