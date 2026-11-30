import { CalendarClock, ExternalLink, KeyRound, ShieldCheck } from "lucide-react";

import { ALERT_CODE_URL } from "@/lib/alerts";

const STEPS = [
  { icon: ShieldCheck, text: "Dry run by default: writes previews, sends nothing." },
  { icon: KeyRound, text: "Sends only to channels set as GitHub secrets (SMTP, Teams or Slack webhook)." },
  {
    icon: CalendarClock,
    text: "In a real team this would run on a weekday-morning schedule; this demo runs on demand because the data is synthetic and fixed.",
  },
];

export function HowItRuns() {
  return (
    <section aria-labelledby="how-it-runs-heading" className="space-y-2">
      <h2 id="how-it-runs-heading" className="text-sm font-semibold text-foreground">
        How it runs
      </h2>
      <div className="rounded-md border border-border bg-card p-4 shadow-xs">
        <ul className="space-y-2.5 text-sm">
          {STEPS.map(({ icon: Icon, text }) => (
            <li key={text} className="grid grid-cols-[1rem_minmax(0,1fr)] gap-2.5 leading-5">
              <Icon className="mt-0.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <span className="text-foreground">{text}</span>
            </li>
          ))}
        </ul>
        <a
          href={ALERT_CODE_URL}
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          See the alert code on GitHub
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
