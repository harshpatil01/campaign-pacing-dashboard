import { useEffect, useState } from "react";

// Page-lifetime only: filtering or navigating back must not replay first-load motion.
const played = new Set<string>();
const firstLoadEnds = new Map<string, number>();

export function useEntranceMotion(duration: number, key?: string): boolean | null {
  const [active, setActive] = useState<boolean | null>(null);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const alreadyPlayed = key !== undefined && played.has(key);
    let withinFirstLoad = true;
    if (key !== undefined) {
      const group = key.split(":")[0] ?? key;
      const now = performance.now();
      const deadline = firstLoadEnds.get(group) ?? now + duration;
      firstLoadEnds.set(group, deadline);
      withinFirstLoad = now < deadline;
    }
    if (key !== undefined) played.add(key);
    setActive(!preference.matches && !alreadyPlayed && withinFirstLoad);
    const stop = () => setActive(false);
    const onPreferenceChange = () => {
      if (preference.matches) stop();
    };
    preference.addEventListener("change", onPreferenceChange);
    const timer = window.setTimeout(stop, duration);
    return () => {
      window.clearTimeout(timer);
      preference.removeEventListener("change", onPreferenceChange);
    };
  }, [duration, key]);

  return active;
}

export function useCountUp(value: number | null, key: string): number | null {
  const active = useEntranceMotion(750, `kpi:${key}`);
  const [frameValue, setFrameValue] = useState<number | null>(null);

  useEffect(() => {
    if (!active || value === null) return;
    let frame = 0;
    const start = performance.now();
    setFrameValue(0);
    const tick = (now: number) => {
      const progress = Math.min((now - start) / 700, 1);
      setFrameValue(progress === 1 ? value : value * (1 - (1 - progress) ** 3));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, value]);

  return active && frameValue !== null ? frameValue : value;
}