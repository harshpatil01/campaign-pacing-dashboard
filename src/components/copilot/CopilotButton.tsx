import { MessageSquareText } from "lucide-react";

import { useCopilot } from "./CopilotProvider";

export function CopilotButton() {
  const copilot = useCopilot();
  if (!copilot) return null;
  return (
    <button
      type="button"
      onClick={copilot.openCopilot}
      className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded border border-topbar-border px-2 text-xs font-medium text-topbar-foreground transition-colors hover:bg-topbar-border/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-topbar-muted"
    >
      <MessageSquareText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="sm:hidden">Copilot</span>
      <span className="hidden sm:inline">Ask Copilot</span>
    </button>
  );
}
