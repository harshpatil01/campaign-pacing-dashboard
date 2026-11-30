# Campaign Pacing Monitor

Build a single-page web dashboard called **Campaign Pacing Monitor** for a digital advertising operations team. It answers one question every morning: which campaigns will miss their booked impressions, and which are delivering too fast?

**Data**
Fetch JSON on page load from:
`https://raw.githubusercontent.com/harshpatil01/campaign-pacing-monitor/main/web_data/pacing.json`

Do not use a backend, database or authentication. Read the report date from `as_of` (do not hard-code it). Keep the code simple and readable, with small components and clear names. The JSON has:
- `as_of` (report date), `note`, `thresholds`
- `summary`: `campaigns`, `need_attention`, `by_status` (counts per status)
- `campaigns`: array of objects with `campaign_id`, `campaign_name`, `advertiser`, `format`, `start_date`, `end_date`, `booked_impressions`, `delivered`, `expected_to_date`, `pacing_pct` (0–1, may be null), `run_rate`, `projected_total`, `projected_pct` (0–1), `days_elapsed`, `days_remaining`, `status`
- `daily`: object keyed by `campaign_id`, each an array of `{date, impressions, cumulative}`

Status values: "At risk", "Underpacing", "Overpacing", "On track", "Not started", "Ended".

**Layout**
1. Header: title, a one-line description, the report date (e.g. "As of 20 Nov 2026", from `as_of`), and a small badge saying "Synthetic data".
2. KPI cards: Total campaigns, Need attention, At risk, On track.
3. Table of campaigns, already sorted most urgent first: Status (coloured pill), Campaign, Advertiser, Format, Booked, Delivered, Pacing %, Projected %, Days left. Add filters for status and format, and a search box for campaign or advertiser. Show null pacing as "–". Format big numbers with thousands separators and percentages with one decimal place.
4. Clicking a row opens a detail panel with a line chart of cumulative delivered impressions over time, a dashed straight line from 0 at the start date to booked impressions at the end date (the even-delivery target), and a dotted line from the last delivered point to `projected_total` at the end date. Show the key numbers next to the chart.
5. Collapsible "How the status is decided" section: Pacing % = delivered ÷ expected to date; Projected % = (delivered + 7-day run rate × days left) ÷ booked; rules in order: Not started, Ended, Overpacing (pacing > 110%), At risk (projected < 90%), Underpacing (pacing < 95%), otherwise On track.
6. Footer: "Pacing logic in Python; dashboard UI built with Lovable." with a link to https://github.com/harshpatil01/campaign-pacing-monitor and a short line "All data is synthetic."

**Style**
Clean, professional, light theme with a dark navy accent (#1F2A44) and muted status colours: At risk soft red, Underpacing amber, Overpacing soft blue, On track soft green, Not started/Ended grey. Use plenty of white space and readable fonts, with no emojis or gradients. It must work well on a laptop and stay readable on a phone. Show a clear loading state, and an error message if the JSON can't be fetched.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://campaign-pacing-monitor.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/5aff42f5-2ad4-4a72-aa47-5a8024155de9).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
