import { useEffect, useState } from "react";

const campaigns = [
  { name: "Nordline Mobility", format: "In-stream video", booked: 1200000, start: 600000, rate: 1280 },
  { name: "Arbor Home", format: "Display", booked: 850000, start: 498000, rate: 950 },
  { name: "Vela Travel", format: "Connected TV", booked: 980000, start: 638000, rate: 1100 },
  { name: "Solace Audio", format: "Digital audio", booked: 500000, start: 331000, rate: 610 },
] as const;
const focus = campaigns[0];
const format = new Intl.NumberFormat("en-GB").format;
const plan = 1500;
const clock = (step: number) => {
  const minutes = 540 + step * 5;
  return String(Math.floor(minutes / 60)).padStart(2, "0") + ":" + String(minutes % 60).padStart(2, "0");
};

// Repeatable sample intervals keep the chart, event history and totals in sync.
function batch(step: number, index: number, rate: number) {
  const phase = step + index * 3;
  return Math.round(rate * (1 + 0.21 * Math.sin(phase * 1.7) + 0.12 * Math.cos(phase * 0.7)));
}

const frames = Array.from({ length: 91 }, (_, step) =>
  campaigns.map((campaign, index) => {
    let total = campaign.start;
    for (let i = 1; i <= step; i++) total += batch(i, index, campaign.rate);
    return { ...campaign, total, latest: batch(step, index, campaign.rate) };
  }),
);
const control = "rounded-md border bg-background px-3 py-1.5 text-xs font-medium hover:bg-muted";
const label = "text-xs text-muted-foreground";

