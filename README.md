# Campaign Pacing Dashboard

The web front end for [campaign-pacing-monitor](https://github.com/harshpatil01/campaign-pacing-monitor). It shows ad operations teams which campaigns will miss their booked impressions and which are delivering too fast.

**Live dashboard:** https://campaign-pacing-monitor.lovable.app

Pacing logic in Python; dashboard UI built with Lovable. All data is synthetic.

## How it fits together

```
Delivery data (CSV) -> Python pacing engine -> pacing.json + Excel report
                                                  |-> this dashboard
                                                  |-> alert job (GitHub Actions) -> email / Teams / Slack
```

- The Python repo calculates pacing, projected delivery and status, and publishes `web_data/pacing.json`.
- This dashboard fetches that JSON from GitHub when the page loads. It has no backend, database or sign-in.
- The Alerts page shows the sample email digest and Teams card that the Python alert job produces.

## What it does

- KPI cards and a status overview (At risk, Underpacing, Overpacing, On track, Not started, Ended)
- Campaign table, most urgent first, with status and format filters and a search box
- Detail panel per campaign: cumulative delivery against the even-delivery target and the projected end point
- Export of the filtered view to CSV, PDF or Excel
- "How the status is decided" section that explains the rules
- Light and dark mode, and a layout that works on phones

## Tech stack

React, TypeScript, TanStack Router, Tailwind CSS, shadcn/ui, Recharts, jsPDF and ExcelJS, with tests in Vitest.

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
