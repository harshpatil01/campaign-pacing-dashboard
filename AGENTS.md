<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Data source: the dashboard reads the public pacing.json on GitHub via `pacingReportQuery` in `src/lib/pacing.ts`; no backend, database or auth (user requirement).
- Single owner-approved backend exception: `askCopilot` in `src/lib/copilot.functions.ts` is the app's only server function; it stays stateless (no database, sign-in, storage or logging of question text). Ask the owner before adding any other server code.
- Pacing status, pacing % and projections come precomputed in the JSON; the UI only formats and filters them, so the Python pipeline stays the single source of truth.
- Filters, search text and the open campaign live in the URL search params of `/` (shareable morning links), validated by passing the zod 4 schema straight to validateSearch (Standard Schema); @tanstack/zod-adapter only supports zod 3.
- Status colours are semantic tokens (`--status-*` in `src/styles.css`) mapped per status in `src/components/pacing/status-styles.ts`; add new statuses there.
- Dashboard UI lives in small components under `src/components/pacing/`; pure logic (formatting, filtering, chart series) lives in `src/lib/pacing.ts` with tests in `src/test/pacing.test.ts`.
- Delivery-gap shading uses the chart's plotted line coordinates inside `DeliveryChart`, splitting at crossings and skipping missing actuals; this keeps visual overlays separate from pipeline calculations.
- Entrance-motion hooks honor reduced motion and use page-lifetime replay keys, preventing filters from replaying KPI/sparkline motion; detail charts animate per mount.
- Theme: the dark console is the default; light is opt-in. Dark mode is the `.dark` class on <html>, set before paint by the inline THEME_SCRIPT in `__root.tsx` unless localStorage "theme" is "light", and toggled by `ThemeToggle` (reads it only after hydration to avoid a mismatch).
- Every colour, light and dark, is a token in `src/styles.css` (incl. `--sidebar*`, `--overlay`, `--zebra`); components never use raw colour utilities.
- The brand mark in `BrandMark.tsx` and `public/favicon.svg` share one shape; change both together.
- PDF exports are generated in the browser from a snapshot of visible campaigns via `src/lib/pacing-pdf.ts`; lazy-load the PDF libraries, use embedded fonts and CSS report tokens, and prepare the Blob before the download click to preserve mobile user activation.
- CSV and XLSX exports use `src/lib/pacing-spreadsheet.ts` with the same visible snapshot; preserve pipeline values and row order, escape CSV text against formula injection, and lazy-load ExcelJS for native numeric spreadsheet cells without formulas.
- All export formats use the shared `src/lib/download.ts` ready-Blob delivery helper so file MIME types and mobile share/download behavior stay consistent.
- The `/alerts` page only displays the Python pipeline's sample output (`docs/sample-alert/` on GitHub) via the queries and parsers in `src/lib/alerts.ts`; real alert sending stays in the Python repo and GitHub Actions, so the app stays backend-free (user decision).
- Alerts UI lives in `src/components/alerts/`; both pages share `AppShell` (collapsible `AppSidebar` + compact `AppTopBar`) from `src/components/pacing/`; `SidebarProvider` sits in `__root.tsx` so the collapsed state survives page changes (tablets start collapsed).
- Layout inside the page column uses container queries (`@container`, `@4xl:` etc.), not viewport breakpoints, because the sidebar's width varies.
- Type scale is 12/13/14/16/20/24 (`text-xs`, `text-md` token, `text-sm`, `text-base`, `text-xl`, `text-2xl`); no arbitrary `text-[Npx]` sizes.
- KPI deltas come only from the daily series (`summarizeDailyDelivery`); counts without history get no delta. "Updated today" compares `as_of` with today's UTC date after hydration.
- The shared top bar receives simulated-live metadata from the pacing report; Alerts reads that query non-blockingly so optional badge metadata cannot prevent sample alerts from loading.
- Fetched email HTML renders only through `srcDoc` in an iframe with an empty `sandbox` (no scripts); Teams cards are normalised to a typed tree first and only http(s) `Action.OpenUrl` links render, so remote content can never run code.
- Ops Copilot: the server fetches pacing.json itself (never trusts a client copy) and sends the model a compact one-decimal-percent view; model output must pass `validateModelAnswer` in `src/lib/copilot.ts` (known campaign IDs, percentages only from the data or thresholds), else retry once, then `buildFallbackAnswer` ("Rule-based summary"). Unvalidated model text never reaches the UI.
- Copilot UI lives in `src/components/copilot/`; `CopilotProvider` in `__root.tsx` holds the drawer and conversation (component state only) so it survives tab switches; campaign names shown come from the data, and chips open a campaign via the `/` `campaign` search param.
- Copilot cost limits: 5 questions per browser session (sessionStorage), 300-char questions, last 4 turns of 1,200 chars, ~350 output tokens on a fast low-cost zero-retention gateway model; limits are constants in `src/lib/copilot.ts` with tests in `src/test/copilot.test.ts`.
