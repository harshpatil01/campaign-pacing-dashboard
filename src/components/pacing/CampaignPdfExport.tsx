import { useRef, useState } from "react";
import { Download, FileText, LoaderCircle, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatDate } from "@/lib/pacing";
import { deliverCampaignPdf, generateCampaignPdf, type CampaignReportView } from "@/lib/pacing-pdf";

export function CampaignPdfExport(view: CampaignReportView) {
  const [open, setOpen] = useState(false);
  const [snapshot, setSnapshot] = useState<CampaignReportView>(view);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [error, setError] = useState("");
  const request = useRef(0);

  async function prepare(nextView: CampaignReportView) {
    const id = ++request.current;
    setSnapshot(nextView);
    setBlob(null);
    setError("");
    setOpen(true);
    try {
      const result = await generateCampaignPdf(nextView);
      if (id === request.current) setBlob(result);
    } catch {
      if (id === request.current) setError("The PDF could not be prepared. Please try again.");
    }
  }

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => void prepare(view)} disabled={view.campaigns.length === 0}>
        <FileText aria-hidden="true" />Export PDF
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-md rounded-md">
          <DialogHeader>
            <DialogTitle>Campaign delivery report</DialogTitle>
            <DialogDescription>As of {formatDate(snapshot.asOf)} · All data is synthetic.</DialogDescription>
          </DialogHeader>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Campaigns</dt>
            <dd className="text-right tabular-nums">{snapshot.campaigns.length} of {snapshot.totalCampaigns}</dd>
            <dt className="text-muted-foreground">Status</dt>
            <dd className="text-right">{snapshot.filters.status === "all" ? "All statuses" : snapshot.filters.status}</dd>
            <dt className="text-muted-foreground">Format</dt>
            <dd className="text-right">{snapshot.filters.format === "all" ? "All formats" : snapshot.filters.format}</dd>
            {snapshot.filters.query && <><dt className="text-muted-foreground">Search</dt><dd className="break-words text-right">{snapshot.filters.query}</dd></>}
          </dl>
          <div className="min-h-5 text-sm" aria-live="polite">
            {error ? <p role="alert" className="text-destructive">{error}</p> : blob ? (
              <p className="text-muted-foreground">PDF ready · {Math.ceil(blob.size / 1024)} KB</p>
            ) : (
              <p className="flex items-center gap-2 text-muted-foreground"><LoaderCircle className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />Preparing report…</p>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            {error ? (
              <Button onClick={() => void prepare(snapshot)}><RefreshCw aria-hidden="true" />Try again</Button>
            ) : (
              <Button disabled={!blob} onClick={() => {
                if (!blob) return;
                void deliverCampaignPdf(blob, `campaign-pacing-${snapshot.asOf}.pdf`).catch(() => setError("The PDF could not be saved. Please try again."));
              }}><Download aria-hidden="true" />Download PDF</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}