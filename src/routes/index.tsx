import { createFileRoute } from "@tanstack/react-router";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { site, skillIcons, type Project } from "@/data/portfolio";

const TITLE = "Lohith K — Software Engineer · Cyber Security Student";
const DESC =
  "Lohith K — Cyber Security student in Coimbatore seeking software-engineering internships. Discord bots, admin dashboards, Android apps and AI tools in Python, TypeScript and Kotlin.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "profile" },
      { property: "og:image", content: "https://lohith-portfolio-ten.vercel.app/hero/share.jpg" },
      { name: "twitter:image", content: "https://lohith-portfolio-ten.vercel.app/hero/share.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: Index,
});

function useHeroWipe() {
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = stage.current;
    const hero = el?.parentElement;
    if (!el || !hero || window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;
    const mouse = window.matchMedia?.("(hover: hover) and (pointer: fine)")?.matches;
    let pointer = 50;
    let now = 50;
    let raf = 0;
    const step = () => {
      const room = hero.offsetHeight - window.innerHeight;
      const scrolled = room > 0 ? Math.min(1, Math.max(0, window.scrollY / (room * 0.85))) : 0;
      const target = pointer + (110 - pointer) * scrolled;
      now += (target - now) * 0.14;
      if (Math.abs(target - now) < 0.05) now = target;
      el.style.setProperty("--p", `${now.toFixed(2)}%`);
      raf = now === target ? 0 : requestAnimationFrame(step);
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(step);
    };
    const move = (e: PointerEvent) => {
      pointer = 12 + (e.clientX / window.innerWidth) * 76;
      wake();
    };
    wake();
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    if (mouse) el.addEventListener("pointermove", move);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
      el.removeEventListener("pointermove", move);
    };
  }, []);
  return stage;
}

/** Cracked stone behind the page. The light follows the mouse, or the scroll on touch screens. */
function StoneBackground({ behindBar }: { behindBar: boolean }) {
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;
    // Only the background layers get the position, so the rest of the page is never restyled.
    const lit = (sel: string) => document.querySelectorAll<HTMLElement>(sel);
    const mouse = window.matchMedia?.("(hover: hover) and (pointer: fine)")?.matches;
    const w = () => window.innerWidth;
    const h = () => window.innerHeight;
    let to = { x: w() * 0.72, y: h() * 0.4 };
    const at = { ...to };
    let raf = 0;
    const step = () => {
      at.x += (to.x - at.x) * 0.1;
      at.y += (to.y - at.y) * 0.1;
      for (const el of lit(".stone")) {
        el.style.setProperty("--x", `${at.x.toFixed(0)}px`);
        el.style.setProperty("--y", `${at.y.toFixed(0)}px`);
      }
      raf = Math.abs(to.x - at.x) + Math.abs(to.y - at.y) > 0.5 ? requestAnimationFrame(step) : 0;
    };
    const go = (x: number, y: number) => {
      to = { x, y };
      if (!raf) raf = requestAnimationFrame(step);
    };
    const move = (e: PointerEvent) => go(e.clientX, e.clientY);
    const scroll = () => {
      const s = window.scrollY / 520;
      go(w() * (0.5 + 0.42 * Math.sin(s)), h() * (0.5 + 0.3 * Math.cos(s * 0.7)));
    };
    if (mouse) window.addEventListener("pointermove", move, { passive: true });
    else window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", scroll);
    };
  }, []);
  const layers = (
    <>
      <div className="stone-light" />
      <div className="stone-cracks" />
      <div className="stone-glow" />
    </>
  );
  return (
    <>
      <div className="stone" aria-hidden>
        {layers}
      </div>
      {behindBar && (
        <div className="stone stone-top" aria-hidden>
          {layers}
        </div>
      )}
    </>
  );
}

/** True while the header sits on top of the hero picture. */
function useOverHero() {
  const [over, setOver] = useState(true);
  useEffect(() => {
    const check = () => {
      const hero = document.getElementById("top");
      setOver(!!hero && hero.getBoundingClientRect().bottom > 72);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, []);
  return over;
}

function ThemeToggle() {
  const [dark, setDark] = useState(true);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      // Private mode: the choice just isn't remembered.
    }
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="grid h-10 w-10 place-items-center hover:text-accent"
    >
      <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden>
        <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d={dark ? "M10 2a8 8 0 0 1 0 16Z" : "M10 2a8 8 0 0 0 0 16Z"} fill="currentColor" />
      </svg>
    </button>
  );
}

function Clock() {
  const [t, setT] = useState("--:--");
  useEffect(() => {
    const f = () =>
      setT(
        new Intl.DateTimeFormat("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "Asia/Kolkata",
        }).format(new Date()),
      );
    f();
    const id = setInterval(f, 15000);
    return () => clearInterval(id);
  }, []);
  return <span className="tabular-nums">{t} in Coimbatore</span>;
}

