import { ExternalLink } from "lucide-react";

import { cn } from "@/lib/utils";
import type { CardNode, TeamsCard } from "@/lib/alerts";

import { PreviewCard } from "./PreviewCard";

const TEXT_SIZE = {
  small: "text-xs",
  default: "text-[13px]",
  medium: "text-[15px]",
  large: "text-lg",
} as const;

/** Text lines starting with "- " become a bullet list; other lines stay paragraphs. */
function CardText({ node }: { node: Extract<CardNode, { kind: "text" }> }) {
  const groups: { bullets: boolean; lines: string[] }[] = [];
  for (const line of node.text.split("\n")) {
    const isBullet = line.trimStart().startsWith("- ");
    const text = isBullet ? line.trimStart().slice(2) : line;
    const last = groups.at(-1);
    if (last && last.bullets === isBullet) last.lines.push(text);
    else groups.push({ bullets: isBullet, lines: [text] });
  }
  const className = cn(
    "leading-5 break-words",
    TEXT_SIZE[node.size],
    node.bold && "font-semibold",
    node.subtle ? "text-muted-foreground" : "text-foreground",
  );

  return (
    <div className="space-y-1.5">
      {groups.map((group, index) =>
        group.bullets ? (
          <ul key={index} className={cn("list-disc space-y-1.5 pl-5", className)}>
            {group.lines.map((line, lineIndex) => (
              <li key={lineIndex}>{line}</li>
            ))}
          </ul>
        ) : (
          group.lines.filter(Boolean).map((line, lineIndex) => (
            <p key={`${index}-${lineIndex}`} className={className}>
              {line}
            </p>
          ))
        ),
      )}
    </div>
  );
}

function CardNodes({ nodes }: { nodes: CardNode[] }) {
  return (
    <div className="space-y-3">
      {nodes.map((node, index) => {
        if (node.kind === "text") return <CardText key={index} node={node} />;
        if (node.kind === "facts")
          return (
            <dl key={index} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-[13px] leading-5">
              {node.facts.map((fact, factIndex) => (
                <div key={factIndex} className="contents">
                  <dt className="font-semibold text-foreground">{fact.title}</dt>
                  <dd className="min-w-0 break-words text-muted-foreground">{fact.value}</dd>
                </div>
              ))}
            </dl>
          );
        if (node.kind === "columns")
          return (
            <div key={index} className="grid grid-cols-1 gap-3 sm:flex">
              {node.columns.map((column, columnIndex) => (
                <div key={columnIndex} className="min-w-0 sm:flex-1">
                  <CardNodes nodes={column} />
                </div>
              ))}
            </div>
          );
        return <CardNodes key={index} nodes={node.items} />;
      })}
    </div>
  );
}

export function TeamsCardPreview({ card }: { card: TeamsCard }) {
  return (
    <PreviewCard label="Microsoft Teams card">
      <div className="flex-1 bg-muted/50 p-4">
        {/* Generic chat-message header: sender initials, name and time. */}
        <div className="mb-2 flex items-center gap-2">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground" aria-hidden="true">
            PM
          </span>
          <p className="min-w-0 truncate text-xs">
            <span className="font-semibold text-foreground">Pacing Monitor</span>
            <span className="text-muted-foreground"> · Alert bot · 07:00</span>
          </p>
        </div>
        <div className="rounded-md border border-border border-t-[3px] border-t-primary bg-card p-4 shadow-xs">
          <CardNodes nodes={card.body} />
          {card.actions.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
              {card.actions.map((action) => (
                <a
                  key={action.url}
                  href={action.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-input bg-background px-3 py-1.5 text-[13px] font-medium text-foreground transition-colors hover:bg-accent"
                >
                  {action.title}
                  <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </PreviewCard>
  );
}
