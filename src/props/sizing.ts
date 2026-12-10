/**
 * Prop sizing from data (REFACTOR_NOTES W18), shared by the converter, the lint and the renderer.
 *
 * A size is chosen as an on-screen *extent* (the longest side of the drawn art, in px) and turned
 * into the prop's raw `size` with its measured bounds and render boost, so a drawing that fills
 * half its viewBox no longer reads half as big.
 *   grounded  true scale next to a 170 cm stickman (3 px/cm), 180–520 px
 *   floating  magnified icon: at least 200 px, big real things grow with their size up to 420 px
 *   held      a little larger than life so it reads in a hand, 140–240 px
 * A secondary prop (not the scene's first) gets 0.8 of that.
 */
import { PROP_BOUNDS } from "./bounds.ts";
import { PROP_META } from "./meta.ts";

/** Stickman ~510 px tall ≈ 170 cm. */
export const PX_PER_CM = 3;

export type SizeRole = "grounded" | "floating" | "held";

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Measured art box (viewBox fractions), or a neutral guess for an unmeasured new prop. */
export const propBounds = (name: string): readonly [number, number, number, number] =>
  PROP_BOUNDS[name] ?? [0.1, 0.1, 0.9, 0.9];

/** Longest side of the drawn art as a fraction of the viewBox. */
export const propExtentFrac = (name: string): number => {
  const [x0, y0, x1, y1] = propBounds(name);
  return Math.max(0.2, x1 - x0, y1 - y0);
};

/** Art aspect (width / height). Wide art (aircraft, bicycles) reads by its width. */
export const propAspect = (name: string): number => {
  const [x0, y0, x1, y1] = propBounds(name);
  return (x1 - x0) / Math.max(0.05, y1 - y0);
};

/** Target on-screen extent in px for a role. */
export const propTargetExtent = (name: string, role: SizeRole, secondary = false): number => {
  const cm = PROP_META[name as keyof typeof PROP_META]?.worldCm ?? 0;
  const px =
    role === "grounded" ? clamp(cm * PX_PER_CM, 180, 520) : role === "held" ? clamp(cm * PX_PER_CM * 1.3, 140, 240) : clamp(cm * PX_PER_CM, 200, 420);
  return Math.round(px * (secondary ? 0.8 : 1));
};

/** Raw `size` (before the render boost) whose art spans `extentPx` on screen. */
export const propSizeForExtent = (name: string, extentPx: number): number => {
  const boost = PROP_META[name as keyof typeof PROP_META]?.heroBoost ?? 1.3;
  return Math.round(extentPx / (propExtentFrac(name) * boost));
};

/**
 * Prop outline width in viewBox units for a prop rendered at `displaySize` px: a constant 5.2 px
 * on screen (AGENTS: props 5 px), so a hero prop is not drawn heavier than an accent.
 */
export const propStrokeWidth = (displaySize: number): number => clamp((5.2 / Math.max(1, displaySize)) * 200, 2, 10);
