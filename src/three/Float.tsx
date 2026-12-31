import { useEffect, useRef } from "react";

const FRAMES = 120;
const src = (i: number) => `/me/float/${String(i).padStart(3, "0")}.webp`;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const FLOAT = 0.3; // the part of the scroll spent floating, before the tunnel starts
const SPLIT = 0.36; // same number as in World.ts: where the tunnel ends and the valley begins
const WORDS = "Curious first. Then I build it.";
const NAME = "LOHITH";

/** A screen grows to fill the page. The character turns with the scroll, falls through a tunnel of data and lands in a night valley. */
export function Float() {
  const box = useRef<HTMLElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const flat = useRef<HTMLCanvasElement>(null);
  const deep = useRef<HTMLCanvasElement>(null);
  const words = useRef<HTMLParagraphElement>(null);
  const land = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLParagraphElement>(null);
  const beside = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const [sec, scr, cv, gl, txt, say, name, side] = [
      box.current,
      screen.current,
      flat.current,
      deep.current,
      words.current,
      land.current,
      title.current,
      beside.current,
    ];
    if (!window.IntersectionObserver) return;
    const g = cv?.getContext("2d");
    if (!sec || !scr || !cv || !gl || !txt || !say || !name || !side || !g) return;
    const calm = !!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const shots: HTMLImageElement[] = [];
    const nearest = (n: number) => {
      for (let k = 0; k < FRAMES; k++) {
        const s = [shots[n - k], shots[n + k]].find((i) => i?.complete && i.naturalWidth);
        if (s) return s;
      }
      return undefined;
    };
    let world: Awaited<ReturnType<typeof import("./World").createWorld>> | undefined;
    let gone = false;
    let raf = 0;
    let at = 0;
    const lean = { x: 0, y: 0, tx: 0, ty: 0 };
    const draw = (t: number) => {
      raf = calm ? 0 : requestAnimationFrame(draw);
      const r = sec.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - innerHeight));
      at = Math.abs(p - at) > 0.2 || calm ? p : at + (p - at) * 0.1;
      // follows the scroll itself, not the smoothed value: nothing of the valley may be left when About is there
      scr.style.opacity = p > 0.94 ? String(1 - clamp((p - 0.94) / 0.05)) : "";
      lean.x += (lean.tx - lean.x) * 0.05;
      lean.y += (lean.ty - lean.y) * 0.05;

      // a tablet lying at an angle; the camera moves in until its screen is the whole page
      const grow = calm ? 1 : clamp((innerHeight * 0.62 - r.top) / (innerHeight * 1.15));
      const e = grow * grow * (3 - 2 * grow);
      const small = innerWidth < 760 ? 0.8 : 0.4;
      const k0 = 1 - e;
      scr.style.transform =
        e < 1
          ? `perspective(1500px) translate3d(${-k0 * (innerWidth < 760 ? 0 : 25)}%, ${k0 * 4}%, 0) rotateX(${k0 * 7}deg) rotateY(${Math.sin(e * Math.PI) * -16}deg) rotateZ(${Math.sin(e * Math.PI) * 7}deg) scale(${small + (1 - small) * e})`
          : "none";
      scr.style.setProperty("--edge", String(k0));
      side.style.opacity = String(clamp(1 - e * 1.7));
      side.style.transform = `translate3d(${e * 40}vw,0,0) rotate(${e * 6}deg)`;

      const f = clamp(at / FLOAT);
      const inWorld = f >= 1 && !!world;
      gl.style.visibility = inWorld ? "visible" : "hidden";
      sec.classList.toggle("float-marks", at > 0.01 && at < 0.93);
      // the words come at you one after another until they are too big to see
      const show = clamp((f - 0.26) / 0.12);
      txt.style.opacity = String(show);
      txt.querySelectorAll<HTMLElement>("span").forEach((w, i, all) => {
        const o = clamp((f - 0.5 - (i / all.length) * 0.14) / 0.26);
        const mid = (i / Math.max(1, all.length - 1) - 0.5) * 2;
        w.style.transform = `translate3d(${mid * o * o * 75}vw, ${(i % 2 ? 1 : -1) * o * o * 34}vh, 0) scale(${1 + o * o * 7})`;
        w.style.opacity = String(1 - clamp((o - 0.75) / 0.25));
      });
      const q = clamp((at - FLOAT) / (1 - FLOAT));
      const v = clamp((q - SPLIT) / (1 - SPLIT)); // inside the valley part
      const letters = name.querySelectorAll<HTMLElement>("span");
      letters.forEach((l, i) => {
        const a = clamp((v - 0.015 - i * 0.012) / 0.07);
        const b = clamp((v - 0.2 - i * 0.008) / 0.1);
        const up = 1 - Math.pow(1 - a, 3);
        l.style.transform = `translate3d(0, ${(1 - up) * 115 + b * b * 130}%, 0) skewY(${(1 - up) * 24}deg) rotate(${(1 - up) * 14}deg)`;
      });
      name.style.visibility = inWorld && v > 0.01 && v < 0.33 ? "visible" : "hidden";
      say.style.visibility = v > 0.34 ? "visible" : "hidden";
      say.querySelectorAll<HTMLElement>("b").forEach((l, i) => {
        const a = clamp((v - 0.37 - i * 0.018) / 0.09);
        const b = clamp((v - 0.86) / 0.13);
        l.style.transform = `translate3d(${-b * b * 60}vw, ${Math.pow(1 - a, 3) * 110}%, 0)`;
        l.style.opacity = String(a * (1 - b));
      });
      if (inWorld) return world?.render(q);

      // his limbs keep drifting even when nobody scrolls
      const idle = calm ? 0 : (Math.sin(t / 2600) + Math.sin(t / 1700) * 0.4) * 9;
      const img = nearest(Math.max(0, Math.min(FRAMES - 1, Math.round(10 + f * 58 + idle))));
      if (!img) return;
      const [w, h] = [cv.clientWidth, cv.clientHeight];
      const d = Math.min(devicePixelRatio, 1.75);
      if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) {
        cv.width = Math.round(w * d);
        cv.height = Math.round(h * d);
      }
      g.setTransform(d, 0, 0, d, 0, 0);
      g.imageSmoothingQuality = "high";
      g.fillStyle = "#000";
      g.fillRect(0, 0, w, h);
      // the edge of a planet below him, which drops away as the camera moves in
      const drop = clamp((e - 0.55) / 0.45) * h * 0.75;
      if (drop < h * 0.7) {
        const R = w * 1.7;
        const [ox, oy] = [w * 0.42 - lean.x * 14, h * 0.76 + R + drop - lean.y * 8];
        const sky = g.createRadialGradient(ox, oy, R * 0.93, ox, oy, R * 1.085);
        for (const [o, c] of [
          [0, "#02110f"],
          [0.3, "#0b4a43"],
          [0.44, "#2aa58c"],
          [0.475, "#e6ffd9"],
          [0.52, "rgba(150,240,190,.55)"],
          [0.68, "rgba(40,150,130,.16)"],
          [1, "rgba(0,0,0,0)"],
        ] as [number, string][])
          sky.addColorStop(o, c);
        g.fillStyle = sky;
        g.fillRect(0, 0, w, h);
      }
      // light bending at the rim of the lens
      const rim = 0.2 * clamp(f * 4) * (1 - clamp((f - 0.85) / 0.15) * 0.4);
      const ring = g.createRadialGradient(w / 2, h / 2, h * 0.4, w / 2, h / 2, h * 0.68);
      for (const [o, c] of [
        [0, "0,0,0,0"],
        [0.5, `70,190,170,${rim * 0.35}`],
        [0.64, `223,232,58,${rim * 0.75}`],
        [0.74, `255,140,90,${rim * 0.5}`],
        [0.86, `95,120,255,${rim * 0.6}`],
        [1, "0,0,0,0"],
      ] as [number, string][])
        ring.addColorStop(o, `rgba(${c})`);
      g.fillStyle = ring;
      g.fillRect(0, 0, w, h);
      // big and close at first, then he drifts far away, slowly rolling over
      const away = clamp((f - 0.42) / 0.58);
      const near = innerWidth < 760 ? 1.05 : 1.42;
      const k =
        (h / img.naturalHeight) *
        (near * (1 - e) * 0.72 + near * e) *
        Math.pow(0.17, away * away * (3 - 2 * away));
      const lift = h * 0.2 * (1 - away) * (near > 1.2 ? 1 : 0);
      g.translate(
        w / 2 + lean.x * 26 * (1 - away * 0.6),
        h / 2 + lift + lean.y * 16 + (calm ? 0 : Math.sin(t / 1500) * h * 0.014 * (1 - away * 0.7)),
      );
      g.rotate((calm ? 0 : Math.sin(t / 2300) * 0.03) + lean.x * 0.05 + away * away * 1.1);
      g.drawImage(
        img,
        (-img.naturalWidth * k) / 2,
        (-img.naturalHeight * k) / 2,
        img.naturalWidth * k,
        img.naturalHeight * k,
      );
    };
    const tilt = (ev: PointerEvent) => {
      lean.tx = (ev.clientX / innerWidth) * 2 - 1;
      lean.ty = (ev.clientY / innerHeight) * 2 - 1;
    };
    addEventListener("pointermove", tilt, { passive: true });
    const io = new IntersectionObserver(
      ([e]) => {
        cancelAnimationFrame(raf);
        if (!e?.isIntersecting) return;
        // every 8th frame first, so something good shows quickly, then the rest
        if (!shots.length) {
          for (const step of [8, 1])
            for (let i = 0; i < FRAMES; i += step)
              if (!shots[i]) {
                const im = new Image();
                im.decoding = "async";
                im.src = src(i);
                shots[i] = im;
              }
          import("./World")
            .then((m) => m.createWorld(gl, nearest, calm))
            .then((w) => {
              if (gone) return w.stop();
              world = w;
              if (calm) draw(0);
            })
            .catch(() => sec.classList.add("float-short")); // no 3D here: stop after the floating part
        }
        world?.wake();
        raf = requestAnimationFrame(draw);
      },
      { rootMargin: "60% 0px" },
    );
    io.observe(sec);
    const onScroll = () => draw(0);
    if (calm) addEventListener("scroll", onScroll, { passive: true });
    return () => {
      gone = true;
      io.disconnect();
      cancelAnimationFrame(raf);
      removeEventListener("scroll", onScroll);
      removeEventListener("pointermove", tilt);
      world?.stop();
    };
  }, []);

  return (
    <section ref={box} className="float" aria-label="Who I am">
      <div className="float-hold">
        <div ref={beside} className="float-side">
          <h2>Where questions turn into things that work</h2>
          <p>
            I like finding out how things are made, taking them apart and putting them back together
            a little safer. Most of my projects started that way.
          </p>
        </div>
        <div ref={screen} className="float-screen">
          <canvas ref={flat} role="img" aria-label="A 3D character of Lohith floating in space" />
          <canvas ref={deep} aria-hidden />
          <p ref={words} className="float-words" aria-label={WORDS}>
            {WORDS.split(" ").map((w, i) => (
              <span key={i} aria-hidden>
                {w}
              </span>
            ))}
          </p>
          <p ref={title} className="float-name" aria-hidden>
            {NAME.split("").map((l, i) => (
              <span key={i}>{l}</span>
            ))}
          </p>
          <div ref={land} className="float-land">
            <p>
              {["I'm Lohith K,", "a cyber security", "student who", "builds"].map((l) => (
                <i key={l}>
                  <b>{l}</b>
                </i>
              ))}
            </p>
            <p>
              {["learning to protect", "things by making them"].map((l) => (
                <i key={l}>
                  <b>{l}</b>
                </i>
              ))}
            </p>
          </div>
          <div className="float-plus" aria-hidden>
            {[0, 1, 2, 3, 4].map((n) => (
              <i key={n} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
