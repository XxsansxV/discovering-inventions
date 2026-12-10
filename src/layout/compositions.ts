/**
 * Stage compositions (REFACTOR_NOTES V1, V2, V11, V12, V14): the fixed furniture and rules each
 * named composition adds to a scene. Pure geometry shared by the renderer (decorations), the
 * lint (exemptions + reserved boxes) and the layout engine (seeds live in scripts/lib/layout.ts).
 */
import type { CompositionName } from "../catalog.ts";
import { GROUND_PX, H, HUD, SAFE, W, type Rect } from "./stage.ts";

/** Characters drawn larger than this are framed as closeups: cropped by the bottom/left edge on purpose. */
export const CROP_SCALE = 1.3;

/** Blueprint board behind a diagramBoard hero prop (world px). */
export const diagramBoardRect = (): Rect => ({
  x0: 0.2 * W,
  y0: (HUD.stageTop + 0.015) * H,
  x1: SAFE.right - 6,
  y1: GROUND_PX - 24,
});

/** splitCompare: vertical divider between the two panels. */
export const SPLIT_X = 0.44;
export const splitPanels = (): [Rect, Rect] => {
  const top = (HUD.stageTop + 0.01) * H;
  return [
    { x0: SAFE.left + 6, y0: top, x1: SPLIT_X * W - 10, y1: GROUND_PX },
    { x0: SPLIT_X * W + 10, y0: top, x1: SAFE.right - 6, y1: GROUND_PX },
  ];
};
/** Panel caption chips (HUD) at the top of each panel. */
export const splitCaptionBoxes = (): [Rect, Rect] =>
  splitPanels().map((p) => ({ x0: p.x0 + 8, y0: p.y0 + 8, x1: p.x1 - 8, y1: p.y0 + 70 })) as [Rect, Rect];

/** timelineStrip: HUD band holding the year ticks, just under the stage top. */
export const timelineStripBox = (): Rect => ({
  x0: SAFE.left + 10,
  y0: (HUD.stageTop + 0.005) * H,
  x1: SAFE.right - 10,
  y1: (HUD.stageTop + 0.075) * H,
});

/** Compositions whose images are shown one after another in the same spot. */
export const SEQUENTIAL_IMAGES = new Set<CompositionName>(["archivalReveal"]);

/** Decorative background crowd (not linted: drawn behind everything, faceless, small). */
export const crowdFigures = (seed: number) =>
  [0.12, 0.26, 0.4, 0.54, 0.68, 0.8].map((x, i) => ({
    x: x + (((seed + i * 7) % 5) - 2) * 0.006,
    y: 0.705 - (i % 2) * 0.012,
    scale: 0.46 + ((seed + i) % 3) * 0.03,
    flip: i % 2 === 1,
  }));
