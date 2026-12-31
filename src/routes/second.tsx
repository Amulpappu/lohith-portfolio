import { useTones } from "../three/tones";
import { createFileRoute } from "@tanstack/react-router";
import Lenis from "lenis";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { site, type Project } from "@/data/portfolio";
import { Float } from "@/three/Float";
import { Pile } from "@/three/Pile";
import { About, Achievements, Skills } from "@/three/Scenes";

const TITLE = "Lohith K — Cyber Security Student & Software Developer";
const DESC =
  "Lohith K — Cyber Security student in Coimbatore seeking software-engineering internships. Discord bots, admin dashboards, Android apps and AI tools in Python, TypeScript and Kotlin.";
const SHARE = "https://lohith-portfolio-ten.vercel.app/me/share.jpg";

export const Route = createFileRoute("/second")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "profile" },
      { property: "og:image", content: SHARE },
      { name: "twitter:image", content: SHARE },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
    ],
    links: [{ rel: "canonical", href: "/second" }],
  }),
  component: Index,
});

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;
const calm = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
const hellos = ["வணக்கம்", "Hello", "नमस्ते", "ನಮಸ್ಕಾರ", "നമസ്കാരം", "Lohith K"];

/** A short greeting in a few languages, then the curtain lifts. */
function Intro() {
  const [i, setI] = useState(0);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (calm()) return setGone(true);
    const t =
      i < hellos.length - 1
        ? setTimeout(() => setI(i + 1), i ? 190 : 620)
        : setTimeout(() => setGone(true), 620);
    return () => clearTimeout(t);
  }, [i]);
  return (
    <div className={`intro ${gone ? "intro-up" : ""}`} aria-hidden>
      <p>
        <span />
        {hellos[i]}
      </p>
    </div>
  );
}

/** Buttons lean towards the mouse. */
function useMagnets() {
  useEffect(() => {
    if (calm() || !window.matchMedia?.("(hover: hover)")?.matches) return;
    const move = (e: PointerEvent) => {
      for (const el of document.querySelectorAll<HTMLElement>("[data-pull]")) {
        const r = el.getBoundingClientRect();
        const x = e.clientX - (r.left + r.width / 2);
        const y = e.clientY - (r.top + r.height / 2);
        const on = Math.abs(x) < r.width / 2 + 24 && Math.abs(y) < r.height / 2 + 24;
        el.style.translate = on ? `${x * 0.3}px ${y * 0.3}px` : "";
      }
    };
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, []);
}

function Hero() {
  const line = useRef<HTMLDivElement>(null);
  const me = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (calm()) return;
    let raf = 0;
    let x = 0;
    let dir = -1;
    let y = scrollY;
    let last = performance.now();
    const go = (t: number) => {
      raf = requestAnimationFrame(go);
      const dt = Math.min(t - last, 50);
      last = t;
      const dy = scrollY - y;
      y = scrollY;
      if (dy) dir = dy > 0 ? -1 : 1;
      const el = line.current;
      if (!el || y > innerHeight * 1.2) return;
      const part = el.scrollWidth / 4;
      x += dir * dt * 0.09 * (innerWidth / 1440 + 0.35) - dy * 0.55;
      x = ((x % part) - part) % part;
      el.style.transform = `translate3d(${x}px,0,0)`;
      if (me.current) me.current.style.transform = `translate3d(-50%,${y * 0.16}px,0)`;
    };
    raf = requestAnimationFrame(go);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <section id="top" className="hero" aria-labelledby="name">
      <header className="bar">
        <a href="#top" className="logo" aria-label="Lohith K, back to top" data-pull>
          <span className="logo-c">©</span>
          <span className="logo-win">
            <span className="logo-run">
              <b>Code by&nbsp;</b>
              <b>Lohith</b>
              <b>&nbsp;K</b>
            </span>
          </span>
        </a>
        <nav aria-label="Primary">
          <a href="#projects" data-pull>
            Work
          </a>
          <a href={site.resumeUrl} {...ext} data-pull>
            Résumé
          </a>
          <a href={site.links.github} {...ext} data-pull className="wide-only">
            GitHub
          </a>
          <a href="#contact" data-pull>
            Contact
          </a>
        </nav>
      </header>
      <h1 id="name" className="sr-only">
        Lohith K, {site.headline}
      </h1>
      <img
        ref={me}
        src="/me/portrait.webp"
        width={1560}
        height={1512}
        alt="Lohith K"
        className="hero-me"
      />
      <p className="hero-place">
        <span>
          Based in
          <br />
          Coimbatore,
          <br />
          India
        </span>
        <span className="globe" aria-hidden>
          <i />
          <i />
          <i />
        </span>
      </p>
      <p className="hero-role">
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d="M5 5l14 14M19 8v11H8" fill="none" stroke="currentColor" strokeWidth="1.8" />
        </svg>
        Cyber Security Student
        <br />& Software Developer
      </p>
      <div className="hero-line" aria-hidden>
        <div ref={line}>
          {[0, 1, 2, 3].map((n) => (
            <span key={n}>Lohith K —&nbsp;</span>
          ))}
        </div>
      </div>
    </section>
  );
}

