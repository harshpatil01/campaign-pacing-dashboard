# Dashboard components

- Dashboard exploration state: KPI shortcuts only set the existing `status` search param or jump to a section; section navigation (`SectionNav`), chart day selection and series emphasis are component state, so shareable URLs keep their meaning.
- `DeliveryChart` tooltip and selected-day readout share `DayDetail` and show only plotted values, that day's impressions from the daily series and the delivered-minus-target difference; no percentages are derived in the UI, so pipeline figures stay unique.
- Visual style is a "delivery desk console": dark graphite default theme, one cyan accent, figures in JetBrains Mono via `.tabular-nums`, no icon badges and no decorative pulsing or ripple motion (nothing that looks fake-live); `--topbar-h`, published by `AppTopBar`, positions sticky page controls and `.section-anchor` offsets.
