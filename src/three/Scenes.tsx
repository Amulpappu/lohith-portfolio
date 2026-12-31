import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import { site, skillIcons } from "@/data/portfolio";

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const calm = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

/** Calls `on` with 0..1 while a tall section with a sticky child scrolls past. */
export function useScroll(
  ref: RefObject<HTMLElement | null>,
  on: (p: number, el: HTMLElement) => void,
) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !window.IntersectionObserver) return;
    let raf = 0;
    const run = () => {
      raf = requestAnimationFrame(run);
      const r = el.getBoundingClientRect();
      on(clamp(-r.top / Math.max(1, r.height - innerHeight)), el);
    };
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e?.isIntersecting) raf = requestAnimationFrame(run);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** About: the portrait made of points, with code falling around it. */
export function About() {
  const box = useRef<HTMLElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const [sec, el] = [box.current, cv.current];
    if (!sec || !el || !window.IntersectionObserver || !window.WebGL2RenderingContext) return;
    let raf = 0;
    let gone = false;
    let asked = false;
    let face: Awaited<ReturnType<typeof import("./Face").createFace>> | undefined;
    const loop = () => {
      if (!calm()) raf = requestAnimationFrame(loop);
      const r = sec.getBoundingClientRect();
      const [vh, pinned] = [innerHeight, el.parentElement?.parentElement?.clientHeight ?? 0];
      // on phones the picture is not held in place, so it has to be there earlier
      const p = clamp(
        innerWidth < 760 ? (vh * 0.62 - r.top) / (vh * 0.6) : (vh * 0.35 - r.top) / vh,
      );
      const words = clamp(
        (p - (innerWidth < 760 ? 0.75 : 0.45)) / (innerWidth < 760 ? 0.25 : 0.35),
      );
      sec.style.setProperty("--in", String(calm() ? 1 : words * words * (3 - 2 * words)));
      face?.render(p, calm() ? 0 : clamp((-r.top - pinned + vh * 1.15) / (vh * 0.7)));
    };
    const io = new IntersectionObserver(
      ([e]) => {
        cancelAnimationFrame(raf);
        if (!e?.isIntersecting) return;
        if (!asked) {
          asked = true;
          import("./Face")
            .then((m) => m.createFace(el, calm()))
            .then((f) => {
              if (gone) return f.stop();
              face = f;
              if (calm()) loop();
            })
            .catch(() => sec.classList.add("about-flat"));
        }
        face?.wake();
        raf = requestAnimationFrame(loop);
      },
      { rootMargin: "50% 0px" },
    );
    io.observe(sec);
    return () => {
      gone = true;
      io.disconnect();
      cancelAnimationFrame(raf);
      face?.stop();
    };
  }, []);
  return (
    <section ref={box} id="about" className="about" aria-labelledby="about-title">
      <div className="about-stage">
        <div className="about-hold">
          <canvas ref={cv} role="img" aria-label="Portrait of Lohith drawn with points of light" />
          <h2 id="about-title" className="big">
            About
          </h2>
          <dl>
            {site.facts.map((f) => (
              <div key={f.label}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
          <p className="about-text">{site.about}</p>
        </div>
      </div>
      <div className="about-study">
        <h3>Education</h3>
        {site.education.map((e) => (
          <div key={e.title}>
            <p>{e.title}</p>
            <p>{e.place}</p>
            <p>{e.period}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Icon({ name }: { name: string }) {
  const icon = skillIcons[name];
  if (!icon) return null;
  const src = `/icons/${icon.file}.svg`;
  if (icon.mono)
    return <i style={{ mask: `url("${src}") center/contain no-repeat` }} aria-hidden />;
  return <img src={src} alt="" loading="lazy" width={40} height={40} />;
}

/** Own card back: a keyhole in a circuit, with the initials. */
const Back = () => (
  <svg viewBox="0 0 300 440" className="card-back" aria-hidden>
    <g fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="14" y="14" width="272" height="412" rx="16" />
      <rect x="24" y="24" width="252" height="392" rx="9" strokeWidth="1.2" />
      {[0, 1].map((f) => (
        <g key={f} transform={f ? "rotate(180 150 220)" : undefined}>
          {[0, 1, 2, 3, 4].map((n) => (
            <g key={n}>
              <path
                d={`M${50 + n * 22} 24V${70 + n * 17}l${26 - n * 4} ${26 - n * 4}V${138 + n * 5}`}
                strokeWidth="1.6"
              />
              <circle cx={76 + n * 18} cy={142 + n * 5} r="4" />
              <path d={`M${250 - n * 22} 24V${50 + n * 13}`} strokeWidth="1.6" />
              <circle
                cx={250 - n * 22}
                cy={55 + n * 13}
                r="4"
                fill={n % 2 ? "currentColor" : "none"}
              />
            </g>
          ))}
          <path d="M24 170H62l20 20M24 186H56l20 20" strokeWidth="1.6" />
        </g>
      ))}
      <circle cx="150" cy="220" r="62" fill="var(--card)" strokeWidth="3" />
      <circle cx="150" cy="220" r="52" strokeWidth="1.2" strokeDasharray="3 7" />
    </g>
    <path
      d="M150 188a19 19 0 0 1 10 35.2l7 29.8h-34l7-29.8A19 19 0 0 1 150 188Z"
      fill="currentColor"
    />
  </svg>
);

/** Block letters for the card corners, 4 x 5 squares each. */
const BLOCKS: Record<string, string> = {
  S: "0111 1000 0110 0001 1110",
  W: "1001 1001 1111 1111 1001",
  A: "0110 1001 1111 1001 1001",
  D: "1110 1001 1001 1001 1110",
};
const Block = ({ of }: { of: string }) => (
  <svg viewBox="0 0 4 5" className="block" aria-hidden shapeRendering="crispEdges">
    {(BLOCKS[of] ?? BLOCKS["A"] ?? "")
      .split(" ")
      .flatMap((r, y) =>
        r
          .split("")
          .map((c, x) =>
            c === "1" ? <rect key={`${x}${y}`} x={x} y={y} width="1" height="1" /> : null,
          ),
      )}
  </svg>
);

/** Skills: every tool drifting past in rows, then four cards that spread and turn over. */
export function Skills() {
  const rows = useRef<HTMLElement>(null);
  const deck = useRef<HTMLDivElement>(null);
  const all = site.skills.flatMap((g) => g.items);
  const lines = [0, 1, 2].map((r) => all.filter((_, i) => i % 3 === r));
  const cards = site.skills.slice(0, 5).filter((g) => g.group !== "AI tools");
  const x = useRef(0);
  useScroll(rows, (_, el) => {
    const r = el.getBoundingClientRect();
    if (!calm()) x.current += 0.6;
    const go = x.current + (innerHeight - r.top) * 0.28;
    // each row holds three equal copies, so moving by one copy looks endless
    el.querySelectorAll<HTMLElement>(".tools-row").forEach((row, i) => {
      const one = row.scrollWidth / 3;
      const s = go % one;
      row.style.transform = `translate3d(${i % 2 ? s - one * 2 : -s}px,0,0)`;
    });
  });
  useScroll(deck, (p, el) => {
    const spread = clamp((p - 0.12) / 0.3);
    const s = spread * spread * (3 - 2 * spread);
    el.style.setProperty("--spread", String(s));
    el.style.setProperty("--line", String(1 - clamp(p * 1.25)));
    el.querySelectorAll<HTMLElement>(".card").forEach((c, i) => {
      const t = clamp((p - 0.42 - i * 0.075) / 0.2);
      const e = t * t * (3 - 2 * t);
      c.style.setProperty("--turn", `${180 - e * 180}deg`);
      c.style.setProperty("--lift", String(Math.sin(e * Math.PI)));
    });
  });
  return (
    <section id="skills" className="skills" aria-labelledby="skills-title">
      <div ref={rows as RefObject<HTMLDivElement>} className="tools">
        <h2 id="skills-title" className="big">
          Tools I build with
        </h2>
        {lines.map((l, r) => (
          <div key={r} className="tools-row">
            {[0, 1, 2].map((n) => (
              <ul key={n} aria-hidden={n > 0}>
                {l.map((s) => (
                  <li key={s}>
                    <Icon name={s} />
                    {s}
                  </li>
                ))}
              </ul>
            ))}
          </div>
        ))}
      </div>
      <div ref={deck} className="deck">
        <div className="deck-hold">
          <svg
            className="deck-line"
            viewBox="0 0 1440 810"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden
          >
            <path
              pathLength={1}
              d="M1240 -60C1290 180 1010 250 1090 470c70 190 330 60 250 -90 -90 -160 -470 -40 -620 180C560 790 300 640 120 720 20 765 -40 840 -80 900"
            />
          </svg>
          <h2 className="big">What I can do</h2>
          <div className="cards">
            {cards.map((g, i) => (
              <article
                key={g.group}
                className="card"
                style={{ "--i": i - (cards.length - 1) / 2 } as CSSProperties}
              >
                <div className="card-in">
                  <Back />
                  <div className="card-face">
                    <h3>
                      {g.group}
                      <Block of={g.group.charAt(0)} />
                    </h3>
                    <ul>
                      {g.items.slice(0, 6).map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                    <span aria-hidden>
                      {g.group}
                      <Block of={g.group.charAt(0)} />
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Achievements: rows over giant outlined words that light up near the mouse. */
export function Achievements() {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (e.clientY < r.top || e.clientY > r.bottom) return;
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, []);
  const giant = ["Build", "Test", "Learn", "Protect"];
  return (
    <section ref={box} id="achievements" className="wins" aria-labelledby="ach-title">
      {["wins-giant", "wins-giant wins-lit"].map((c) => (
        <div key={c} className={c} aria-hidden>
          {giant.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </div>
      ))}
      <h2 id="ach-title" className="big">
        Achievements
      </h2>
      <ul>
        {site.achievements.map((a) => (
          <li key={a.title}>
            <p className="wins-status">{a.status}</p>
            <div>
              <h3>{a.title}</h3>
              <p>{a.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
