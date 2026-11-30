# Campaign Pacing Dashboard

The web front end for [campaign-pacing-monitor](https://github.com/harshpatil01/campaign-pacing-monitor). It shows ad operations teams which campaigns will miss their booked impressions and which are delivering too fast.

**Live dashboard:** https://campaign-pacing-monitor.lovable.app

Pacing logic in Python; dashboard UI built with Lovable; Copilot answers via the Lovable AI Gateway, checked against the data. All data is synthetic.

## How it fits together

```
Delivery data (CSV) -> Python pacing engine -> pacing.json + Excel report
                                                  |-> this dashboard
                                                  |-> alert job (GitHub Actions) -> email / Teams / Slack
```

- The Python repo calculates pacing, projected delivery and status, and publishes `web_data/pacing.json`.
- This dashboard fetches that JSON from GitHub when the page loads. It has no database or sign-in; the only server code is the stateless Copilot function.
- The Alerts page shows the sample email digest and Teams card that the Python alert job produces.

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
```

## Data

Every campaign, advertiser and number is synthetic. Nothing comes from a real company.