const nav = [
  ["Projects", "#projects", ""],
  ["About", "#about", "hidden md:inline"],
  ["Skills", "#skills", "hidden md:inline"],
  ["Achievements", "#achievements", "hidden md:inline"],
  ["Contact", "#contact", ""],
] as const;

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;
const link =
  "underline decoration-accent decoration-2 underline-offset-[6px] transition-colors hover:text-accent";

function HeroPicture({ name, alt }: { name: "clay" | "render"; alt: string }) {
  return (
    <picture>
      <source media="(max-width: 767px)" srcSet={`/hero/${name}-phone.webp`} />
      <img
        src={`/hero/${name}.webp`}
        alt={alt}
        width={2560}
        height={1440}
        fetchPriority="high"
        decoding="async"
      />
    </picture>
  );
}

function ProjectLinks({ p }: { p: Project }) {
  const button = "cut px-5 py-2.5 transition-colors";
  if (!p.repoUrl && !p.links?.length) return null;
  return (
    <p className="flex flex-wrap items-center gap-3 font-medium">
      {p.repoUrl && (
        <a
          href={p.repoUrl}
          {...ext}
          aria-label={`View code for ${p.title}`}
          className={`${button} text-primary-foreground hover:text-accent-foreground`}
        >
          View code
        </a>
      )}
      {(p.links ?? []).map((l) => (
        <a
          key={l.url}
          href={l.url}
          {...ext}
          aria-label={`${p.title}: ${l.label}`}
          className={`${button} [--cut-bg:var(--slab-button)] hover:text-accent-foreground`}
        >
          {l.label}
        </a>
      ))}
    </p>
  );
}

function Built({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5 text-base leading-snug marker:text-[var(--tint-text)]">
      {items.map((b) => (
        <li key={b}>{b}</li>
      ))}
    </ul>
  );
}

/** Decorative: the skill's name is always written under it. */
function SkillIcon({ name, small }: { name: string; small?: boolean }) {
  const icon = skillIcons[name];
  if (!icon) return null;
  const src = `/icons/${icon.file}.svg`;
  const size = small ? "h-5 w-5 shrink-0" : "h-11 w-11";
  return icon.mono ? (
    <span
      aria-hidden
      className={`${size} bg-current`}
      style={{
        mask: `url(${src}) center / contain no-repeat`,
        WebkitMask: `url(${src}) center / contain no-repeat`,
      }}
    />
  ) : (
    <img
      src={src}
      alt=""
      width={44}
      height={44}
      loading="lazy"
      className={`${size} object-contain`}
    />
  );
}

function Tags({ tags }: { tags: string[] }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2.5 text-[0.95rem]" aria-label="Built with">
      {tags.map((s) => (
        <li key={s} className="flex items-center gap-2">
          <SkillIcon name={s} small />
          {s}
        </li>
      ))}
    </ul>
  );
}

/** A project as a carved stone slab. The parts are decoration; the content sits on top. */
function Slab({ p, i, children }: { p: Project; i: number; children: ReactNode }) {
  return (
    <article className="slab" style={{ "--i": i, "--tint": p.tint ?? "#ff2f9e" } as CSSProperties}>
      <span className="slab-side" aria-hidden />
      <span className="slab-edge" aria-hidden />
      <span className="slab-face" aria-hidden />
      {children}
    </article>
  );
}

/** Moves the light and tilts the screenshot of the slab under the mouse. */
function tiltSlab(e: ReactPointerEvent) {
  if (e.pointerType !== "mouse") return;
  const el = (e.target as Element).closest<HTMLElement>(".slab");
  if (!el) return;
  const r = el.getBoundingClientRect();
  const x = e.clientX - r.left;
  const y = e.clientY - r.top;
  el.style.setProperty("--mx", `${x.toFixed(0)}px`);
  el.style.setProperty("--my", `${y.toFixed(0)}px`);
  el.style.setProperty("--ry", `${(-24 + (x / r.width) * 24).toFixed(1)}deg`);
  el.style.setProperty("--rx", `${(13 - (y / r.height) * 16).toFixed(1)}deg`);
}

const Heading = ({ id, children }: { id: string; children: ReactNode }) => (
  <h2 id={id} className="display text-6xl md:text-8xl">
    {children}
  </h2>
);

