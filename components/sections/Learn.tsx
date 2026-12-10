"use client";

import { useEffect, useRef, useState } from "react";
import { progressOf, runtime, sceneState, smooth, type ElectrodeId } from "@/lib/runtime";
import { useFrame } from "../Chrome";

/* ------------------------------------------------------------------ */
/* 3 · Understanding — the technology, simply                           */
/* ------------------------------------------------------------------ */

const STEPS = [
  {
    k: "01",
    title: "A gentle current",
    body: "The handle turns mains power into a high-frequency, very low-current oscillation. The dial sets how much reaches the glass.",
  },
  {
    k: "02",
    title: "Meets a noble gas",
    body: "Each electrode is sealed glass filled with argon. The current excites the gas inside — nothing touches your skin but smooth glass.",
  },
  {
    k: "03",
    title: "And becomes light",
    body: "Energised argon glows violet. Where glass meets skin you feel a soft warmth and a faint tingle — that's the ritual working.",
  },
];

const ANCHORS: { id: string; local: [number, number, number]; label: string; step: number; side: "l" | "r" }[] = [
  { id: "dial", local: [0, 0.92, 0.74], label: "Intensity dial", step: 0, side: "r" },
  { id: "grip", local: [0.64, 4.2, 0], label: "Soft-touch grip", step: 0, side: "r" },
  { id: "glass", local: [0.05, 8.2, 0], label: "Sealed argon glass", step: 1, side: "l" },
  { id: "tip", local: [0, 10.05, 0], label: "Violet glow · warmth", step: 2, side: "r" },
];

