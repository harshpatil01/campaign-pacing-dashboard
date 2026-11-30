import { MessageSquareText } from "lucide-react";

import { useCopilot } from "./CopilotProvider";

export function CopilotButton() {
  const copilot = useCopilot();
  if (!copilot) return null;
  return (
    <button
      type="button"
      onClick={copilot.openCopilot}
      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-primary px-2.5 text-md font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary/90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <MessageSquareText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="sm:hidden">Copilot</span>
      <span className="hidden sm:inline">Ask Copilot</span>
    </button>
  );
}
