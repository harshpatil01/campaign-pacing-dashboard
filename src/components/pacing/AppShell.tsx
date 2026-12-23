import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Upload } from "lucide-react";
import { CopilotButton } from "@/components/copilot/CopilotButton";
import { formatDate } from "@/lib/pacing";
import { ThemeToggle } from "./ThemeToggle";

export function AppShell({ title, asOf, note, children }: {
  title: string;
  asOf?: string;
  simulatedLive?: boolean;
  note?: string;
  children: ReactNode;
}) {
  const alerts = title === "Alerts";
  return (
    <div className="desk">
      <header className="desk-head">
        <div className="desk-wrap desk-bar">
          <Link to="/" className="desk-brand">
            <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
              <rect width="32" height="32" rx="8" fill="var(--primary)" />
              <path d="M8 23V13m8 10V7m8 16v-7" stroke="var(--primary-foreground)" strokeWidth="4" />
            </svg>
            Campaign Pacing Monitor
          </Link>
          <nav aria-label="Main" className="desk-nav">
            <Link to="/" aria-current={!alerts ? "page" : undefined}>Delivery</Link>
            <Link to="/alerts" aria-current={alerts ? "page" : undefined}>Alerts</Link>
            <a href="/my-campaigns.html" aria-label="My Campaigns · Import CSV">
              <Upload size={15} aria-hidden="true" />Import CSV
            </a>
          </nav>
          <div className="desk-tools"><ThemeToggle /><CopilotButton /></div>
        </div>
      </header>
      <main className="desk-wrap desk-body">
        <div className="desk-title">
          <h1>{title}</h1>
          <div className="desk-meta">
            <span title={note}>Synthetic data</span>
            {asOf && <time dateTime={asOf}>Report · {formatDate(asOf)}</time>}
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}
