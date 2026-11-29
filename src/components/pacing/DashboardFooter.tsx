export function DashboardFooter() {
  return (
    <footer className="space-y-1 border-t border-border pt-6 text-sm text-muted-foreground">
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
      <p>All data is synthetic.</p>
    </footer>
  );
}