export function DeliverySimulation() {
  const [step, setStep] = useState(0);
  const [reduced, setReduced] = useState(true);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReduced(media.matches);
      setRunning(!media.matches);
    };
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  const advance = () => setStep(value => (value + 1) % frames.length);
  useEffect(() => {
    if (!running || reduced) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) advance();
    }, 3000);
    return () => window.clearInterval(timer);
  }, [running, reduced]);

  const rows = frames[step]!;
  const { total, latest } = rows[0]!;
  const expected = 774000 + step * plan;
  const variance = (latest / plan - 1) * 100;
  const y = (v: number) => 212 - (v - 500) * 0.12;
  const points = Array.from({ length: 13 }, (_, i) =>
    [48 + 42 * i, y(batch(step - 12 + i, 0, focus.rate))].join(","),
  ).join(" L ");

  return (
    <section aria-label="Campaign delivery simulation" className="@container space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <span aria-hidden className={running ? "size-2 rounded-full bg-primary motion-safe:animate-pulse" : "size-2 rounded-full bg-muted-foreground"} />
          Delivery simulation · {clock(step)}
        </h2>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={control} onClick={() => reduced ? advance() : setRunning(!running)}>
            {reduced ? "Next interval" : running ? "Pause simulation" : "Resume simulation"}
          </button>
          <button type="button" className={control} onClick={() => setStep(0)}>Reset</button>
          <a href="#daily-report" onClick={() => setRunning(false)} className={control}>Daily report ↓</a>
        </div>
      </div>
      <p className={label}>Fictional campaigns · Five simulated minutes per {reduced ? "step" : "three seconds"}. The scenario repeats after 16:30. Exports and Copilot use the separate daily report.</p>
      <div className="grid overflow-hidden rounded-lg border bg-card @3xl:grid-cols-[minmax(240px,1fr)_2fr]">
        <div className="space-y-4 border-b p-5 @3xl:border-r @3xl:border-b-0">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="uppercase tracking-widest text-muted-foreground">Priority campaign</span>
            <span className="text-status-under">Underpacing</span>
          </div>
          <div><h3 className="text-xl font-semibold">{focus.name}</h3>
            <p className={label}>Winter Awareness · {focus.format}</p></div>
          <div><p className={label}>Delivered impressions</p>
            <strong className="text-3xl font-semibold tabular-nums">{format(total)}</strong>
            <p className="text-xs text-primary">+{format(latest)} in the last five minutes</p>
          </div>
          <div>
            <div className="flex justify-between text-xs"><span>Booking progress</span><span>{(100 * total / focus.booked).toFixed(2)}%</span></div>
            <div className="relative my-2 h-2 overflow-hidden rounded bg-muted">
              <div className="h-full bg-primary motion-safe:transition-[width] motion-safe:duration-1000" style={{width: total / focus.booked * 100 + "%"}} />
              <span className="absolute inset-y-0 w-0.5 bg-foreground" style={{left: expected / focus.booked * 100 + "%"}} />
            </div>
            <p className={label}>{format(focus.booked)} booked · Marker shows plan</p>
          </div>
          <div className="flex justify-between border-t pt-3 text-sm">Pacing vs plan <b className="text-status-under">{(100 * total / expected).toFixed(1)}%</b></div>
        </div>
        <div className="min-w-0 p-5">
          <h3 className="font-semibold">Delivery against plan</h3>
          <p className={label}>Impressions per five minutes · Last hour</p>
          <svg viewBox="0 0 570 250" className="my-2 w-full" role="img" aria-label={"Latest interval " + latest + " impressions against a plan of 1,500"}>
            {[500,1000,1500,2000].map(v => (
              <g key={v}>
                <text x="40" y={y(v)+4} textAnchor="end" fontSize="12" fill="var(--muted-foreground)">{format(v)}</text>
                <line x1="48" x2="552" y1={y(v)} y2={y(v)} stroke={v === plan ? "var(--muted-foreground)" : "var(--border)"} strokeDasharray="5 5" />
              </g>
            ))}
            <path className="motion-safe:transition-[d] motion-safe:duration-1000" d={"M48,212 L" + points + " L552,212 Z"} fill="var(--primary)" opacity=".10" />
            <path className="motion-safe:transition-[d] motion-safe:duration-1000" d={"M" + points} fill="none" stroke="var(--primary)" strokeWidth="3" strokeLinejoin="round" />
            <circle cx="552" cy={y(latest)} r="6" fill="var(--primary)" className="motion-safe:transition-[cy] motion-safe:duration-1000" />
            {[0,3,6,9,12].map(i => <text key={i} x={48+i*42} y="237" textAnchor="middle" fontSize="12" fill="var(--muted-foreground)">{clock(step-12+i)}</text>)}
          </svg>
          <div className="flex flex-wrap justify-between gap-2 border-t pt-3 text-sm">
            <span>Delivered <b className="text-primary">{format(latest)}</b></span>
            <span>Plan <b>1,500</b></span>
            <span>Variance <b>{variance > 0 ? "+" : ""}{variance.toFixed(1)}%</b></span>
          </div>
        </div>
      </div>
      <div className="grid gap-3 @3xl:grid-cols-[1.4fr_1fr]">
        <div className="rounded-lg border bg-card p-4">
          <h3 className="mb-3 text-sm font-semibold">Campaign delivery</h3>
          {rows.map(row => (
            <div key={row.name} className="mb-3 text-xs">
              <div className="flex flex-wrap justify-between gap-1"><span>{row.name}</span><span>{format(row.total)} / {format(row.booked)}</span></div>
              <div className="mt-1 h-1 rounded bg-muted"><div className="h-full rounded bg-primary motion-safe:transition-[width] motion-safe:duration-1000" style={{width: 100 * row.total / row.booked + "%"}} /></div>
            </div>
          ))}
        </div>
        <div className="rounded-lg border bg-card p-4">
          <h3 className="mb-2 text-sm font-semibold">Delivery activity · Highlights</h3>
          {[0,1,2,3].map(offset => {
            const tick = step - offset;
            const index = (tick + 4) % 4;
            const item = campaigns[index]!;
            return <div key={tick} className="flex flex-wrap justify-between gap-1 border-t py-2 text-xs">
              <span><span className="mr-2 text-muted-foreground">{clock(tick)}</span>{item.name}</span>
              <span className="text-primary">+{format(batch(tick,index,item.rate))}</span>
            </div>;
          })}
        </div>
      </div>
    </section>
  );
}
