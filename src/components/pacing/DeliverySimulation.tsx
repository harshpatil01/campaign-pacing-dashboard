import { useEffect, useState } from "react";
import { ArrowUpRight, Pause, Play } from "lucide-react";
import { formatDate, formatNumber as num, formatPercent as pct, type Campaign, type DailyPoint } from "@/lib/pacing";
import { StatusPill } from "./StatusPill";

type Props = {
  campaign: Campaign;
  daily: DailyPoint[];
  onSelect: (id: string) => void;
  paused: boolean;
  onCycle: (delta: number) => void;
  multiple: boolean;
  onPause: (value: boolean) => void;
};

const compact = new Intl.NumberFormat("en-GB", { notation: "compact", maximumFractionDigits: 1 });

// Replay only recorded days. The rest of the dashboard stays at the report date.
function FlightReplay({ campaign: c, daily, paused, onPause }: Props) {
  const [reduced, setReduced] = useState(true);
  const [position, setPosition] = useState(0);
  const [visible, setVisible] = useState(true);
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const days = daily.slice(-21);
  const count = days.length;
  const playing = !paused && !reduced && count > 1;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(entries => setVisible(!!entries[0]?.isIntersecting));
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);

  useEffect(() => {
    if (!playing || !visible) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setPosition(i => (i + 1) % count);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [playing, visible, count]);

  const index = Math.min(position, count - 1);
  const point = days[index];
  if (!point) return <div className="flight-chart"><h3>Daily delivery</h3><p>No daily impressions reported yet.</p></div>;

  const plan = c.booked_impressions / Math.max(1, c.days_elapsed + c.days_remaining);
  const max = Math.max(1, plan, ...days.map(d => d.impressions)) * 1.14;
  const y = (v: number) => 100 - 100 * v / max;
  const x = (i: number) => count === 1 ? 50 : i * 100 / (count - 1);
  const path = days.map((d,i) => (i ? "L" : "M") + x(i) + " " + y(d.impressions)).join(" ");
  const gap = Math.round(point.impressions - plan);
  const pick = (i: number) => { setPosition(i); onPause(true); };

  return (
    <div ref={setNode} className="flight-chart">
      <div className="flight-line">
        <h3>Daily delivery <small>Impressions</small></h3>
        {count > 1 && !reduced && (
          <button type="button" className="replay-toggle" onClick={() => onPause(!paused)}>
            {playing ? <Pause size={13} /> : <Play size={13} />}
            {playing ? "Pause replay" : "Play replay"}
          </button>
        )}
      </div>
      <div className="flight-key">
        <span>Delivered</span><span>Daily plan · {num(plan)}</span>
      </div>
      <div className="flight-plot">
        {[0, 0.5, 1].map(f => (
          <div className="flight-grid" key={f} style={{top: y(max*f) + "%"}}><span>{compact.format(max*f)}</span></div>
        ))}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="deliveryWash" x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="var(--primary)" stopOpacity=".35" />
            <stop offset="1" stopColor="var(--primary)" stopOpacity=".02" />
          </linearGradient></defs>
          {count > 1 && <path d={path + " L100 100 L0 100 Z"} fill="url(#deliveryWash)" />}
          <path d={path} opacity=".35" fill="none" stroke="var(--primary)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          <path className="motion-safe:transition-[clip-path] motion-safe:duration-700" style={{clipPath: "inset(-5% " + (100-x(index)) + "% -5% -5%)"}} d={path} fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          <line x1="0" x2="100" y1={y(plan)} y2={y(plan)} stroke="var(--muted-foreground)" strokeDasharray="5 5" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="flight-cursor motion-safe:transition-[left] motion-safe:duration-700" style={{left:x(index)+"%"}}>
          <i className="motion-safe:transition-[top] motion-safe:duration-700" style={{top:y(point.impressions)+"%"}} />
        </div>
        {days.map((d,i) => (i === 0 || i === count-1 || (count > 5 && i === Math.floor(count/2))) &&
          <span key={d.date} className="flight-date" style={{left:x(i)+"%"}}>{formatDate(d.date,false)}</span>
        )}
        <input aria-label="Delivery replay day" aria-valuetext={formatDate(point.date) + ", " + num(point.impressions) + " impressions"}
          type="range" min={0} max={count-1} value={index} onChange={event => pick(event.currentTarget.valueAsNumber)} />
      </div>
      <div className="flight-readout">
        <strong>{formatDate(point.date,false)}</strong>
        <span><b>{num(point.impressions)}</b> delivered</span>
        <span>{gap === 0 ? "On plan" : num(Math.abs(gap)) + (gap < 0 ? " below plan" : " above plan")}</span>
      </div>
    </div>
  );
}

export function DeliverySimulation(props: Props) {
  const {campaign:c, onSelect} = props;
  const gap = c.booked_impressions - c.projected_total;
  const need = Math.ceil(Math.max(0,c.booked_impressions - c.delivered) / Math.max(c.days_remaining,1));
  const finished = c.status === "Ended";
  const upcoming = c.status === "Not started";
  return (
    <article className="flight">
      <div className="flight-brief">
        <div className="flight-line">
          <div className="focus-switch"><span className="flight-label">Campaign focus</span>
            {props.multiple && <>
              <button type="button" aria-label="Previous campaign" onClick={() => props.onCycle(-1)}>‹</button>
              <button type="button" aria-label="Next campaign" onClick={() => props.onCycle(1)}>›</button>
            </>}
          </div>
          <StatusPill status={c.status} />
        </div>
        <h2>{c.advertiser}</h2>
        <p>{c.format} · {formatDate(c.start_date,false)} – {formatDate(c.end_date,false)}</p>
        <div className="flight-impact">
          <strong>{num(upcoming ? c.booked_impressions : finished ? c.delivered : Math.abs(gap))}</strong>
          <span>{upcoming ? "booked impressions" : finished ? "impressions delivered" : gap > 0 ? "impressions short at current pace" : gap < 0 ? "impressions over goal at current pace" : "impressions short of goal"}</span>
        </div>
        <div className="flight-line flight-small"><span>{num(c.delivered)} delivered</span><span>{num(c.booked_impressions)} booked</span></div>
        <div className="flight-progress">
          <div style={{width:Math.min(100, 100*c.delivered/Math.max(c.booked_impressions,1))+"%"}} />
        </div>
        <p>{!finished && !upcoming && need > 0 ? num(need) + " needed per day · " + c.days_remaining + " days left" : "Pacing " + pct(c.pacing_pct)}</p>
        <button type="button" className="flight-action" onClick={() => onSelect(c.campaign_id)}>
          View campaign details <ArrowUpRight size={16} />
        </button>
      </div>
      <FlightReplay {...props} />
    </article>
  );
}
