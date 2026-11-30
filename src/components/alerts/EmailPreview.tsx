import { PreviewCard } from "./PreviewCard";

export function EmailPreview({ html }: { html: string }) {
  return (
    <PreviewCard label="Email digest">
      {/* sandbox="" blocks scripts, forms and navigation from the fetched HTML. */}
      <iframe
        title="Email digest preview"
        srcDoc={html}
        sandbox=""
        className="block h-[640px] w-full bg-preview-paper"
      />
    </PreviewCard>
  );
}
