import { useCallback, useEffect, useState } from "react";

import { questionsLeft } from "@/lib/copilot";

const STORAGE_KEY = "copilot-questions-used";

/** Questions used in this browser session (sessionStorage), read after hydration. */
export function useSessionQuota() {
  const [used, setUsed] = useState(0);

  useEffect(() => {
    try {
      const stored = Number(sessionStorage.getItem(STORAGE_KEY) ?? 0);
      if (Number.isFinite(stored) && stored > 0) setUsed(stored);
    } catch {
      // Storage unavailable: the counter still works for this page visit.
    }
  }, []);

  const consume = useCallback(() => {
    setUsed((current) => {
      const next = current + 1;
      try {
        sessionStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        // See above.
      }
      return next;
    });
  }, []);

  return { left: questionsLeft(used), consume };
}
