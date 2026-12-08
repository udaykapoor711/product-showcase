"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { runtime, sceneState, type Finish } from "@/lib/runtime";

export const PRODUCT = {
  name: "Lumière",
  full: "Lumière High-Frequency Wand",
  price: 189,
  currency: "€",
};

export const FINISH_INFO: Record<Finish, { label: string; note: string; inStock: boolean; swatch: string }> = {
  onyx: { label: "Onyx", note: "In stock · ships in 24h", inStock: true, swatch: "#1c1b1e" },
  porcelain: { label: "Porcelain", note: "Sold out · back in January", inStock: false, swatch: "#ece4d8" },
};

type CartLine = { finish: Finish; qty: number };
type Status = "idle" | "adding" | "added";

type Ctx = {
  finish: Finish;
  setFinish: (f: Finish) => void;
  lines: CartLine[];
  count: number;
  subtotal: number;
  status: Status;
  add: () => void;
  remove: (f: Finish) => void;
  setQty: (f: Finish, q: number) => void;
  drawer: boolean;
  setDrawer: (v: boolean) => void;
  announce: string;
};

const CommerceCtx = createContext<Ctx | null>(null);

export function CommerceProvider({ children }: { children: ReactNode }) {
  const [finish, setFinishState] = useState<Finish>("onyx");
  const [lines, setLines] = useState<CartLine[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [drawer, setDrawer] = useState(false);
  const [announce, setAnnounce] = useState("");

  const setFinish = useCallback((f: Finish) => {
    setFinishState(f);
    sceneState.finish = f;
  }, []);

  const add = useCallback(() => {
    if (!FINISH_INFO[finish].inStock || status === "adding") return;
    setStatus("adding");
    window.setTimeout(() => {
      setLines((ls) => {
        const ex = ls.find((l) => l.finish === finish);
        return ex ? ls.map((l) => (l === ex ? { ...l, qty: Math.min(5, l.qty + 1) } : l)) : [...ls, { finish, qty: 1 }];
      });
      setStatus("added");
      setAnnounce(`${PRODUCT.full}, ${FINISH_INFO[finish].label}, added to your bag.`);
      setDrawer(true);
      window.setTimeout(() => setStatus("idle"), 2400);
    }, 650);
  }, [finish, status]);

  const remove = useCallback((f: Finish) => {
    setLines((ls) => ls.filter((l) => l.finish !== f));
    setAnnounce("Item removed from your bag.");
  }, []);

  const setQty = useCallback((f: Finish, q: number) => {
    setLines((ls) => (q <= 0 ? ls.filter((l) => l.finish !== f) : ls.map((l) => (l.finish === f ? { ...l, qty: Math.min(5, q) } : l))));
  }, []);

  const count = lines.reduce((s, l) => s + l.qty, 0);
  const subtotal = count * PRODUCT.price;

  useEffect(() => {
    document.documentElement.classList.toggle("drawer-open", drawer);
    if (drawer) runtime_stop();
    else runtime_start();
  }, [drawer]);

  const value = useMemo(
    () => ({ finish, setFinish, lines, count, subtotal, status, add, remove, setQty, drawer, setDrawer, announce }),
    [finish, setFinish, lines, count, subtotal, status, add, remove, setQty, drawer, announce]
  );

  return (
    <CommerceCtx.Provider value={value}>
      {children}
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </CommerceCtx.Provider>
  );
}

function runtime_stop() {
  runtime.lenis?.stop();
}
function runtime_start() {
  if (runtime.ready) runtime.lenis?.start();
}

export function useCommerce() {
  const c = useContext(CommerceCtx);
  if (!c) throw new Error("useCommerce outside CommerceProvider");
  return c;
}

export const money = (n: number) => `${PRODUCT.currency}${n.toLocaleString("en-GB")}`;
