import { sceneState, smooth, type ElectrodeId } from "./runtime";
import { DEFAULT_POSE, type WandPose } from "./scene";

export type KfCtx = {
  /** Half the visible width / height at the wand's depth, in world units. */
  W: number;
  H: number;
  mobile: boolean;
  /** 0→1 progress through the section. */
  t: number;
};

export type Keyframe = Partial<WandPose> & { electrode?: ElectrodeId };

/**
 * The wand's choreography, one pose per chapter of the page.
 * The section with data-scene="<key>" uses the matching pose.
 */
export const KEYFRAMES: Record<string, (c: KfCtx) => Keyframe> = {
  hero: ({ mobile }) => ({
    x: 0,
    y: mobile ? -0.4 : -0.2,
    scale: mobile ? 0.74 : 0.9,
    rx: 0.1,
    rz: -0.36,
    glow: 0.85,
    spin: 0.22,
    electrode: "mushroom",
  }),

  manifesto: ({ W, mobile, t }) => ({
    x: mobile ? W * 0.42 : W * 0.36,
    y: mobile ? 1.5 : -0.3,
    scale: mobile ? 0.55 : 0.8,
    rx: 0.18,
    ry: 0.4 + t * 1.2,
    rz: 0.32,
    glow: 0.35 + t * 0.4,
    electrode: "mushroom",
  }),

  // Macro: the camera "moves in" on the glowing glass.
  ritual: ({ W, mobile, t }) =>
    mobile
      ? { x: 4.1, y: -6.2, scale: 1.8, rx: 0.1, ry: t * 2.6, rz: 0.45, glow: 1, electrode: "mushroom" }
      : { x: W * 0.2 + 4.7, y: -8.6, scale: 2.05, rx: 0.12, ry: t * 2.6, rz: 0.46, glow: 1, electrode: "mushroom" },

  technology: ({ W, mobile, t }) => ({
    x: mobile ? 0 : W * 0.2,
    y: mobile ? 3.7 : 0,
    scale: mobile ? 0.37 : 0.95,
    rx: 0.12,
    ry: -0.5 + t * 0.7,
    rz: 0,
    glow: 0.06 + smooth(0.28, 0.42, t) * 0.4 + smooth(0.62, 0.76, t) * 0.54,
    electrode: "mushroom",
  }),

  attachments: ({ W, mobile, t }) => ({
    x: mobile ? 0 : -W * 0.2,
    y: mobile ? 2.2 : 0,
    scale: mobile ? 0.32 : 0.92,
    rx: 0.08,
    ry: t * 5,
    rz: 0.1,
    glow: 0.9,
  }),

  // Face → hair → body: the electrode swaps with the active treatment.
  treatments: ({ W, mobile, t }) => ({
    x: mobile ? W * 0.3 : W * 0.46,
    y: mobile ? 3.6 : -0.2,
    scale: mobile ? 0.36 : 0.9,
    rx: 0.14,
    ry: 0.3 + t * 2,
    rz: 0.24,
    glow: 0.95,
    electrode: t < 1 / 3 ? "mushroom" : t < 2 / 3 ? "comb" : "tbar",
  }),

  guide: ({ W, mobile, t }) => ({
    x: mobile ? W * 0.5 : W * 0.38,
    y: mobile ? 3.5 : 0,
    scale: mobile ? 0.45 : 0.9,
    rx: 0.2,
    ry: 0.3,
    rz: -0.75 + t * 0.5,
    glow: 0.25 + smooth(0.3, 0.45, t) * 0.7 - smooth(0.8, 0.95, t) * 0.7,
    electrode: "spatula",
  }),

  studio: ({ W, mobile }) => ({
    x: mobile ? 0 : W * 0.14,
    y: mobile ? 1.6 : -0.2,
    scale: sceneState.kit ? (mobile ? 0.3 : 0.72) : mobile ? 0.42 : 0.95,
    rx: sceneState.kit ? 0.15 : 0.08,
    ry: sceneState.kit ? 0 : 0.35,
    rz: 0,
    glow: 0.95,
    kit: sceneState.kit ? 1 : 0,
  }),

  trust: () => ({ y: -17, scale: 0.6, glow: 0.4, rz: -0.2 }),

  purchase: ({ W, mobile }) => ({
    x: mobile ? 0 : -W * 0.27,
    y: mobile ? 3.4 : 0.2,
    scale: mobile ? 0.36 : 0.82,
    rx: 0.32,
    ry: -0.35,
    glow: 0.7,
    kit: 1,
  }),

  footer: ({ W, mobile }) => ({
    x: mobile ? 0 : -W * 0.3,
    y: 18,
    scale: 0.6,
    rx: 0.32,
    ry: -0.35,
    glow: 0.7,
    kit: 1,
  }),
};

export function resolvePose(kf: Keyframe): WandPose {
  return { ...DEFAULT_POSE, ...kf };
}
