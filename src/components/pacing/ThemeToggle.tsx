import { useState } from "react";
import { useHydrated } from "@tanstack/react-router";
import { Moon, Sun } from "lucide-react";

/** Light is the default; the choice is remembered on this device. */
export function ThemeToggle() {
  const hydrated = useHydrated();
  const [isDarkChoice, setIsDarkChoice] = useState<boolean | null>(null);
  // Before hydration render the light state so server and client markup match.
  const isDark =
    isDarkChoice ?? (hydrated && document.documentElement.classList.contains("dark"));

  const toggle = () => {
    const next = !isDark;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      // Storage can be unavailable (private mode); the toggle still works for this visit.
    }
    setIsDarkChoice(next);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Dark mode"
      aria-pressed={isDark}
      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-topbar-muted transition-colors hover:bg-topbar-border/60 hover:text-topbar-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-topbar-muted"
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
