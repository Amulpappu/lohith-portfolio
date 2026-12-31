import { useEffect } from "react";

/** [section, its colour, what fades out before it, what fades in with it] */
const STOPS = [
  ["#about", "#000", "", ""],
  [".deck", "var(--lime)", ".tools", ".deck-hold"],
  ["#achievements", "#000", ".deck-hold", "#achievements"],
  [".end", "var(--ink)", "#achievements", ".end"],
] as const;

/** The whole page has one colour that melts into the next section's colour, so no section ends in a hard edge. */
export function useTones() {
  useEffect(() => {
    const hero = document.querySelector<HTMLElement>(".hero");
    const tone = document.querySelector<HTMLElement>(".tone");
    const find = (q: string) => (q ? document.querySelector<HTMLElement>(q) : null);
    const stops = STOPS.map(([q, colour, out, into]) => ({
      el: find(q),
      colour,
      out: find(out),
      into: find(into),
    }));
    if (!tone) return;
    document.documentElement.classList.add("toned");
    let raf = 0;
    const run = () => {
      raf = 0;
      const vh = innerHeight;
      let colour = "var(--paper)";
      const seen = new Map<HTMLElement, number>();
      const dim = (el: HTMLElement | null, o: number) =>
        el && seen.set(el, (seen.get(el) ?? 1) * o);
      for (const s of stops) {
        if (!s.el) continue;
        const n = Math.min(
          1,
          Math.max(0, (vh * 0.92 - s.el.getBoundingClientRect().top) / (vh * 0.62)),
        );
        // the valley covers the whole page here, so the colour behind it can change at once
        const t = s.out || s.into ? n * n * (3 - 2 * n) : Math.ceil(n);
        if (t === 1) colour = s.colour;
        else if (t > 0)
          colour = `color-mix(in oklab, ${s.colour} ${(t * 100).toFixed(1)}%, ${colour})`;
        dim(s.out, Math.max(0, 1 - t * 1.7));
        dim(s.into, Math.max(0, t * 1.9 - 0.9));
      }
      tone.style.backgroundColor = colour;
      seen.forEach((o, el) => (el.style.opacity = o > 0.995 ? "" : o.toFixed(3)));
      if (hero)
        hero.style.setProperty("--gone", String(Math.min(1, Math.max(0, scrollY / (vh * 0.8)))));
    };
    const ask = () => void (raf ||= requestAnimationFrame(run));
    run();
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", ask);
      removeEventListener("resize", ask);
      document.documentElement.classList.remove("toned");
    };
  }, []);
}
