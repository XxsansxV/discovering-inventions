/**
 * Layout metadata for every prop (pure data: no React), shared by the renderer
 * (src/props/index.tsx) and the Node converter (scripts/lib/convert.ts).
 */
import type { PropName } from "../catalog.ts";

export type PropPlacement = "grounded" | "floating" | "held";

export type PropLayoutMeta = {
  defaultPlacement: "grounded" | "floating";
  /** Hero presence multiplier so key invention props command real storytelling weight. */
  heroBoost: number;
  /** Fraction down the 200x200 viewBox where the prop touches the floor. */
  groundBottomFrac: number;
  /** Visual height fraction occupied by the prop (used when stacking grounded props). */
  bodyHeightFrac: number;
  /** Optional left-side iron ring anchor (in 0..1 viewBox coords) for tethered ropes. */
  ringOffset?: { x: number; y: number };
  /** Show a subtle flat editorial diagram circle behind floating concept props. */
  diagramHalo?: boolean;
};

export const PROP_META: Record<PropName, PropLayoutMeta> = {
  wheel: { defaultPlacement: "floating", heroBoost: 1.32, groundBottomFrac: 0.9, bodyHeightFrac: 0.8, diagramHalo: true },
  solidWheel: { defaultPlacement: "floating", heroBoost: 1.38, groundBottomFrac: 0.9, bodyHeightFrac: 0.8, diagramHalo: true },
  pottersWheel: { defaultPlacement: "grounded", heroBoost: 1.48, groundBottomFrac: 0.92, bodyHeightFrac: 0.78 },
  clayLump: { defaultPlacement: "grounded", heroBoost: 1.36, groundBottomFrac: 0.92, bodyHeightFrac: 0.68 },
  sack: { defaultPlacement: "grounded", heroBoost: 1.22, groundBottomFrac: 0.91, bodyHeightFrac: 0.66, ringOffset: { x: 0.2, y: 0.62 } },
  rope: { defaultPlacement: "floating", heroBoost: 1.0, groundBottomFrac: 0.55, bodyHeightFrac: 0.2 },
  woodenCart: { defaultPlacement: "grounded", heroBoost: 1.54, groundBottomFrac: 0.9, bodyHeightFrac: 0.68 },
  spokedCart: { defaultPlacement: "grounded", heroBoost: 1.56, groundBottomFrac: 0.9, bodyHeightFrac: 0.72 },
  axle: { defaultPlacement: "floating", heroBoost: 1.38, groundBottomFrac: 0.85, bodyHeightFrac: 0.68, diagramHalo: true },
  lightbulb: { defaultPlacement: "floating", heroBoost: 1.12, groundBottomFrac: 0.92, bodyHeightFrac: 0.82 },
  gear: { defaultPlacement: "floating", heroBoost: 1.24, groundBottomFrac: 0.9, bodyHeightFrac: 0.8, diagramHalo: true },
  crate: { defaultPlacement: "grounded", heroBoost: 1.22, groundBottomFrac: 0.91, bodyHeightFrac: 0.68, ringOffset: { x: 0.14, y: 0.63 } },
  clayPot: { defaultPlacement: "floating", heroBoost: 1.12, groundBottomFrac: 0.88, bodyHeightFrac: 0.7 },
  stickyNote: { defaultPlacement: "floating", heroBoost: 1.08, groundBottomFrac: 0.82, bodyHeightFrac: 0.66 },
  questionMark: { defaultPlacement: "floating", heroBoost: 1.08, groundBottomFrac: 0.9, bodyHeightFrac: 0.8 },
  hammer: { defaultPlacement: "floating", heroBoost: 1.1, groundBottomFrac: 0.88, bodyHeightFrac: 0.72 },
  book: { defaultPlacement: "floating", heroBoost: 1.12, groundBottomFrac: 0.84, bodyHeightFrac: 0.6 },
  speechBubble: { defaultPlacement: "floating", heroBoost: 1.1, groundBottomFrac: 0.84, bodyHeightFrac: 0.7 },
  boulder: { defaultPlacement: "grounded", heroBoost: 1.38, groundBottomFrac: 0.91, bodyHeightFrac: 0.68, ringOffset: { x: 0.16, y: 0.66 } },
  magnifyingGlass: { defaultPlacement: "floating", heroBoost: 1.16, groundBottomFrac: 0.9, bodyHeightFrac: 0.8 },
  zipper: { defaultPlacement: "floating", heroBoost: 1.44, groundBottomFrac: 0.92, bodyHeightFrac: 0.84, diagramHalo: true },
  claspLocker: { defaultPlacement: "floating", heroBoost: 1.38, groundBottomFrac: 0.9, bodyHeightFrac: 0.82, diagramHalo: true },
  buttonBoot: { defaultPlacement: "grounded", heroBoost: 1.36, groundBottomFrac: 0.91, bodyHeightFrac: 0.78 },
  jacket: { defaultPlacement: "floating", heroBoost: 1.34, groundBottomFrac: 0.9, bodyHeightFrac: 0.8 },
  patentDoc: { defaultPlacement: "floating", heroBoost: 1.24, groundBottomFrac: 0.88, bodyHeightFrac: 0.76 },
  scissors: { defaultPlacement: "floating", heroBoost: 1.42, groundBottomFrac: 0.9, bodyHeightFrac: 0.78, diagramHalo: true },
  springScissors: { defaultPlacement: "floating", heroBoost: 1.42, groundBottomFrac: 0.9, bodyHeightFrac: 0.76, diagramHalo: true },
  paperClip: { defaultPlacement: "floating", heroBoost: 1.44, groundBottomFrac: 0.88, bodyHeightFrac: 0.78, diagramHalo: true },
  toothbrush: { defaultPlacement: "floating", heroBoost: 1.42, groundBottomFrac: 0.88, bodyHeightFrac: 0.76, diagramHalo: true },
  safetyPin: { defaultPlacement: "floating", heroBoost: 1.44, groundBottomFrac: 0.88, bodyHeightFrac: 0.76, diagramHalo: true },
  microwave: { defaultPlacement: "grounded", heroBoost: 1.46, groundBottomFrac: 0.91, bodyHeightFrac: 0.72 },
  magnetron: { defaultPlacement: "floating", heroBoost: 1.4, groundBottomFrac: 0.9, bodyHeightFrac: 0.8, diagramHalo: true },
  petriDish: { defaultPlacement: "floating", heroBoost: 1.44, groundBottomFrac: 0.9, bodyHeightFrac: 0.8, diagramHalo: true },
  fungus: { defaultPlacement: "floating", heroBoost: 1.26, groundBottomFrac: 0.88, bodyHeightFrac: 0.76, diagramHalo: true },
  bacteria: { defaultPlacement: "floating", heroBoost: 1.26, groundBottomFrac: 0.88, bodyHeightFrac: 0.76, diagramHalo: true },
  pillBottle: { defaultPlacement: "floating", heroBoost: 1.34, groundBottomFrac: 0.9, bodyHeightFrac: 0.78 },
  burdockBurr: { defaultPlacement: "floating", heroBoost: 1.38, groundBottomFrac: 0.9, bodyHeightFrac: 0.8, diagramHalo: true },
  fabricLoop: { defaultPlacement: "floating", heroBoost: 1.32, groundBottomFrac: 0.88, bodyHeightFrac: 0.72, diagramHalo: true },
  hookLoopFastener: { defaultPlacement: "floating", heroBoost: 1.44, groundBottomFrac: 0.9, bodyHeightFrac: 0.82, diagramHalo: true },
  potato: { defaultPlacement: "floating", heroBoost: 1.26, groundBottomFrac: 0.84, bodyHeightFrac: 0.6 },
  potatoChip: { defaultPlacement: "floating", heroBoost: 1.34, groundBottomFrac: 0.82, bodyHeightFrac: 0.62 },
  knife: { defaultPlacement: "floating", heroBoost: 1.3, groundBottomFrac: 0.84, bodyHeightFrac: 0.44 },
  button: { defaultPlacement: "floating", heroBoost: 1.3, groundBottomFrac: 0.84, bodyHeightFrac: 0.66, diagramHalo: true },
  umbrella: { defaultPlacement: "floating", heroBoost: 1.42, groundBottomFrac: 0.93, bodyHeightFrac: 0.88 },
  fork: { defaultPlacement: "floating", heroBoost: 1.34, groundBottomFrac: 0.9, bodyHeightFrac: 0.8, diagramHalo: true },
  bicycle: { defaultPlacement: "grounded", heroBoost: 1.54, groundBottomFrac: 0.91, bodyHeightFrac: 0.6 },
  draisine: { defaultPlacement: "grounded", heroBoost: 1.52, groundBottomFrac: 0.905, bodyHeightFrac: 0.58 },
  airplane: { defaultPlacement: "floating", heroBoost: 1.56, groundBottomFrac: 0.74, bodyHeightFrac: 0.5 },
  wrightFlyer: { defaultPlacement: "floating", heroBoost: 1.56, groundBottomFrac: 0.74, bodyHeightFrac: 0.4 },
  elevatorPlatform: { defaultPlacement: "grounded", heroBoost: 1.56, groundBottomFrac: 0.92, bodyHeightFrac: 0.85 },
  safetyBrake: { defaultPlacement: "floating", heroBoost: 1.42, groundBottomFrac: 0.86, bodyHeightFrac: 0.74, diagramHalo: true },
};

/** Largest on-screen prop size in px (see getPropDisplaySize). */
export const PROP_DISPLAY_CAP = 370;

/** Effective rendered pixel size of a prop (hero boost, capped for phone framing). */
export const propDisplaySize = (name: string, rawSize = 220): number => {
  const meta = PROP_META[name as PropName];
  if (!meta) return rawSize;
  return Math.round(Math.min(PROP_DISPLAY_CAP, rawSize * meta.heroBoost));
};
