import type Lenis from "lenis";

export type ElectrodeId = "mushroom" | "comb" | "spatula" | "curved" | "tbar";
export type Finish = "onyx" | "porcelain";

type FrameCb = (time: number, dt: number) => void;
type Listener = () => void;

/**
 * One RAF loop drives everything: smooth scroll, section progress, the WebGL
 * scene. Components subscribe here instead of running their own loops.
 */
const frameSubs = new Set<FrameCb>();
const loadSubs = new Set<Listener>();

export const runtime = {
  reducedMotion: false,
  lenis: null as Lenis | null,
  loadProgress: 0,
  ready: false,
  webgl: true,

  onFrame(cb: FrameCb) {
    frameSubs.add(cb);
    return () => {
      frameSubs.delete(cb);
    };
  },
  tick(time: number, dt: number) {
    frameSubs.forEach((cb) => cb(time, dt));
  },

  onLoad(cb: Listener) {
    loadSubs.add(cb);
    return () => {
      loadSubs.delete(cb);
    };
  },
  setProgress(p: number, ready = false) {
    runtime.loadProgress = p;
    if (ready) runtime.ready = true;
    loadSubs.forEach((cb) => cb());
  },

  scrollTo(target: string | number) {
    if (runtime.lenis) {
      runtime.lenis.scrollTo(target, { duration: 1.8 });
    } else if (typeof target === "string") {
      document.querySelector(target)?.scrollIntoView();
    } else {
      window.scrollTo(0, target);
    }
  },
};

/** Mutable state the 3D scene reads every frame. UI writes, scene reads. */
export const sceneState = {
  electrode: "mushroom" as ElectrodeId,
  finish: "onyx" as Finish,
  kit: false,
  interactive: false,
  dragYaw: 0,
  dragPitch: 0,
  pointerX: 0,
  pointerY: 0,
  /** Anchors: DOM elements pinned to points on the wand (handle-local coords). */
  anchors: new Map<string, { el: HTMLElement; local: [number, number, number] }>(),
};

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (e0: number, e1: number, v: number) => {
  const t = clamp((v - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** 0→1 progress through a section; for tall (sticky) sections, across its pinned span. */
export function progressOf(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  const vh = window.innerHeight;
  const span = r.height - vh;
  return span > 1 ? clamp(-r.top / span) : clamp((vh - r.top) / (vh + r.height));
}

/** Write to the scene store from React code (keeps mutation out of render scope). */
export function setScene(patch: Partial<Omit<typeof sceneState, "anchors">>) {
  Object.assign(sceneState, patch);
}
