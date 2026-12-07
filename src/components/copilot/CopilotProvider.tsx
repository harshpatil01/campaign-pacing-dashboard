import { createContext, useContext, useState, type ReactNode } from "react";

import { CopilotDrawer } from "./CopilotDrawer";

type CopilotContextValue = { openCopilot: () => void; isOpen: boolean };

const CopilotContext = createContext<CopilotContextValue | null>(null);

/** Mounted once around every page so the conversation survives switching tabs (lost on reload). */
export function CopilotProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <CopilotContext.Provider value={{ openCopilot: () => setOpen(true), isOpen: open }}>
      {children}
      <CopilotDrawer open={open} onOpenChange={setOpen} />
    </CopilotContext.Provider>
  );
}

export function useCopilot(): CopilotContextValue | null {
  return useContext(CopilotContext);
}
