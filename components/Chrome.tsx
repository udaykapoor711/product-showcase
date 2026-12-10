"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { runtime } from "@/lib/runtime";
import { FINISH_INFO, PRODUCT, money, useCommerce } from "./Commerce";

export function useFrame(cb: (time: number, dt: number) => void) {
  const ref = useRef(cb);
  useEffect(() => {
    ref.current = cb;
  });
  useEffect(() => runtime.onFrame((t, dt) => ref.current(t, dt)), []);
}

/* ------------------------------------------------------------------ */

export function Preloader() {
  const root = useRef<HTMLDivElement>(null);
  const num = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const shown = { v: 0 };
    const start = performance.now();
    let finished = false;
    document.documentElement.classList.add("is-loading");

    const finish = () => {
      if (finished) return;
      finished = true;
      const reduced = runtime.reducedMotion;
      const tl = gsap.timeline({
        onComplete: () => {
          setGone(true);
          document.documentElement.classList.remove("is-loading");
          document.documentElement.classList.add("is-ready");
          runtime.lenis?.start();
        },
      });
      if (reduced) {
        tl.to(root.current, { opacity: 0, duration: 0.4 });
      } else {
        tl.to(".pl-word span", { yPercent: -110, duration: 0.9, ease: "expo.in", stagger: 0.03 })
          .to(".pl-meta", { opacity: 0, duration: 0.4 }, "<")
          .to(root.current, { clipPath: "inset(0 0 100% 0)", duration: 1.3, ease: "expo.inOut" }, "-=0.25");
      }
    };

    const update = () => {
      gsap.to(shown, {
        v: runtime.loadProgress,
        duration: 0.6,
        ease: "power2.out",
        overwrite: true,
        onUpdate: () => {
          if (num.current) num.current.textContent = String(Math.round(shown.v * 100)).padStart(3, "0");
          if (bar.current) bar.current.style.transform = `scaleX(${shown.v})`;
        },
        onComplete: () => {
          if (runtime.ready) {
            const wait = Math.max(0, 1400 - (performance.now() - start));
            window.setTimeout(finish, wait);
          }
        },
      });
    };
    const off = runtime.onLoad(update);
    update();
    return () => {
      off();
    };
  }, []);

  if (gone) return null;
  return (
    <div ref={root} className="preloader" role="status" aria-label="Loading">
      <div className="pl-word font-display" aria-hidden="true">
        {"Raffiné".split("").map((c, i) => (
          <span key={i} style={{ animationDelay: `${i * 60}ms` }}>
            {c}
          </span>
        ))}
      </div>
      <div className="pl-meta">
        <span className="micro">Preparing the ritual</span>
        <span className="micro tabular-nums">
          <span ref={num}>000</span>%
        </span>
      </div>
      <div className="pl-bar">
        <div ref={bar} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState("");

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    document.documentElement.classList.add("has-cursor");
    const pos = { x: innerWidth / 2, y: innerHeight / 2 };
    const ringPos = { ...pos };
    let hover = false;
    const move = (e: PointerEvent) => {
      pos.x = e.clientX;
      pos.y = e.clientY;
      const t = (e.target as HTMLElement).closest<HTMLElement>("a,button,[data-cursor],summary,label,input");
      hover = !!t;
      setLabel(t?.dataset.cursor ?? "");
    };
    window.addEventListener("pointermove", move);
    const off = runtime.onFrame((_, dt) => {
      const k = 1 - Math.exp(-14 * Math.min(dt, 0.05));
      ringPos.x += (pos.x - ringPos.x) * k;
      ringPos.y += (pos.y - ringPos.y) * k;
      if (dot.current) dot.current.style.transform = `translate3d(${pos.x}px,${pos.y}px,0)`;
      if (ring.current) {
        ring.current.style.transform = `translate3d(${ringPos.x}px,${ringPos.y}px,0)`;
        ring.current.classList.toggle("is-hover", hover);
      }
    });
    return () => {
      window.removeEventListener("pointermove", move);
      off();
    };
  }, []);

  return (
    <div className="cursor" aria-hidden="true">
      <div ref={dot} className="cursor-dot" />
      <div ref={ring} className={`cursor-ring ${label ? "has-label" : ""}`}>
        <span>{label}</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

const LINKS = [
  ["Ritual", "#ritual"],
  ["Technology", "#technology"],
  ["Electrodes", "#electrodes"],
  ["Treatments", "#treatments"],
  ["Questions", "#questions"],
] as const;

export function Nav() {
  const { count, setDrawer } = useCommerce();
  const [bump, setBump] = useState(false);
  const prev = useRef(count);
  useEffect(() => {
    if (count > prev.current) {
      setBump(true);
      const t = setTimeout(() => setBump(false), 700);
      prev.current = count;
      return () => clearTimeout(t);
    }
    prev.current = count;
  }, [count]);

  return (
    <header className="nav">
      <a href="#top" className="nav-logo font-display" onClick={(e) => (e.preventDefault(), runtime.scrollTo(0))}>
        Raffiné
      </a>
      <nav aria-label="Sections" className="nav-links">
        {LINKS.map(([l, h]) => (
          <a key={h} href={h} onClick={(e) => (e.preventDefault(), runtime.scrollTo(h))}>
            {l}
          </a>
        ))}
      </nav>
      <div className="nav-right">
        <a href="#buy" className="nav-buy" onClick={(e) => (e.preventDefault(), runtime.scrollTo("#buy"))}>
          Shop — {money(PRODUCT.price)}
        </a>
        <button className={`nav-bag ${bump ? "bump" : ""}`} onClick={() => setDrawer(true)} aria-label={`Open bag, ${count} items`}>
          Bag <span className="nav-count">{count}</span>
        </button>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */

export function BuyBar() {
  const { add, status, finish } = useCommerce();
  const [show, setShow] = useState(false);
  const shown = useRef(false);
  useFrame(() => {
    const hero = document.getElementById("top");
    const buy = document.getElementById("buy");
    if (!hero || !buy) return;
    const pastHero = hero.getBoundingClientRect().bottom < innerHeight * 0.4;
    const br = buy.getBoundingClientRect();
    const atBuy = br.top < innerHeight * 0.9 && br.bottom > 0;
    const v = pastHero && !atBuy;
    if (v !== shown.current) {
      shown.current = v;
      setShow(v);
    }
  });
  const inStock = FINISH_INFO[finish].inStock;
  return (
    <div className={`buybar ${show ? "is-shown" : ""}`} aria-hidden={!show} inert={!show}>
      <div className="buybar-info">
        <span className="font-display text-xl leading-none">{PRODUCT.name}</span>
        <span className="micro opacity-70">
          {FINISH_INFO[finish].label} · Free delivery · 60-night trial
        </span>
      </div>
      <span className="buybar-price tabular-nums">{money(PRODUCT.price)}</span>
      {inStock ? (
        <button className="btn btn-glow" onClick={add} disabled={status === "adding"}>
          {status === "adding" ? "Adding…" : status === "added" ? "Added ✓" : "Add to bag"}
        </button>
      ) : (
        <button className="btn btn-ghost" onClick={() => runtime.scrollTo("#buy")}>
          Notify me
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function CartDrawer() {
  const { drawer, setDrawer, lines, subtotal, setQty, remove } = useCommerce();
  const panel = useRef<HTMLDivElement>(null);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!drawer) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawer(false);
      if (e.key === "Tab" && panel.current) {
        const f = panel.current.querySelectorAll<HTMLElement>("button,a,input");
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      prevFocus?.focus();
    };
  }, [drawer, setDrawer]);

  return (
    <div className={`drawer ${drawer ? "is-open" : ""}`} inert={!drawer}>
      <div className="drawer-scrim" onClick={() => setDrawer(false)} />
      <div ref={panel} className="drawer-panel" role="dialog" aria-modal="true" aria-label="Your bag" tabIndex={-1}>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-4xl">Your bag</h2>
          <button className="link-u micro" onClick={() => setDrawer(false)}>
            Close
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="drawer-empty">
            <p className="font-display text-2xl italic opacity-80">Your bag is waiting for its first light.</p>
            <button className="btn btn-dark mt-8" onClick={() => (setDrawer(false), runtime.scrollTo("#buy"))}>
              Discover Lumière
            </button>
          </div>
        ) : (
          <>
            <div className="drawer-added micro">
              <span className="pulse-dot" /> Added — reserved for 30 minutes
            </div>
            <ul className="drawer-lines">
              {lines.map((l) => (
                <li key={l.finish} className="drawer-line">
                  <div className="drawer-thumb" style={{ ["--sw" as string]: FINISH_INFO[l.finish].swatch }} />
                  <div className="flex-1">
                    <p className="font-display text-2xl leading-tight">{PRODUCT.full}</p>
                    <p className="micro opacity-60 mt-1">{FINISH_INFO[l.finish].label} · Handle + 5 glass electrodes</p>
                    <div className="mt-4 flex items-center gap-4">
                      <div className="qty" role="group" aria-label="Quantity">
                        <button onClick={() => setQty(l.finish, l.qty - 1)} aria-label="Decrease quantity">
                          −
                        </button>
                        <span className="tabular-nums" aria-live="polite">
                          {l.qty}
                        </span>
                        <button onClick={() => setQty(l.finish, l.qty + 1)} aria-label="Increase quantity">
                          +
                        </button>
                      </div>
                      <button className="link-u micro opacity-60" onClick={() => remove(l.finish)}>
                        Remove
                      </button>
                    </div>
                  </div>
                  <span className="tabular-nums">{money(PRODUCT.price * l.qty)}</span>
                </li>
              ))}
            </ul>
            <div className="drawer-foot">
              <dl className="drawer-sum">
                <div>
                  <dt>Subtotal</dt>
                  <dd className="tabular-nums">{money(subtotal)}</dd>
                </div>
                <div>
                  <dt>Delivery</dt>
                  <dd>Free · 2–4 days</dd>
                </div>
              </dl>
              <button className="btn btn-dark w-full" onClick={() => setNote("This is a design prototype — checkout isn't connected.")}>
                Checkout — {money(subtotal)}
              </button>
              <p className="micro opacity-60 mt-3 text-center" aria-live="polite">
                {note || "60-night trial · Free returns · 2-year warranty"}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

