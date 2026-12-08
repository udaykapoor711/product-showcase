"use client";

import { useRef } from "react";
import { clamp, progressOf, runtime, smooth } from "@/lib/runtime";
import { useFrame } from "../Chrome";
import { PRODUCT, money } from "../Commerce";

/* ------------------------------------------------------------------ */
/* 1 · Intrigue                                                         */
/* ------------------------------------------------------------------ */

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const ui = useRef<HTMLDivElement>(null);
  useFrame(() => {
    if (!ref.current || runtime.reducedMotion) return;
    const r = ref.current.getBoundingClientRect();
    const t = clamp(-r.top / r.height);
    if (title.current) title.current.style.transform = `translate3d(0, ${t * 22}vh, 0) scale(${1 - t * 0.08})`;
    if (ui.current) ui.current.style.opacity = String(1 - smooth(0.05, 0.45, t));
  });

  return (
    <section ref={ref} id="top" data-scene="hero" data-bg="ink" className="hero theme-dark">
      <h1 ref={title} className="hero-title font-display behind" aria-label="Raffiné Lumière — the high-frequency wand">
        <span className="hero-word" aria-hidden="true">
          {"Lumière".split("").map((c, i) => (
            <span key={i} className="hero-char" style={{ ["--i" as string]: i }}>
              {c}
            </span>
          ))}
        </span>
      </h1>

      <div ref={ui} className="hero-ui front">
        <div className="hero-top">
          <p className="micro hero-in" style={{ ["--d" as string]: "0.2s" }}>
            N°01 — High-frequency facial wand
          </p>
          <p className="micro hero-in text-right" style={{ ["--d" as string]: "0.3s" }}>
            Argon glass · 5 electrodes
            <br />
            Made to be held
          </p>
        </div>

        <div className="hero-bottom">
          <p className="hero-lede font-display hero-in" style={{ ["--d" as string]: "0.5s" }}>
            <em>A quiet violet current</em> for skin that looks clearer, smoother and rested.
          </p>
          <button
            className="hero-scroll hero-in"
            style={{ ["--d" as string]: "0.7s" }}
            onClick={() => runtime.scrollTo("#manifesto")}
            data-cursor="Scroll"
          >
            <span className="micro">Scroll to begin</span>
            <span className="hero-scroll-line" />
          </button>
          <div className="hero-cta hero-in" style={{ ["--d" as string]: "0.6s" }}>
            <span className="micro opacity-70">From {money(PRODUCT.price)}</span>
            <button className="btn btn-glow" onClick={() => runtime.scrollTo("#buy")}>
              Shop Lumière
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 2 · Desire — manifesto                                               */
/* ------------------------------------------------------------------ */

const MANIFESTO =
  "Some light is meant to be seen. Ours is meant to be felt — a soft violet current, sealed in glass, that wakes tired skin and leaves it looking clearer and rested. Five minutes. No needles, no salon, no noise.";

const LIT = new Set(
  MANIFESTO.split(" ").flatMap((w, i) => (/^(felt|violet)/.test(w) ? [i] : []))
);

export function Manifesto() {
  const ref = useRef<HTMLElement>(null);
  const words = useRef<HTMLSpanElement[]>([]);
  const list = MANIFESTO.split(" ");
  useFrame(() => {
    if (!ref.current) return;
    const t = runtime.reducedMotion ? 1 : progressOf(ref.current);
    const n = list.length;
    words.current.forEach((w, i) => {
      if (!w) return;
      const v = clamp(t * 1.35 * n - i * 0.95, 0, 1);
      w.style.opacity = String(0.14 + v * 0.86);
      w.classList.toggle("is-lit", v > 0.99 && LIT.has(i));
    });
  });
  return (
    <section ref={ref} id="manifesto" data-scene="manifesto" data-bg="ink" className="manifesto theme-dark">
      <div className="sticky-screen">
        <div className="manifesto-inner front">
          <p className="micro mb-10 opacity-60">The manifesto</p>
          <p className="manifesto-text font-display">
            {list.map((w, i) => (
              <span key={i} ref={(el) => void (el && (words.current[i] = el))} className="mword">
                {w}{" "}
              </span>
            ))}
          </p>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 2b · Desire — the ritual, in macro                                   */
/* ------------------------------------------------------------------ */

const CHAPTERS = [
  {
    n: "I",
    word: "Cleanse",
    body: "Begin on bare, dry skin. The ritual asks for nothing else — no gels, no serums yet. Just you, and the glass.",
  },
  {
    n: "II",
    word: "Glide",
    body: "Turn the dial until you feel a soft warmth and a faint tingle. Small circles, never pressing. Three to five minutes.",
  },
  {
    n: "III",
    word: "Glow",
    body: "Skin looks calmer, pores appear refined, the complexion more even. Follow with your favourite serum.",
  },
];

export function Ritual() {
  const ref = useRef<HTMLElement>(null);
  const items = useRef<HTMLDivElement[]>([]);
  const bar = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLParagraphElement>(null);
  useFrame(() => {
    if (!ref.current) return;
    const t = progressOf(ref.current);
    const idx = Math.min(CHAPTERS.length - 1, Math.floor(t * CHAPTERS.length));
    items.current.forEach((el, i) => el && el.classList.toggle("is-active", i === idx));
    if (bar.current) bar.current.style.transform = `scaleY(${t})`;
    if (caption.current) caption.current.textContent = `0${idx + 1} / 03`;
  });
  return (
    <section ref={ref} id="ritual" data-scene="ritual" data-bg="plum" className="ritual theme-dark">
      <div className="sticky-screen">
        <div className="ritual-inner front">
          <p className="micro opacity-60">The ritual</p>
          <div className="ritual-stack">
            {CHAPTERS.map((c, i) => (
              <div key={c.word} ref={(el) => void (el && (items.current[i] = el))} className="ritual-item">
                <span className="ritual-num font-display">{c.n}</span>
                <h2 className="ritual-word font-display">
                  <em>{c.word}</em>
                </h2>
                <p className="ritual-body">{c.body}</p>
              </div>
            ))}
          </div>
          <div className="ritual-progress" aria-hidden="true">
            <div ref={bar} />
          </div>
          <div className="ritual-caption">
            <p ref={caption} className="micro tabular-nums">
              01 / 03
            </p>
            <p className="micro opacity-60">Macro — mushroom electrode, argon at work</p>
          </div>
        </div>
      </div>
    </section>
  );
}
