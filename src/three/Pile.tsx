import { useEffect, useRef } from "react";

type Bit = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  w: number;
  r: number;
  k: string;
  c: string;
  i: string;
};
const MARKS = [
  "{ }",
  "</>",
  ";",
  "#",
  "( )",
  "=>",
  "&&",
  "//",
  "0",
  "1",
  "[ ]",
  "$",
  "!",
  "*",
  "L",
  "K",
];
const COLOURS = [
  ["#dfe83a", "#16181d"],
  ["#f1f3f4", "#16181d"],
  ["#9fb3a7", "#16181d"],
  ["#2b2f38", "#ffffff"],
  ["#7fe3c0", "#16181d"],
  ["#5f8dff", "#ffffff"],
] as const;

/** Code symbols that fall into the contact section and pile up. The mouse pushes them around. */
export function Pile() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv || !window.IntersectionObserver) return;
    const g = cv.getContext("2d");
    if (!g) return;
    const calm = !!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    let [w, h, d] = [0, 0, 1];
    let bits: Bit[] = [];
    const m = { x: -999, y: -999, vx: 0, vy: 0 };
    const fill = () => {
      const s = w < 760 ? 21 : 31;
      const n = Math.min(150, Math.round((w * h * 0.17) / (s * s * 3.6)));
      bits = Array.from({ length: n }, (_, i) => {
        const [c, k] = COLOURS[i % COLOURS.length] as (typeof COLOURS)[number];
        return {
          x: Math.random() * w,
          y: -Math.random() * h * 1.6 - 40,
          vx: (Math.random() - 0.5) * 2,
          vy: 0,
          a: Math.random() * 6,
          w: (Math.random() - 0.5) * 0.1,
          r: s * (0.72 + Math.random() * 0.6),
          k: MARKS[i % MARKS.length] as string,
          c,
          i: k,
        };
      });
    };
    const size = () => {
      const was = w;
      [w, h, d] = [cv.clientWidth, cv.clientHeight, Math.min(devicePixelRatio, 2)];
      cv.width = w * d;
      cv.height = h * d;
      if (Math.abs(was - w) > 40) fill();
    };
    const step = () => {
      for (const b of bits) {
        b.vy += 0.42;
        b.vx *= 0.992;
        b.vy *= 0.992;
        b.x += b.vx;
        b.y += b.vy;
        b.a += b.w;
        b.w *= 0.97;
        const [dx, dy] = [b.x - m.x, b.y - m.y];
        const q = Math.hypot(dx, dy);
        const reach = b.r + 58;
        if (q < reach && q > 0) {
          const f = (reach - q) / reach;
          b.vx += (dx / q) * f * 5 + m.vx * f * 0.25;
          b.vy += (dy / q) * f * 5 + m.vy * f * 0.25;
          b.w += (dx / q) * f * 0.06;
        }
      }
      for (let it = 0; it < 3; it++) {
        for (let i = 0; i < bits.length; i++) {
          const a = bits[i] as Bit;
          for (let j = i + 1; j < bits.length; j++) {
            const b = bits[j] as Bit;
            const dx = b.x - a.x;
            const rr = a.r + b.r;
            if (dx > rr || dx < -rr) continue;
            const dy = b.y - a.y;
            const q = Math.hypot(dx, dy);
            if (q >= rr || q === 0) continue;
            const [nx, ny, o] = [dx / q, dy / q, (rr - q) / 2];
            a.x -= nx * o;
            a.y -= ny * o;
            b.x += nx * o;
            b.y += ny * o;
            const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
            if (v < 0) {
              a.vx += v * nx * 0.62;
              a.vy += v * ny * 0.62;
              b.vx -= v * nx * 0.62;
              b.vy -= v * ny * 0.62;
            }
          }
          if (a.x < a.r) {
            a.x = a.r;
            a.vx = Math.abs(a.vx) * 0.5;
          }
          if (a.x > w - a.r) {
            a.x = w - a.r;
            a.vx = -Math.abs(a.vx) * 0.5;
          }
          if (a.y > h - a.r) {
            a.y = h - a.r;
            a.vy = -Math.abs(a.vy) * 0.25;
            a.vx *= 0.96;
            a.w = a.vx / a.r;
          }
        }
      }
      m.vx *= 0.8;
      m.vy *= 0.8;
    };
    const paint = () => {
      g.setTransform(d, 0, 0, d, 0, 0);
      g.clearRect(0, 0, w, h);
      g.textAlign = "center";
      g.textBaseline = "middle";
      for (const b of bits) {
        if (b.y < -b.r * 2) continue;
        g.save();
        g.translate(b.x, b.y);
        g.rotate(b.a);
        g.fillStyle = b.c;
        g.beginPath();
        const s = b.r * 0.92;
        g.roundRect(-s, -s, s * 2, s * 2, s * 0.56);
        g.fill();
        g.fillStyle = b.i;
        g.font = `650 ${b.r * (b.k.length > 1 ? 0.74 : 1.05)}px "Hanken Grotesk Variable", sans-serif`;
        g.fillText(b.k, 0, b.r * 0.06);
        g.restore();
      }
    };
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      step();
      paint();
    };
    const move = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      const [x, y] = [e.clientX - r.left, e.clientY - r.top];
      m.vx = m.x < -900 ? 0 : x - m.x;
      m.vy = m.x < -900 ? 0 : y - m.y;
      m.x = x;
      m.y = y;
    };
    size();
    if (calm) {
      for (let i = 0; i < 500; i++) step();
      paint();
      return;
    }
    const ro = new ResizeObserver(size);
    ro.observe(cv);
    const io = new IntersectionObserver(
      ([e]) => {
        cancelAnimationFrame(raf);
        if (e?.isIntersecting) raf = requestAnimationFrame(loop);
      },
      { threshold: 0.15 },
    );
    io.observe(cv);
    addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      removeEventListener("pointermove", move);
    };
  }, []);
  return <canvas ref={ref} className="pile" aria-hidden />;
}
