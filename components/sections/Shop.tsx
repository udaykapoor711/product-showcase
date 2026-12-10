"use client";

import { useRef, useState, type FormEvent } from "react";
import { clamp, runtime, sceneState, setScene, type ElectrodeId, type Finish } from "@/lib/runtime";
import { useFrame } from "../Chrome";
import { FINISH_INFO, PRODUCT, money, useCommerce } from "../Commerce";
import { ELECTRODE_INFO } from "./Learn";

/* ------------------------------------------------------------------ */
/* Studio 360° — an interactive teaching tool                           */
/* ------------------------------------------------------------------ */

function FinishPicker({ name }: { name: string }) {
  const { finish, setFinish } = useCommerce();
  return (
    <fieldset className="finish">
      <legend className="micro opacity-60">Finish — {FINISH_INFO[finish].label}</legend>
      <div className="finish-row">
        {(Object.keys(FINISH_INFO) as Finish[]).map((f) => (
          <label key={f} className={`finish-opt ${finish === f ? "is-active" : ""} ${FINISH_INFO[f].inStock ? "" : "is-oos"}`}>
            <input type="radio" name={name} value={f} checked={finish === f} onChange={() => setFinish(f)} className="sr-only" />
            <span className="finish-sw" style={{ background: FINISH_INFO[f].swatch }} />
            <span>
              {FINISH_INFO[f].label}
              {!FINISH_INFO[f].inStock && <span className="micro opacity-60"> · sold out</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Studio() {
  const [electrode, setElectrode] = useState<ElectrodeId>("mushroom");
  const [kit, setKit] = useState(false);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const vel = useRef({ x: 0, y: 0 });

  useFrame((_, dt) => {
    // Inertia after release.
    if (!drag.current && sceneState.interactive && !runtime.reducedMotion) {
      setScene({
        dragYaw: sceneState.dragYaw + vel.current.x,
        dragPitch: clamp(sceneState.dragPitch + vel.current.y, -0.9, 0.9),
      });
      const k = Math.exp(-4 * Math.min(dt, 0.05));
      vel.current.x *= k;
      vel.current.y *= k;
    }
  });

  const choose = (e: ElectrodeId) => {
    setElectrode(e);
    setKit(false);
    setScene({ electrode: e, kit: false });
  };
  const toggleKit = (v: boolean) => {
    setKit(v);
    setScene({ kit: v });
  };

  const rotate = (dx: number, dy: number) => {
    setScene({ dragYaw: sceneState.dragYaw + dx, dragPitch: clamp(sceneState.dragPitch + dy, -0.9, 0.9) });
  };

  return (
    <section id="studio" data-scene="studio" data-bg="ink" className="studio theme-dark">
      <div className="sticky-screen">
        <div
          className="studio-stage"
          data-cursor="Drag"
          tabIndex={0}
          role="application"
          aria-roledescription="3D viewer"
          aria-label="Lumière wand in 3D. Drag, or use the arrow keys, to rotate."
          onPointerDown={(e) => {
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
            vel.current = { x: 0, y: 0 };
          }}
          onPointerMove={(e) => {
            if (!drag.current || drag.current.id !== e.pointerId) return;
            const dx = (e.clientX - drag.current.x) * 0.008;
            const dy = (e.clientY - drag.current.y) * 0.006;
            drag.current.x = e.clientX;
            drag.current.y = e.clientY;
            rotate(dx, dy);
            vel.current = { x: dx * 0.6, y: dy * 0.6 };
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          onKeyDown={(e) => {
            const m: Record<string, [number, number]> = {
              ArrowLeft: [-0.2, 0],
              ArrowRight: [0.2, 0],
              ArrowUp: [0, -0.15],
              ArrowDown: [0, 0.15],
            };
            if (m[e.key]) {
              e.preventDefault();
              rotate(...m[e.key]);
            }
          }}
        />
        <div className="studio-ui front">
          <div className="studio-head">
            <p className="micro opacity-60">Studio 360°</p>
            <h2 className="studio-title font-display">
              Turn it over
              <br />
              <em>in your hands.</em>
            </h2>
          </div>

          <div className="studio-panel">
            <div className="seg" role="group" aria-label="View">
              <button aria-pressed={!kit} className={!kit ? "is-active" : ""} onClick={() => toggleKit(false)}>
                Assembled
              </button>
              <button aria-pressed={kit} className={kit ? "is-active" : ""} onClick={() => toggleKit(true)}>
                Complete kit
              </button>
            </div>

            <div>
              <p className="micro opacity-60 mb-3">Electrode</p>
              <div className="chips">
                {ELECTRODE_INFO.map((e) => (
                  <button
                    key={e.id}
                    aria-pressed={!kit && electrode === e.id}
                    className={!kit && electrode === e.id ? "is-active" : ""}
                    onClick={() => choose(e.id)}
                  >
                    {e.name}
                  </button>
                ))}
              </div>
              <p className="studio-note" aria-live="polite">
                {kit
                  ? "Everything in the box: the handle and all five argon-glass electrodes."
                  : ELECTRODE_INFO.find((e) => e.id === electrode)?.body}
              </p>
            </div>

            <FinishPicker name="finish-studio" />
          </div>

          <p className="studio-hint micro">
            <span className="hint-icon" aria-hidden="true">
              ⟲
            </span>{" "}
            Drag to rotate · Arrow keys
          </p>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 4 · Trust                                                            */
/* ------------------------------------------------------------------ */

const BIG_Q = [
  {
    q: "Does it hurt?",
    a: "No. Most people describe a soft warmth and a light tingle, like static from a wool jumper. You stay in control with the dial and start at the lowest setting.",
  },
  {
    q: "How often?",
    a: "Three to five minutes, three to four times a week to begin. Some move to daily once they know how their skin responds.",
  },
  {
    q: "Who is it for?",
    a: "Anyone who wants skin that looks clearer and more refreshed, and enjoys an unhurried ritual. Gentle enough for first-timers.",
  },
];

const FAQ = [
  {
    q: "Who should not use Lumière?",
    a: "Please don't use it if you are pregnant, have a pacemaker or other implanted electronic device, epilepsy, or metal implants in the treatment area. Avoid broken or irritated skin. If you're unsure, ask your doctor first.",
  },
  {
    q: "Can I use it on sensitive skin?",
    a: "Yes — start at the lowest setting with the Mushroom electrode for two minutes, and build up gradually. Stop if you notice lasting redness.",
  },
  {
    q: "What does the violet glow mean?",
    a: "It's the argon gas inside the glass being energised by the current. The colour is the visible sign that the electrode is active — it's light, not heat.",
  },
  {
    q: "When can I apply skincare?",
    a: "Afterwards. Use it on clean, dry skin, then follow with serum and moisturiser. Avoid alcohol-based or flammable products during use.",
  },
  {
    q: "How do I clean the electrodes?",
    a: "Once cool, wipe the glass with a soft cloth and a little isopropyl alcohol. Let it dry completely before the next use. Never immerse the handle.",
  },
  {
    q: "What results can I expect?",
    a: "Honest answer: a fresher, calmer-looking complexion and a lovely five-minute ritual. Lumière is a beauty device, not a medical treatment, and results vary from person to person.",
  },
];

const REVIEWS = [
  ["The most beautiful thing on my vanity. My skin looks calmer after two weeks.", "Inès, Lyon"],
  ["I was nervous about the tingle — it's gentle, almost meditative.", "Marta, Milan"],
  ["The Comb electrode before bed is my new favourite five minutes.", "Hana, Berlin"],
  ["Finally a device that doesn't look like a gadget.", "Claire, Paris"],
  ["Clear instructions, no guesswork. My jawline looks more defined.", "Sofia, Madrid"],
];

const PROMISES = [
  ["Free delivery", "2–4 working days, tracked"],
  ["60-night trial", "Return it, even used. Free."],
  ["2-year warranty", "Handle and every electrode"],
  ["Real humans", "Skin specialists, 7 days a week"],
];

export function Trust() {
  const marquee = useRef<HTMLDivElement>(null);
  const x = useRef(0);
  useFrame((_, dt) => {
    if (!marquee.current || runtime.reducedMotion) return;
    const v = 40 + Math.abs(runtime.lenis?.velocity ?? 0) * 6;
    x.current -= v * Math.min(dt, 0.05);
    const half = marquee.current.scrollWidth / 2;
    if (-x.current > half) x.current += half;
    marquee.current.style.transform = `translate3d(${x.current}px,0,0)`;
  });

  return (
    <section id="questions" data-scene="trust" data-bg="bone" className="trust theme-light">
      <div className="trust-inner front">
        <div className="trust-head" data-reveal>
          <p className="micro opacity-60">Reassurance</p>
          <h2 className="trust-title font-display">
            Honest answers,
            <br />
            <em>before you ask.</em>
          </h2>
        </div>

        <div className="bigq">
          {BIG_Q.map((b, i) => (
            <article key={b.q} className="bigq-item" data-reveal style={{ ["--d" as string]: `${i * 0.1}s` }}>
              <h3 className="font-display">{b.q}</h3>
              <p>{b.a}</p>
            </article>
          ))}
        </div>

        <ul className="promises" data-reveal>
          {PROMISES.map(([t, d]) => (
            <li key={t}>
              <span className="promise-mark" aria-hidden="true" />
              <p className="font-display text-2xl">{t}</p>
              <p className="micro opacity-60 mt-1">{d}</p>
            </li>
          ))}
        </ul>

        <div className="faq">
          <h3 className="micro opacity-60 mb-6">More questions</h3>
          {FAQ.map((f) => (
            <details key={f.q} className="faq-item">
              <summary>
                <span className="font-display">{f.q}</span>
                <span className="faq-plus" aria-hidden="true" />
              </summary>
              <div className="faq-a">
                <p>{f.a}</p>
              </div>
            </details>
          ))}
          <p className="faq-help">
            Still unsure? <a className="link-u" href="mailto:care@raffine.example">Write to our skin team</a> — a person
            answers within the hour, 9:00–21:00, seven days.
          </p>
        </div>
      </div>

      <div className="reviews" aria-label="What people say">
        <div ref={marquee} className="reviews-track">
          {[...REVIEWS, ...REVIEWS].map(([q, who], i) => (
            <figure key={i} className="review" aria-hidden={i >= REVIEWS.length}>
              <p className="stars" aria-label="5 out of 5">
                ★★★★★
              </p>
              <blockquote className="font-display">“{q}”</blockquote>
              <figcaption className="micro opacity-60">{who}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 5 · Convert                                                          */
/* ------------------------------------------------------------------ */

const IN_THE_BOX = [
  "Lumière handle with intensity dial",
  "5 argon-glass electrodes",
  "Travel case in recycled felt",
  "Universal power adapter",
  "Illustrated ritual guide",
];

function NotifyMe() {
  const [state, setState] = useState<"idle" | "done" | "error">("idle");
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const v = new FormData(e.currentTarget).get("email")?.toString() ?? "";
    setState(/.+@.+\..+/.test(v) ? "done" : "error");
  };
  if (state === "done")
    return (
      <p className="notify-done" role="status">
        <span className="pulse-dot" /> We&apos;ll write the moment Porcelain is back — and hold one for 48 hours.
      </p>
    );
  return (
    <form className="notify" onSubmit={submit} noValidate>
      <label htmlFor="notify-email" className="micro opacity-70">
        Porcelain is sold out. Back in January.
      </label>
      <div className="notify-row">
        <input
          id="notify-email"
          name="email"
          type="email"
          placeholder="Your email"
          autoComplete="email"
          aria-invalid={state === "error"}
          aria-describedby={state === "error" ? "notify-err" : undefined}
        />
        <button className="btn btn-ghost">Notify me</button>
      </div>
      {state === "error" && (
        <p id="notify-err" className="micro notify-err">
          Please enter a valid email address.
        </p>
      )}
    </form>
  );
}

export function Purchase() {
  const { finish, add, status } = useCommerce();
  const inStock = FINISH_INFO[finish].inStock;

  return (
    <section id="buy" data-scene="purchase" data-bg="ink" className="buy theme-dark">
      <div className="buy-inner front">
        <div className="buy-visual" aria-hidden="true">
          <p className="micro opacity-60 buy-visual-cap">In the box — handle + five electrodes</p>
        </div>
        <div className="buy-panel" data-reveal>
          <p className="micro opacity-60">The complete ritual</p>
          <h2 className="buy-title font-display">
            {PRODUCT.name}
            <span className="micro buy-sub">High-frequency wand</span>
          </h2>
          <p className="buy-rating micro">
            <span aria-hidden="true">★★★★★</span> 4.8 · 1,240 reviews
          </p>

          <div className="buy-price">
            <span className="font-display tabular-nums">{money(PRODUCT.price)}</span>
            <span className="micro opacity-60">or 3 × €63, interest-free</span>
          </div>

          <FinishPicker name="finish-buy" />

          <p className={`stock micro ${inStock ? "in" : "out"}`}>
            <span className="pulse-dot" /> {FINISH_INFO[finish].note}
          </p>

          {inStock ? (
            <button
              className={`btn btn-glow btn-xl w-full ${status !== "idle" ? "is-" + status : ""}`}
              onClick={add}
              disabled={status === "adding"}
            >
              <span>{status === "adding" ? "Adding…" : status === "added" ? "Added to your bag ✓" : `Add to bag — ${money(PRODUCT.price)}`}</span>
            </button>
          ) : (
            <NotifyMe />
          )}

          <ul className="buy-assure">
            <li>
              <strong>Free delivery</strong> · 2–4 days
            </li>
            <li>
              <strong>60-night trial</strong> · free returns
            </li>
            <li>
              <strong>2-year</strong> warranty
            </li>
          </ul>

          <details className="buy-box" open>
            <summary className="micro">What&apos;s in the box</summary>
            <ul>
              {IN_THE_BOX.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </details>

          <p className="buy-help micro opacity-70">
            Questions before you buy? <a href="mailto:care@raffine.example" className="link-u">Talk to a skin specialist</a> — 9:00–21:00, 7 days.
          </p>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer data-scene="footer" data-bg="ink" className="footer theme-dark">
      <div className="footer-inner front">
        <div className="footer-cols">
          <div>
            <p className="micro opacity-60 mb-4">Raffiné</p>
            <p className="font-display text-3xl leading-tight max-w-sm">
              Beauty devices made with <em>restraint</em>.
            </p>
          </div>
          <ul className="footer-links">
            <li><a href="#ritual" onClick={(e) => (e.preventDefault(), runtime.scrollTo("#ritual"))}>The ritual</a></li>
            <li><a href="#technology" onClick={(e) => (e.preventDefault(), runtime.scrollTo("#technology"))}>Technology</a></li>
            <li><a href="#electrodes" onClick={(e) => (e.preventDefault(), runtime.scrollTo("#electrodes"))}>Electrodes</a></li>
            <li><a href="#treatments" onClick={(e) => (e.preventDefault(), runtime.scrollTo("#treatments"))}>Treatments</a></li>
            <li><a href="#questions" onClick={(e) => (e.preventDefault(), runtime.scrollTo("#questions"))}>Questions</a></li>
          </ul>
          <ul className="footer-links">
            <li>Delivery &amp; returns</li>
            <li>Warranty</li>
            <li>Safety information</li>
            <li>care@raffine.example</li>
          </ul>
        </div>
        <p className="footer-mark font-display" aria-hidden="true">
          Raffiné
        </p>
        <p className="micro opacity-50 footer-legal">
          Raffiné is a fictional brand created for a design exercise. Product, prices, reviews and commercial details are
          illustrative. Lumière is a cosmetic device and is not intended to diagnose or treat any medical condition.
        </p>
      </div>
    </footer>
  );
}
