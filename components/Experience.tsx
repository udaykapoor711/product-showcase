"use client";

import { useEffect, useRef } from "react";
import Lenis from "lenis";
import { runtime, sceneState, clamp, smooth, progressOf } from "@/lib/runtime";
import { KEYFRAMES, resolvePose, type Keyframe } from "@/lib/keyframes";
import { DEFAULT_POSE, WandScene, loadModel, type WandPose } from "@/lib/scene";

const THEMES: Record<string, [number, number, number]> = {
  ink: [14, 11, 11],
  plum: [21, 15, 26],
  bone: [236, 230, 220],
  sand: [222, 211, 195],
};

export default function Experience() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    runtime.reducedMotion = reduced;
    document.documentElement.classList.toggle("reduced-motion", reduced);

    const lenis = reduced ? null : new Lenis({ lerp: 0.085, wheelMultiplier: 0.95, touchMultiplier: 1.4 });
    runtime.lenis = lenis;
    lenis?.stop(); // held until the preloader lifts

    let scene: WandScene | null = null;
    let disposed = false;

    loadModel((p) => runtime.setProgress(p))
      .then((data) => {
        if (disposed) return;
        try {
          scene = new WandScene(canvas, data);
        } catch {
          runtime.webgl = false;
          document.documentElement.classList.add("no-webgl");
        }
        runtime.setProgress(1, true);
      })
      .catch(() => {
        runtime.webgl = false;
        document.documentElement.classList.add("no-webgl");
        runtime.setProgress(1, true);
      });

    // Scroll reveals for [data-reveal] blocks.
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px -12% 0px" }
    );
    document.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));

    let sections: HTMLElement[] = [];
    const collect = () => {
      sections = Array.from(document.querySelectorAll<HTMLElement>("[data-scene]"));
    };
    collect();

    const onResize = () => {
      scene?.resize();
      collect();
    };
    window.addEventListener("resize", onResize);

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      sceneState.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      sceneState.pointerY = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointer);

    const bg = [...THEMES.ink];
    const target: WandPose = { ...DEFAULT_POSE };
    let last = performance.now();
    let raf = 0;
    let currentTheme = "";

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = (now - last) / 1000;
      last = now;
      const time = now / 1000;
      lenis?.raf(now);

      const vh = window.innerHeight;
      const mobile = window.innerWidth < 768;
      const W = scene?.halfW ?? 10;
      const H = scene?.halfH ?? 7;

      // Blend poses: each section takes over as it rises from 85% to 15% of the viewport.
      let pose: WandPose | null = null;
      let electrode = sceneState.electrode;
      let dominant: HTMLElement | null = null;
      for (const el of sections) {
        const key = el.dataset.scene!;
        const fn = KEYFRAMES[key];
        if (!fn) continue;
        const top = el.getBoundingClientRect().top;
        const w = pose ? smooth(0, 1, clamp((vh * 0.85 - top) / (vh * 0.7))) : 1;
        if (w <= 0) break;
        const kf: Keyframe = fn({ W, H, mobile, t: progressOf(el) });
        const p = resolvePose(kf);
        if (!pose) pose = { ...p };
        else for (const k of Object.keys(p) as (keyof WandPose)[]) pose[k] += (p[k] - pose[k]) * w;
        if (w > 0.5) {
          dominant = el;
          if (kf.electrode) electrode = kf.electrode;
          else electrode = sceneState.electrode;
        }
      }
      if (pose) Object.assign(target, pose);

      // Background colour follows the section under the centre of the screen.
      let theme = "ink";
      for (const el of sections) {
        const r = el.getBoundingClientRect();
        if (r.top <= vh * 0.5 && r.bottom > vh * 0.5) theme = el.dataset.bg || "ink";
      }
      const tc = THEMES[theme] ?? THEMES.ink;
      const kb = reduced ? 1 : 1 - Math.exp(-3.2 * Math.min(dt, 0.05));
      for (let i = 0; i < 3; i++) bg[i] += (tc[i] - bg[i]) * kb;
      document.documentElement.style.setProperty(
        "--bg",
        `rgb(${bg[0].toFixed(1)} ${bg[1].toFixed(1)} ${bg[2].toFixed(1)})`
      );
      const light = theme === "bone" || theme === "sand" ? 1 : 0;
      if (theme !== currentTheme) {
        currentTheme = theme;
        document.documentElement.dataset.theme = light ? "light" : "dark";
      }

      sceneState.interactive = dominant?.dataset.scene === "studio";

      runtime.tick(time, dt);
      scene?.update(time, dt, target, electrode, light, reduced);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      disposed = true;
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointer);
      lenis?.destroy();
      scene?.dispose();
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className="webgl" aria-hidden="true" />
      <div className="webgl-fallback" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />
    </>
  );
}