export function Index() {
  const stage = useHeroWipe();
  const overHero = useOverHero();
  const { links } = site;
  const large = site.projects.filter((p) => p.shot);
  const more = site.projects.filter((p) => !p.shot);
  const [top, ...others] = site.achievements;
  const wrap = "mx-auto max-w-[1240px] px-5 md:px-10";
  return (
    <div className="min-h-screen">
      <StoneBackground behindBar={!overHero} />
      <a
        href="#main"
        className="sr-only z-[60] bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${overHero ? "text-[#f4f4fb]" : "text-foreground"}`}
      >
        <div className={`${wrap} flex h-16 items-center justify-between`}>
          <a href="#top" className="display text-2xl" aria-label="Lohith K, back to top">
            {site.name}
          </a>
          <div className="flex items-center gap-5 md:gap-7">
            <nav aria-label="Primary" className="flex items-center gap-5 font-medium md:gap-7">
              {nav.map(([l, h, c]) => (
                <a key={h} href={h} className={`${c} underline-offset-[6px] hover:underline`}>
                  {l}
                </a>
              ))}
            </nav>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="outline-none">
        <section id="top" aria-labelledby="hero-title" className="hero">
          <div ref={stage} className="hero-stage">
            <div className="hero-layer hero-clay">
              <HeroPicture name="clay" alt="" />
            </div>
            <div className="hero-layer hero-render">
              <HeroPicture
                name="render"
                alt="The name Lohith as cracked 3D stone letters, made in Blender"
              />
            </div>
            <div className="hero-seam" aria-hidden />
            <div className="hero-shade" aria-hidden />
            <div className={`${wrap} relative flex h-full flex-col justify-end pb-8 md:pb-12`}>
              <div className="grid items-end gap-6 md:grid-cols-[1.25fr_1fr] md:gap-16">
                <h1 id="hero-title" className="display text-[2.9rem] md:text-7xl">
                  <span className="sr-only">Lohith K. </span>
                  {site.headline}
                </h1>
                <div>
                  <p className="max-w-[52ch] leading-relaxed text-[#d4d4ea]">{site.subline}</p>
                  <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 font-medium">
                    <a
                      href="#projects"
                      className="cut px-6 py-3 text-[#0c0b22] [--cut-bg:#f4f4fb] [--cut-hover:#ff8cc6]"
                    >
                      See my projects
                    </a>
                    {site.resumeUrl && (
                      <a
                        href={site.resumeUrl}
                        {...ext}
                        className="underline decoration-[#ff5cae] decoration-2 underline-offset-[6px]"
                      >
                        Résumé
                      </a>
                    )}
                    <a
                      href={links.github}
                      {...ext}
                      className="underline decoration-[#ff5cae] decoration-2 underline-offset-[6px]"
                    >
                      GitHub
                    </a>
                    <a
                      href={links.linkedin}
                      {...ext}
                      className="underline decoration-[#ff5cae] decoration-2 underline-offset-[6px]"
                    >
                      LinkedIn
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="projects"
          aria-labelledby="projects-title"
          className={`${wrap} pt-24 md:pt-36`}
        >
          <Heading id="projects-title">Projects</Heading>
          <div onPointerMove={tiltSlab}>
            <div className="stack mt-12 space-y-12 md:mt-16">
              {large.map((p, i) => (
                <Slab key={p.title} p={p} i={i}>
                  <div className="relative grid h-full gap-10 p-6 pb-8 md:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-14">
                    <div className="order-2 flex flex-col gap-4 lg:order-1">
                      <div>
                        <h3 className="display text-5xl md:text-6xl">{p.title}</h3>
                        {p.subtitle && <p className="mt-2 text-muted-foreground">{p.subtitle}</p>}
                      </div>
                      <p className="leading-snug">{p.problem}</p>
                      <Built items={p.built} />
                      <Tags tags={p.tags} />
                      <div className="mt-auto space-y-4 pt-2">
                        <p className="font-medium text-[var(--tint-text)]">{p.status}</p>
                        <ProjectLinks p={p} />
                      </div>
                    </div>
                    <div className="shot3d order-1 self-center lg:order-2">
                      <div className="shot3d-body">
                        {[5, 4, 3, 2, 1].map((n) => (
                          <span key={n} style={{ "--n": n } as CSSProperties} aria-hidden />
                        ))}
                        <img
                          src={p.shot}
                          alt={`Screenshot of ${p.title}`}
                          loading="lazy"
                          decoding="async"
                          width={1440}
                          height={900}
                        />
                      </div>
                    </div>
                  </div>
                </Slab>
              ))}
            </div>
            <div className="mt-16 grid gap-x-8 gap-y-12 md:mt-24 md:grid-cols-2">
              {more.map((p, i) => (
                <Slab key={p.title} p={p} i={i}>
                  <div className="relative flex h-full flex-col gap-4 p-6 pb-8 md:p-9">
                    <div>
                      <h3 className="display text-4xl md:text-5xl">{p.title}</h3>
                      <p className="mt-2 font-medium text-[var(--tint-text)]">{p.status}</p>
                    </div>
                    <p className="leading-snug">{p.problem}</p>
                    <Built items={p.built} />
                    <Tags tags={p.tags} />
                    <div className="mt-auto pt-2">
                      <ProjectLinks p={p} />
                    </div>
                  </div>
                </Slab>
              ))}
            </div>
          </div>
        </section>

        <section id="about" aria-labelledby="about-title" className={`${wrap} pt-28 md:pt-44`}>
          <Heading id="about-title">About</Heading>
          <div className="mt-10 grid gap-14 md:mt-14 lg:grid-cols-[1.4fr_1fr] lg:gap-24">
            <div>
              <p className="max-w-[34ch] text-2xl leading-snug md:text-[2rem]">{site.about}</p>
              <p className="mt-8 font-medium text-accent">{site.status}</p>
            </div>
            <dl className="space-y-7">
              {site.facts.map((f) => (
                <div key={f.label}>
                  <dt className="text-muted-foreground">{f.label}</dt>
                  <dd className="mt-1 font-medium">{f.value}</dd>
                </div>
              ))}
              <div>
                <dt className="text-muted-foreground">Education</dt>
                {site.education.map((e) => (
                  <dd key={e.title} className="mt-1 [&+dd]:mt-4">
                    <span className="block font-medium">{e.title}</span>
                    <span className="block">{e.place}</span>
                    <span className="block text-muted-foreground">{e.period}</span>
                  </dd>
                ))}
              </div>
            </dl>
          </div>
        </section>

        <section id="skills" aria-labelledby="skills-title" className={`${wrap} pt-28 md:pt-44`}>
          <Heading id="skills-title">Skills</Heading>
          <dl className="mt-10 border-t md:mt-14">
            {site.skills.map((g) => (
              <div
                key={g.group}
                className="grid gap-5 border-b py-8 md:grid-cols-[220px_1fr] md:gap-8"
              >
                <dt className="text-muted-foreground">{g.group}</dt>
                <dd>
                  <ul className="grid grid-cols-[repeat(auto-fill,minmax(5.75rem,1fr))] gap-x-3 gap-y-7">
                    {g.items.map((s) => (
                      <li
                        key={s}
                        className="flex flex-col items-center gap-3 text-center text-[0.95rem] leading-tight"
                      >
                        <SkillIcon name={s} />
                        {s}
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="achievements" aria-labelledby="ach-title" className={`${wrap} pt-28 md:pt-44`}>
          <Heading id="ach-title">Achievements</Heading>
          <div className="mt-10 grid gap-14 md:mt-14 lg:grid-cols-[1fr_1.4fr] lg:gap-24">
            <div>
              <p className="display text-5xl text-accent md:text-7xl">{top?.status}</p>
              <h3 className="mt-5 text-lg font-medium leading-snug">{top?.title}</h3>
              <p className="mt-1 text-muted-foreground">{top?.detail}</p>
            </div>
            <ul className="border-t">
              {others.map((a) => (
                <li
                  key={a.title}
                  className="grid gap-1 border-b py-5 sm:grid-cols-[1fr_auto] sm:gap-8"
                >
                  <div>
                    <h3 className="text-lg font-medium leading-snug">{a.title}</h3>
                    <p className="text-muted-foreground">{a.detail}</p>
                  </div>
                  <p className="font-medium sm:max-w-[16ch] sm:text-right">{a.status}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          id="contact"
          aria-labelledby="contact-title"
          className={`${wrap} pb-24 pt-28 md:pb-36 md:pt-44`}
        >
          <h2 id="contact-title" className="display text-6xl md:text-[9rem]">
            Let&apos;s build something.
          </h2>
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-5 text-lg font-medium md:mt-14">
            {links.email && (
              <a
                href={`mailto:${links.email}`}
                className="cut px-6 py-4 text-primary-foreground hover:text-accent-foreground"
              >
                {links.email}
              </a>
            )}
            <a href={links.linkedin} {...ext} className={link}>
              LinkedIn
            </a>
            <a href={links.github} {...ext} className={link}>
              GitHub
            </a>
            {site.resumeUrl && (
              <a href={site.resumeUrl} {...ext} className={link}>
                Résumé
              </a>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div
          className={`${wrap} flex flex-col gap-2 py-8 text-muted-foreground sm:flex-row sm:justify-between`}
        >
          <span>© 2026 {site.name}. Name carved in Blender.</span>
          <span className="flex gap-6">
            <a href={links.github} {...ext} className="hover:text-accent">
              GitHub
            </a>
            <Clock />
          </span>
        </div>
      </footer>
    </div>
  );
}
