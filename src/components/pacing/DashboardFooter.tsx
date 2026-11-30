export function DashboardFooter() {
  return (
    <footer className="grid grid-cols-1 gap-1 border-t border-border pt-4 text-xs text-muted-foreground sm:flex sm:justify-between">
      <div className="space-y-1">
        <p>
          Pacing logic in Python; dashboard UI built with Lovable.{" "}
          <a
            href="https://github.com/harshpatil01/campaign-pacing-monitor"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-primary underline underline-offset-4 hover:no-underline"
          >
            View on GitHub
          </a>
        </p>
        <p>Copilot answers generated via Lovable AI Gateway and checked against the data.</p>
      </div>
      <p>All data is synthetic.</p>
    </footer>
  );
}