export function Technology() {
  const ref = useRef<HTMLElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const steps = useRef<HTMLLIElement[]>([]);
  const anchorEls = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    for (const a of ANCHORS) {
      const el = anchorEls.current[a.id];
      if (el) sceneState.anchors.set(a.id, { el, local: a.local });
    }
    return () => ANCHORS.forEach((a) => sceneState.anchors.delete(a.id));
  }, []);

  useFrame(() => {
    if (!ref.current) return;
    const t = progressOf(ref.current);
    const r = ref.current.getBoundingClientRect();
    const pinned = r.top <= 1 && r.bottom >= innerHeight - 1;
    const idx = Math.min(2, Math.floor(t * 3));
    steps.current.forEach((el, i) => {
      if (!el) return;
      el.classList.toggle("is-active", i === idx);
      el.classList.toggle("is-done", i < idx);
      const fill = el.querySelector<HTMLElement>(".step-fill");
      if (fill) fill.style.transform = `scaleX(${i < idx ? 1 : i === idx ? (t * 3 - i) : 0})`;
    });
    if (layer.current) {
      layer.current.style.opacity = String(pinned ? smooth(0.0, 0.06, t) * (1 - smooth(0.94, 1, t)) : 0);
    }
    for (const a of ANCHORS) {
      anchorEls.current[a.id]?.classList.toggle("is-active", a.step <= idx);
    }
  });

  return (
    <section ref={ref} id="technology" data-scene="technology" data-bg="bone" className="tech theme-light">
      <div className="sticky-screen">
        <div className="tech-inner front">
          <p className="micro opacity-60">Understanding</p>
          <h2 className="tech-title font-display">
            The technology,
            <br />
            <em>simply.</em>
          </h2>
          <ol className="tech-steps">
            {STEPS.map((s, i) => (
              <li key={s.k} ref={(el) => void (el && (steps.current[i] = el))} className="tech-step">
                <div className="step-head">
                  <span className="micro tabular-nums">{s.k}</span>
                  <h3 className="font-display">{s.title}</h3>
                </div>
                <p>{s.body}</p>
                <div className="step-track">
                  <div className="step-fill" />
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <div ref={layer} className="anchor-layer" aria-hidden="true">
        {ANCHORS.map((a) => (
          <div key={a.id} ref={(el) => void (anchorEls.current[a.id] = el)} className={`anchor anchor-${a.side}`}>
            <span className="anchor-dot" />
            <span className="anchor-line" />
            <span className="anchor-label micro">{a.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 3b · The electrodes                                                  */
/* ------------------------------------------------------------------ */

export const ELECTRODE_INFO: { id: ElectrodeId; name: string; tag: string; body: string; best: string[] }[] = [
  {
    id: "mushroom",
    name: "Mushroom",
    tag: "The everyday",
    body: "A broad, rounded dome that glides over cheeks, forehead and jaw. If you only use one, use this one.",
    best: ["Face", "Daily ritual", "First-timers"],
  },
  {
    id: "comb",
    name: "Comb",
    tag: "For the scalp",
    body: "Glass teeth part the hair so the glow can reach the scalp. A slow, stimulating massage before bed.",
    best: ["Scalp", "Hair ritual"],
  },
  {
    id: "spatula",
    name: "Spoon",
    tag: "For contours",
    body: "A flat, curved blade that follows the jawline, neck and the delicate area around the eyes.",
    best: ["Jawline", "Under-eye", "Neck"],
  },
  {
    id: "curved",
    name: "Point",
    tag: "For precision",
    body: "A fine, angled tip for focused moments — the occasional blemish, the side of the nose, the chin.",
    best: ["Targeted spots", "T-zone"],
  },
  {
    id: "tbar",
    name: "T-Bar",
    tag: "For the body",
    body: "A wide bar for long, sweeping strokes across the neck, décolleté and shoulders.",
    best: ["Décolleté", "Shoulders"],
  },
];

export function Attachments() {
  const ref = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);

  useFrame(() => {
    if (!ref.current || !track.current || !viewport.current) return;
    const t = progressOf(ref.current);
    const n = ELECTRODE_INFO.length;
    // Glide with scroll; with reduced motion, cut straight to the active card instead.
    const max = track.current.scrollWidth - viewport.current.clientWidth;
    const pos = runtime.reducedMotion ? Math.round(t * (n - 1)) / (n - 1) : t;
    track.current.style.transform = `translate3d(${-pos * max}px,0,0)`;
    const r = ref.current.getBoundingClientRect();
    if (r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.5) {
      const i = Math.min(n - 1, Math.round(t * (n - 1)));
      if (i !== activeRef.current) {
        activeRef.current = i;
        setActive(i);
      }
      sceneState.electrode = ELECTRODE_INFO[i].id;
    }
  });

  const goTo = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const span = el.offsetHeight - innerHeight;
    runtime.scrollTo(top + (span * i) / (ELECTRODE_INFO.length - 1) + 2);
  };

  return (
    <section ref={ref} id="electrodes" data-scene="attachments" data-bg="bone" className="elec theme-light">
      <div className="sticky-screen">
        <div className="elec-inner front">
          <div className="elec-head">
            <p className="micro opacity-60">The electrodes</p>
            <h2 className="elec-title font-display">
              Five shapes of glass.
              <br />
              <em>One ritual.</em>
            </h2>
            <div className="elec-nav" role="tablist" aria-label="Choose an electrode">
              {ELECTRODE_INFO.map((e, i) => (
                <button
                  key={e.id}
                  role="tab"
                  aria-selected={active === i}
                  className={active === i ? "is-active" : ""}
                  onClick={() => goTo(i)}
                >
                  <span className="tabular-nums">0{i + 1}</span> {e.name}
                </button>
              ))}
            </div>
          </div>
          <div ref={viewport} className="elec-viewport">
            <div ref={track} className="elec-track">
              {ELECTRODE_INFO.map((e, i) => (
                <article key={e.id} className={`elec-card ${active === i ? "is-active" : ""}`} aria-current={active === i}>
                  <div className="flex items-baseline justify-between">
                    <span className="micro tabular-nums opacity-60">0{i + 1} / 05</span>
                    <span className="micro elec-tag">{e.tag}</span>
                  </div>
                  <h3 className="elec-name font-display">{e.name}</h3>
                  <p className="elec-body">{e.body}</p>
                  <ul className="elec-best">
                    {e.best.map((b) => (
                      <li key={b} className="micro">
                        {b}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 3c · Treatments — face, hair, body                                   */
/* ------------------------------------------------------------------ */

const TREATMENTS = [
  {
    area: "Face",
    electrode: "Mushroom",
    benefits: ["Skin inflammation reduction", "Pores reduction and sebum secretion regulation", "Acne and post-acne reduction"],
  },
  {
    area: "Hair",
    electrode: "Comb",
    benefits: ["New hair growth stimulation", "Hair strengthening and hair loss prevention", "Hair follicles strengthening"],
  },
  {
    area: "Body",
    title: "Body & skin",
    electrode: "T-Bar",
    benefits: ["Blood circulation normalization", "Immune system strengthening", "Varicose veins reduction", "Cellulite reduction"],
  },
];

export function Treatments() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  useFrame(() => {
    if (!ref.current) return;
    const i = Math.min(TREATMENTS.length - 1, Math.floor(progressOf(ref.current) * TREATMENTS.length));
    if (i !== activeRef.current) {
      activeRef.current = i;
      setActive(i);
    }
  });

  const goTo = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const span = el.offsetHeight - innerHeight;
    runtime.scrollTo(top + (span * (i + 0.5)) / TREATMENTS.length);
  };

  return (
    <section ref={ref} id="treatments" data-scene="treatments" data-bg="plum" className="treat theme-dark">
      <div className="sticky-screen">
        <div className="treat-inner front">
          <p className="micro opacity-60">Treatments</p>
          <h2 className="treat-title font-display">
            One wand. <em>Face, hair, body.</em>
          </h2>
          <div className="treat-nav" role="group" aria-label="Choose a treatment area">
            {TREATMENTS.map((x, i) => (
              <button key={x.area} aria-pressed={active === i} className={active === i ? "is-active" : ""} onClick={() => goTo(i)}>
                {x.area}
              </button>
            ))}
          </div>
          <div className="treat-stack">
            {TREATMENTS.map((x, i) => (
              <article key={x.area} className={`treat-panel ${active === i ? "is-active" : ""}`}>
                <div className="treat-head">
                  <h3 className="font-display">{x.title ?? x.area} treatment</h3>
                  <span className="micro">{x.electrode} electrode</span>
                </div>
                <ul>
                  {x.benefits.map((b, j) => (
                    <li key={b} style={{ ["--i" as string]: j }}>
                      <span className="micro tabular-nums" aria-hidden="true">
                        0{j + 1}
                      </span>
                      {b}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 3d · The ritual guide                                                */
/* ------------------------------------------------------------------ */

const GUIDE = [
  { t: "Prepare", d: "1 min", body: "Cleanse and dry your skin completely. Remove jewellery. High frequency loves bare, dry skin." },
  { t: "Connect", d: "10 sec", body: "Choose an electrode and twist it gently into the handle until it sits snug. The dial stays at zero." },
  { t: "Glide", d: "3–5 min", body: "Place the glass on skin, then turn the dial up slowly. Glide in small circles; keep the glass moving and in contact." },
  { t: "Finish", d: "1 min", body: "Turn the dial to zero before lifting the glass. Wipe the electrode clean, then follow with your serum." },
];

export function Guide() {
  const ref = useRef<HTMLElement>(null);
  const items = useRef<HTMLLIElement[]>([]);
  useFrame(() => {
    if (!ref.current) return;
    const t = progressOf(ref.current);
    const idx = Math.min(GUIDE.length - 1, Math.floor(t * GUIDE.length));
    items.current.forEach((el, i) => el && (el.classList.toggle("is-active", i === idx), el.classList.toggle("is-done", i < idx)));
  });
  return (
    <section ref={ref} id="guide" data-scene="guide" data-bg="sand" className="guide theme-light">
      <div className="sticky-screen">
        <div className="guide-inner front">
          <p className="micro opacity-60">Your first time</p>
          <h2 className="guide-title font-display">
            Four steps.
            <br />
            <em>Five minutes.</em>
          </h2>
          <ol className="guide-list">
            {GUIDE.map((g, i) => (
              <li key={g.t} ref={(el) => void (el && (items.current[i] = el))} className="guide-item">
                <div className="guide-row">
                  <span className="guide-n font-display">{i + 1}</span>
                  <h3 className="font-display">{g.t}</h3>
                  <span className="micro guide-d">{g.d}</span>
                </div>
                <div className="guide-body">
                  <p>{g.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
