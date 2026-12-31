# Campaign Pacing Monitor

**Campaign Delivery & Pacing Analysis**

This dashboard is the web front end for [campaign-pacing-monitor](https://github.com/harshpatil01/campaign-pacing-monitor). It shows ad operations teams which campaigns will miss their booked impressions and which are delivering too fast.

**Live dashboard:** https://campaign-pacing-monitor.lovable.app

Pacing logic in Python; dashboard UI built with Lovable; Copilot answers via the Lovable AI Gateway, checked against the data. The demo uses synthetic data.

## My Campaigns

Open **My Campaigns** from the dashboard. This separate, AI-assisted JavaScript workspace runs in the browser without the Python feed or Copilot. Try either fictional report or choose a UTF-8 CSV up to 2 MB.

1. Check the delimiter, column mapping, date format and last complete reporting day (inclusive). Use a campaign ID or unique name, flight start and end, full booked impressions and delivered impressions.
2. Choose one total per campaign or one daily increment per campaign per day. Daily files need a date and every elapsed flight day, including zeros. Combine placements first. Running totals in daily files will overstate delivery. Convert them to daily increments before importing.
3. Build the morning action list. Review stalled and short campaigns first, then test inventory limits, add notes and export the handoff before leaving the page.

**Try it in the summary sample.** North Bay Video needs 500,000 impressions over 10 days. At 45,000 per day, the gap is 50,000. Adding two days brings the required rate down to 41,667 per day.

**Assumptions.** The workspace projects from the lifetime average for summaries or the most recent seven available flight days for daily data. Two consecutive zero days flag a stall on an active unfinished campaign. A forecast below goal flags risk and one above 110% flags overpacing. These rules are independent of the Python demo. Capacity is a scenario assumption. The planner makes no booking changes and assumes every remaining calendar day is available.

**Data handling.** The workspace keeps imports, plans and notes in page memory. Clear the session or leave the page to discard them. Downloaded files remain on your device. Use only data you have permission to process.

## How the demo fits together

```
Delivery data (CSV) -> Python pacing engine -> pacing.json + Excel report
                                                  |-> this dashboard
                                                  |-> alert job (GitHub Actions) -> email / Teams / Slack
```

- The Python repo calculates pacing, projected delivery and status, and publishes `web_data/pacing.json`.
- This dashboard fetches that JSON from GitHub when the page loads. It has no database or sign-in; the only server code is the stateless Copilot function.
- The Alerts page uses the same synthetic report as the dashboard. It lists at-risk campaigns first, then other pacing exceptions. Open a campaign for details or copy an email, Teams or Slack draft. The page sends no messages. Review marks stay in the current browser tab for that report date when session storage is available.
- The separate Python alert job and its sample outputs are documented in the [monitor repository](https://github.com/harshpatil01/campaign-pacing-monitor#pacing-alerts).

## What it does

- KPI cards and a status overview (At risk, Underpacing, Overpacing, On track, Not started, Ended)
- Campaign table, most urgent first, with status and format filters and a search box
- Detail panel per campaign: cumulative delivery against the even-delivery target and the projected end point
- Export of the filtered view to CSV, PDF or Excel
- "How the status is decided" section that explains the rules
- Ops Copilot drawer: ask about today's data ("Generate morning action plan") and get flagged campaigns, a diagnosis and realistic ad ops actions
- Light and dark mode, and a layout that works on phones

## Ops Copilot

- Runs on the [Lovable AI Gateway](https://docs.lovable.dev) through one stateless server function (`src/lib/copilot.server.ts`). There is no database, no sign-in, and questions are not stored.
- The server fetches today's `pacing.json` itself and sends the model a compact view of the campaigns.
- Code validates every answer: campaigns must exist in the data, and every percentage must match a pacing %, projected % or threshold. Answers that fail are retried once.
- If validation fails twice, or the AI is unavailable (allowance used up, rate limit, outage), the Copilot shows a rule-based summary built from the data instead.
- Cost controls: short answers (about 350 output tokens) and 5 questions per browser session.

## Tech stack

React, TypeScript, TanStack Start/Router, Tailwind CSS, shadcn/ui, Recharts, jsPDF and ExcelJS, Lovable AI Gateway for the Copilot, with tests in Vitest.

## How it was built

The UI was generated with [Lovable](https://lovable.dev) from prompts I reviewed and refined. The pacing rules, the data pipeline and the alerts live in the Python repo. Changes made in the [Lovable editor](https://lovable.dev/projects/5aff42f5-2ad4-4a72-aa47-5a8024155de9) are committed to this repository, and pushes to `main` sync back into Lovable.

## Run locally

```sh
git clone https://github.com/harshpatil01/campaign-pacing-dashboard.git
cd campaign-pacing-dashboard
npm install
npm run dev
npm test
node --test tests/campaign-import.mjs
```

## Data

All bundled examples are synthetic. No employer reports are included.

## Licence

[MIT](LICENSE)
