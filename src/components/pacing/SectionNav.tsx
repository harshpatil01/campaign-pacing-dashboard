import { useEffect, useRef, useState } from "react";

export const SECTIONS = [
  { id: "priority", label: "Priority" },
  { id: "summary", label: "Summary" },
  { id: "campaigns", label: "Campaigns" },
  { id: "rules", label: "Status rules" },
] as const;

export type SectionId = (typeof SECTIONS)[number]["id"];

export function sectionDomId(id: SectionId): string {
  return `section-${id}`;
}

const JUMP_EVENT = "pacing:section-jump";
/** How long a jump's target stays marked before the scroll position takes over again. */
const JUMP_HOLD_MS = 900;

/** Scroll a dashboard section into view and move keyboard focus to it. */
export function jumpToSection(id: SectionId) {
  const element = document.getElementById(sectionDomId(id));
  if (!element) return;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  element.focus({ preventScroll: true });
  window.dispatchEvent(new CustomEvent<SectionId>(JUMP_EVENT, { detail: id }));
}

/** Sticky in-page navigation; the current section follows the scroll position. */
export function SectionNav({ unavailable = [] }: { unavailable?: SectionId[] }) {
  const navRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState<SectionId>(unavailable.includes("priority") ? "summary" : "priority");

  useEffect(() => {
    let frame = 0;
    let holdUntil = 0;
    const update = () => {
      frame = 0;
      if (performance.now() < holdUntil) return;
      const offset = (navRef.current?.getBoundingClientRect().bottom ?? 0) + 24;
      let current: SectionId = document.getElementById(sectionDomId("priority")) ? "priority" : "summary";
      let last: SectionId = "summary";
      for (const { id } of SECTIONS) {
        const element = document.getElementById(sectionDomId(id));
        if (!element) continue;
        last = id;
        if (element.getBoundingClientRect().top <= offset) current = id;
      }
      const page = document.documentElement;
      const atBottom =
        window.scrollY > 0 && window.innerHeight + window.scrollY >= page.scrollHeight - 2;
      setActive(atBottom ? last : current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onJump = (event: Event) => {
      holdUntil = performance.now() + JUMP_HOLD_MS;
      setActive((event as CustomEvent<SectionId>).detail);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener(JUMP_EVENT, onJump);
    update();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener(JUMP_EVENT, onJump);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <nav
      ref={navRef}
      aria-label="Sections"
      className="sticky top-(--topbar-h) z-10 -mx-4 overflow-x-auto bg-background px-4 py-2 sm:-mx-6 sm:px-6"
    >
      <ul className="inline-flex gap-0.5 rounded-md border border-border bg-muted p-0.5">
        {SECTIONS.map(({ id, label }) => (
          <li key={id}>
            <button
              type="button"
              disabled={unavailable.includes(id)}
              aria-current={active === id ? "location" : undefined}
              onClick={() => jumpToSection(id)}
              className="h-7 whitespace-nowrap rounded px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 aria-[current=location]:bg-card aria-[current=location]:text-foreground aria-[current=location]:shadow-xs"
            >
              {label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
