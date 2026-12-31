import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";

const TITLE = "Lohith K — Choose a portfolio";
const DESC =
  "Two portfolios by Lohith K, Cyber Security student in Coimbatore. Pick a ticket to enter the first one or the second one.";
const SHARE = "https://lohith-portfolio-ten.vercel.app/me/share.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: "Lohith K — Cyber Security Student & Software Developer" },
      { property: "og:description", content: DESC },
      { property: "og:image", content: SHARE },
      { name: "twitter:image", content: SHARE },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: Gate,
});

const calm = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

const tickets = [
  {
    no: 1,
    name: "First portfolio",
    text: "My name carved in stone, made in Blender",
    href: "/first/",
    pic: "/tickets/first.webp",
  },
  {
    no: 2,
    name: "Second portfolio",
    text: "A 3D journey that moves as you scroll",
    href: "/second",
    pic: "/tickets/second.webp",
  },
] as const;

/** The door to both portfolios: tear a ticket to go in. */
export function Gate() {
  const [torn, setTorn] = useState(0);
  const timer = useRef(0);
  useEffect(() => {
    // coming back with the browser's back button: both tickets are whole again
    const back = () => setTorn(0);
    addEventListener("pageshow", back);
    return () => {
      clearTimeout(timer.current);
      removeEventListener("pageshow", back);
    };
  }, []);
  const enter = (e: MouseEvent, no: number, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || calm()) return;
    e.preventDefault();
    if (torn) return;
    setTorn(no);
    timer.current = window.setTimeout(() => location.assign(href), 850);
  };
  const tilt = (e: PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== "mouse" || calm()) return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--x", String((e.clientX - r.left) / r.width - 0.5));
    e.currentTarget.style.setProperty("--y", String((e.clientY - r.top) / r.height - 0.5));
  };
  const flat = (e: PointerEvent<HTMLAnchorElement>) => {
    e.currentTarget.style.setProperty("--x", "0");
    e.currentTarget.style.setProperty("--y", "0");
  };
  return (
    <main className={`gate ${torn ? "gate-go" : ""}`}>
      <div className="gate-top">
        <h1>Hi, I&apos;m Lohith K. Pick a ticket to come in.</h1>
        <p>I have built my portfolio twice. Both are open.</p>
      </div>
      <div className="gate-row">
        {tickets.map((t) => (
          <a
            key={t.no}
            href={t.href}
            className={`ticket ticket-${t.no} ${torn === t.no ? "ticket-torn" : ""}`}
            onClick={(e) => enter(e, t.no, t.href)}
            onPointerMove={tilt}
            onPointerLeave={flat}
          >
            <span className="ticket-body">
              <img src={t.pic} alt="" width={1200} height={620} />
              <span className="ticket-name">{t.name}</span>
              <span className="ticket-text">{t.text}</span>
            </span>
            <span className="ticket-stub">
              <span className="ticket-no" aria-hidden>
                {t.no}
              </span>
              <span className="ticket-enter">Enter</span>
            </span>
          </a>
        ))}
      </div>
    </main>
  );
}
