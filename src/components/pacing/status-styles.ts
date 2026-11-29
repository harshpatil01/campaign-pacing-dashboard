import type { CampaignStatus } from "@/lib/pacing";

type StatusStyle = {
  /** Pill background + text */
  pill: string;
  /** Solid swatch: dots, bars, legend */
  dot: string;
  /** Thin left accent on cards */
  accent: string;
  /** CSS colour for chart lines */
  stroke: string;
};

export const STATUS_STYLES: Record<CampaignStatus, StatusStyle> = {
  "At risk": {
    pill: "bg-status-risk-soft text-status-risk",
    dot: "bg-status-risk",
    accent: "border-l-status-risk",
    stroke: "var(--status-risk)",
  },
  Underpacing: {
    pill: "bg-status-under-soft text-status-under",
    dot: "bg-status-under",
    accent: "border-l-status-under",
    stroke: "var(--status-under)",
  },
  Overpacing: {
    pill: "bg-status-over-soft text-status-over",
    dot: "bg-status-over",
    accent: "border-l-status-over",
    stroke: "var(--status-over)",
  },
  "On track": {
    pill: "bg-status-ok-soft text-status-ok",
    dot: "bg-status-ok",
    accent: "border-l-status-ok",
    stroke: "var(--status-ok)",
  },
  "Not started": {
    pill: "bg-status-neutral-soft text-status-neutral",
    dot: "bg-status-neutral",
    accent: "border-l-status-neutral",
    stroke: "var(--status-neutral)",
  },
  Ended: {
    pill: "bg-status-neutral-soft text-status-neutral",
    dot: "bg-status-neutral",
    accent: "border-l-status-neutral",
    stroke: "var(--status-neutral)",
  },
};
