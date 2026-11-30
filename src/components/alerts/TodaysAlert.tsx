import { splitAlertBullet, type AlertSummary } from "@/lib/alerts";

export function TodaysAlert({ summary }: { summary: AlertSummary }) {
  return (
    <section aria-labelledby="todays-alert-heading" className="space-y-2">
      <h2 id="todays-alert-heading" className="text-sm font-semibold text-foreground">
        Today's alert
      </h2>
      <div className="rounded-md border border-l-[3px] border-border border-l-status-risk bg-card px-4 py-3.5">
        <div className="grid grid-cols-1 gap-1 sm:flex sm:items-baseline sm:justify-between sm:gap-4">
          <p className="min-w-0 text-[15px] font-semibold leading-6 text-foreground">{summary.subject}</p>
          {summary.source && (
            <p className="shrink-0 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Summary source: {summary.source}
            </p>
          )}
        </div>
        {summary.bullets.length > 0 ? (
          <ul className="mt-3 space-y-2 text-sm">
            {summary.bullets.map((bullet) => {
              const { campaign, detail } = splitAlertBullet(bullet);
              return (
                <li key={bullet} className="grid grid-cols-[0.75rem_minmax(0,1fr)] gap-1.5 leading-5">
                  <span className="mt-2 h-1.5 w-1.5 rounded-full bg-muted-foreground" aria-hidden="true" />
                  <span className="min-w-0 break-words text-muted-foreground">
                    {campaign && <span className="font-medium text-foreground">{campaign}: </span>}
                    {detail}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">No campaigns were flagged.</p>
        )}
      </div>
    </section>
  );
}
