# Dashboard components

- Dashboard exploration state: KPI shortcuts only set the existing `status` search param or jump to a section; section navigation (`SectionNav`), chart day selection and series emphasis are component state, so shareable URLs keep their meaning.
- `DeliveryChart` tooltip and selected-day readout share `DayDetail` and show only plotted values, that day's impressions from the daily series and the delivered-minus-target difference; no percentages are derived in the UI, so pipeline figures stay unique.
- Decorative icon motion uses the `motion-badge` class in `src/styles.css` (runs only under `prefers-reduced-motion: no-preference`); `--topbar-h`, published by `AppTopBar`, positions sticky page controls and `.section-anchor` offsets.
