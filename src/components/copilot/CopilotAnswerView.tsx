import { Fragment } from "react";

import { StatusPill } from "@/components/pacing/StatusPill";
import { formatDate } from "@/lib/pacing";
import type { CopilotAnswer } from "@/lib/copilot";

type Props = { answer: CopilotAnswer; onOpenCampaign: (campaignId: string) => void };

function CampaignChip({ id, answer, onOpenCampaign }: { id: string; answer: CopilotAnswer; onOpenCampaign: Props["onOpenCampaign"] }) {
  const name = answer.campaigns[id]?.name ?? id;
  return (
    <button
      type="button"
      onClick={() => onOpenCampaign(id)}
      title={`Open ${name}`}
      className="mx-0.5 inline-flex max-w-full items-center rounded border border-border bg-secondary px-1.5 py-px align-baseline text-[11px] font-medium text-secondary-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="truncate">{name}</span>
    </button>
  );
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Text with every campaign ID or data name turned into a chip that opens the campaign. */
function LinkedText({ text, answer, onOpenCampaign }: { text: string } & Props) {
  const byToken = new Map<string, string>();
  for (const [id, ref] of Object.entries(answer.campaigns)) {
    byToken.set(id, id);
    byToken.set(ref.name, id);
  }
  if (byToken.size === 0) return <>{text}</>;
  const tokens = [...byToken.keys()].sort((a, b) => b.length - a.length).map(escapeRegExp);
  const parts = text.split(new RegExp(`\\b(${tokens.join("|")})\\b`, "g"));
  return (
    <>
      {parts.map((part, index) => {
        const id = byToken.get(part);
        return id ? (
          <CampaignChip key={index} id={id} answer={answer} onOpenCampaign={onOpenCampaign} />
        ) : (
          <Fragment key={index}>{part}</Fragment>
        );
      })}
    </>
  );
}

export function CopilotAnswerView({ answer, onOpenCampaign }: Props) {
  const asOf = formatDate(answer.as_of);
  return (
    <div className="space-y-2.5">
      {answer.source === "rules" && (
        <span className="inline-flex rounded border border-border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          Rule-based summary
        </span>
      )}
      <p className="text-sm leading-relaxed text-foreground">
        <LinkedText text={answer.summary} answer={answer} onOpenCampaign={onOpenCampaign} />
      </p>

      {answer.items.length > 0 && (
        <ol className="divide-y divide-border overflow-hidden rounded-md border border-border bg-card">
          {answer.items.map((item) => {
            const ref = answer.campaigns[item.campaign_id];
            return (
              <li key={item.campaign_id} className="space-y-1.5 px-3 py-2.5">
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  {ref && <StatusPill status={ref.status} />}
                  <CampaignChip id={item.campaign_id} answer={answer} onOpenCampaign={onOpenCampaign} />
                </div>
                <p className="text-xs leading-relaxed text-foreground">
                  <span className="font-medium text-muted-foreground">Diagnosis: </span>
                  <LinkedText text={item.diagnosis} answer={answer} onOpenCampaign={onOpenCampaign} />
                </p>
                {item.action && (
                  <p className="text-xs leading-relaxed text-foreground">
                    <span className="font-medium text-muted-foreground">Next step: </span>
                    <LinkedText text={item.action} answer={answer} onOpenCampaign={onOpenCampaign} />
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      )}

      <p className="text-[11px] leading-snug text-muted-foreground">
        {answer.source === "ai"
          ? `Based on today's simulated data (as of ${asOf}). AI-generated; check before acting.`
          : `Based on today's simulated data (as of ${asOf}). Built by rules from the data; check before acting.`}
      </p>
    </div>
  );
}