function KeysPanel() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !window.WebGL2RenderingContext) return;
    let stop: (() => void) | undefined;
    let gone = false;
    import("@/three/keys")
      .then((m) => m.createKeys(el, calm()))
      .then((s) => (gone ? s() : (stop = s)))
      .catch(() => el.remove());
    return () => {
      gone = true;
      stop?.();
    };
  }, []);
  return (
    <figure className="keys">
      <canvas ref={ref} aria-label="Floating keyboard keys that react to your mouse" role="img" />
      <figcaption>Push the keys, or type my name on your keyboard</figcaption>
    </figure>
  );
}

/** The round menu button that appears once you scroll. */
function Menu() {
  const [show, setShow] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setShow(scrollY > innerHeight * 0.7);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    on();
    addEventListener("scroll", on, { passive: true });
    addEventListener("keydown", esc);
    return () => {
      removeEventListener("scroll", on);
      removeEventListener("keydown", esc);
    };
  }, []);
  return (
    <div className={`menu ${show || open ? "menu-show" : ""} ${open ? "menu-open" : ""}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen(!open)}
        data-pull
      >
        <i />
        <i />
      </button>
      <div className="menu-shade" onClick={() => setOpen(false)} />
      <nav aria-label="Menu" inert={!open}>
        {[
          ["Home", "#top"],
          ["Work", "#projects"],
          ["About", "#about"],
          ["Skills", "#skills"],
          ["Achievements", "#achievements"],
          ["Contact", "#contact"],
        ].map(([l, h]) => (
          <a key={l} href={h} onClick={() => setOpen(false)}>
            {l}
          </a>
        ))}
        <a href="/" className="menu-swap">
          Other portfolio
        </a>
      </nav>
    </div>
  );
}

function Links({ p }: { p: Project }) {
  return (
    <p className="links">
      {p.repoUrl && (
        <a href={p.repoUrl} {...ext} aria-label={`View code for ${p.title} on GitHub`}>
          View code
        </a>
      )}
      {p.links?.map((l) => (
        <a key={l.url} href={l.url} {...ext} aria-label={`${p.title}: ${l.label}`}>
          {l.label === "Live" ? "Open the app" : l.label}
        </a>
      ))}
    </p>
  );
}

function Work() {
  const dot = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState("");
  const main = site.projects.filter((p) => p.shot);
  const more = site.projects.filter((p) => !p.shot);
  useEffect(() => {
    let raf = 0;
    const to = { x: 0, y: 0 };
    const at = { x: 0, y: 0 };
    const go = () => {
      at.x += (to.x - at.x) * 0.16;
      at.y += (to.y - at.y) * 0.16;
      if (dot.current) dot.current.style.translate = `${at.x}px ${at.y}px`;
      raf = Math.abs(to.x - at.x) + Math.abs(to.y - at.y) > 0.3 ? requestAnimationFrame(go) : 0;
    };
    const move = (e: PointerEvent) => {
      to.x = e.clientX;
      to.y = e.clientY;
      raf ||= requestAnimationFrame(go);
    };
    addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("pointermove", move);
    };
  }, []);
  return (
    <section id="projects" className="work" aria-labelledby="work-title">
      <h2 id="work-title" className="big">
        Selected work
      </h2>
      <div className="work-grid">
        {main.map((p) => {
          const live = p.links?.find((l) => l.label === "Live")?.url;
          const pic = (
            <img
              src={p.shot}
              alt={`${p.title} screenshot`}
              width={1440}
              height={900}
              loading="lazy"
            />
          );
          return (
            <article key={p.title} style={{ "--tint": p.tint } as CSSProperties}>
              {live ? (
                <a
                  href={live}
                  {...ext}
                  className="work-pic"
                  aria-label={`Open ${p.title}`}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setOn("Open")}
                  onPointerLeave={() => setOn("")}
                >
                  {pic}
                </a>
              ) : (
                <div className="work-pic">{pic}</div>
              )}
              <div className="work-head">
                <h3>{p.title}</h3>
                <span>{p.status}</span>
              </div>
              <p>{p.problem}</p>
              <Links p={p} />
            </article>
          );
        })}
      </div>
      <div className="more">
        <p className="more-title">More builds</p>
        {more.map((p) => (
          <article key={p.title} style={{ "--tint": p.tint } as CSSProperties}>
            <h3>{p.title}</h3>
            <div>
              <p>{p.problem}</p>
              <p className="more-status">{p.status}</p>
            </div>
            <Links p={p} />
          </article>
        ))}
      </div>
      <div ref={dot} className={`view ${on ? "view-on" : ""}`} aria-hidden>
        <span>Open</span>
      </div>
    </section>
  );
}

function Clock() {
  const [t, setT] = useState("");
  useEffect(() => {
    const tick = () =>
      setT(
        new Date().toLocaleTimeString("en-IN", {
          timeZone: "Asia/Kolkata",
          hour: "numeric",
          minute: "2-digit",
        }),
      );
    tick();
    const id = setInterval(tick, 20000);
    return () => clearInterval(id);
  }, []);
  return t ? <span>{t} in Coimbatore</span> : null;
}

export function Index() {
  useMagnets();
  useTones();
  useEffect(() => {
    if (calm() || !window.ResizeObserver) return;
    const lenis = new Lenis({ lerp: 0.09, anchors: true });
    let raf = requestAnimationFrame(function go(t) {
      lenis.raf(t);
      raf = requestAnimationFrame(go);
    });
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
    };
  }, []);
  return (
    <>
      <div className="tone" aria-hidden />
      <Intro />
      <Menu />
      <main>
        <Hero />
        <div className="say-wrap">
          <svg
            className="ribbon"
            viewBox="0 0 1440 700"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden
          >
            <path
              pathLength={1}
              d="M1500 60C1180 -60 940 90 1010 300c60 180 330 170 330 -10 0 -190 -300 -170 -420 40C800 540 520 690 260 600 60 530 -20 600 -80 760"
            />
          </svg>
          <section className="say">
            <p>
              I build software for problems I see around me: Discord bots, admin dashboards and AI
              apps, with security in mind from the start.
            </p>
            <a href="#projects" className="round" data-pull>
              See my work
            </a>
          </section>
        </div>
        <KeysPanel />
        <Work />
        <Float />

        <About />
        <Skills />
        <Achievements />
      </main>

      <div className="end">
        <Pile />
        <section id="contact" aria-labelledby="contact-title">
          <h2 id="contact-title" className="big">
            <span className="end-face" aria-hidden>
              <img src="/me/portrait.webp" alt="" loading="lazy" width={1560} height={1512} />
            </span>
            Let&apos;s build
            <br />
            something
          </h2>
          <div className="end-row">
            <p>{site.status}</p>
            <a href={`mailto:${site.links.email}`} className="round round-lime" data-pull>
              Write to me
            </a>
          </div>
          <p className="end-links">
            <a href={`mailto:${site.links.email}`}>{site.links.email}</a>
            <a href={site.links.linkedin} {...ext}>
              LinkedIn
            </a>
            <a href={site.links.github} {...ext}>
              GitHub
            </a>
            <a href={site.resumeUrl} {...ext}>
              Résumé
            </a>
          </p>
        </section>
        <footer>
          <span>© 2026 Lohith K</span>
          <Clock />
          <a href={site.links.github} {...ext}>
            Code on GitHub
          </a>
        </footer>
      </div>
    </>
  );
}
