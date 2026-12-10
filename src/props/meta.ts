/**
 * Layout metadata for every prop (pure data: no React), shared by the renderer
 * (src/props/index.tsx) and the Node converter (scripts/lib/convert.ts).
 */
import type { PropName, PropState } from "../catalog.ts";

export type PropPlacement = "grounded" | "floating" | "held";

export type PropLayoutMeta = {
  defaultPlacement: "grounded" | "floating";
  /** Hero presence multiplier so key invention props command real storytelling weight. */
  heroBoost: number;
  /** Fraction down the 200x200 viewBox where the prop touches the floor. */
  groundBottomFrac: number;
  /** Visual height fraction occupied by the prop (used when stacking grounded props). */
  bodyHeightFrac: number;
  /** Show a subtle flat editorial diagram circle behind floating concept props. */
  diagramHalo?: boolean;

  /* ---- Capabilities (REFACTOR_NOTES W6): the composition reads these, never prop names. ---- */
  /** Can be held: `grip` is the handle point in 0..1 viewBox coords; 1 or 2 hands; tilt when held. */
  holdable?: { grip: Pt; hands: 1 | 2; angle?: number; scale?: number; autoCarry?: boolean };
  /** Can be ridden: saddle and handlebar points, optional pedal crank (centre + radius), wheel radius. */
  rideable?: { seat: Pt; bar: Pt; crank?: Pt & { r: number }; wheelR: number };
  /** A character in the `build` pose next to it reaches for this point. */
  workstation?: { reach: Pt };
  /** A tether (rope) attaches to this ring when someone pulls. */
  pullable?: { ring: Pt };
  /** Draws as a rope between the puller's hands and the nearest pullable prop. */
  tether?: boolean;
  /** Shudders and scrapes during a gag beat. */
  shudderOnGag?: boolean;
  /** Preferred focal point for camera/FX when present (e.g. the eureka bulb). */
  focus?: boolean;
  /** Drawn states (first = default) driven by `state` actions. */
  states?: readonly PropState[];
  /**
   * Contacts the drawing animates after a state change (V17): `frame` frames after the change,
   * something hits at `at` (viewBox fractions). The FX layer draws an impact there, the SFX layer a thud.
   */
  contacts?: Partial<Record<PropState, { frame: number; at: Pt }>>;
};

export type Pt = { x: number; y: number };

export const PROP_META: Record<PropName, PropLayoutMeta> = {
  wheel: { defaultPlacement: "floating", heroBoost: 1.32, groundBottomFrac: 0.9, bodyHeightFrac: 0.8, holdable: { grip: { x: 0.26, y: 0.58 }, hands: 2, autoCarry: true } },
  solidWheel: { defaultPlacement: "floating", heroBoost: 1.38, groundBottomFrac: 0.9, bodyHeightFrac: 0.8, holdable: { grip: { x: 0.26, y: 0.58 }, hands: 2, autoCarry: true } },
  pottersWheel: { defaultPlacement: "grounded", heroBoost: 1.48, groundBottomFrac: 0.92, bodyHeightFrac: 0.78, workstation: { reach: { x: 0.5, y: 0.34 } } },
  clayLump: { defaultPlacement: "grounded", heroBoost: 1.36, groundBottomFrac: 0.92, bodyHeightFrac: 0.68, workstation: { reach: { x: 0.5, y: 0.32 } } },
  sack: { defaultPlacement: "grounded", heroBoost: 1.22, groundBottomFrac: 0.91, bodyHeightFrac: 0.79, pullable: { ring: { x: 0.2, y: 0.62 } }, shudderOnGag: true },
  rope: { defaultPlacement: "floating", heroBoost: 1.0, groundBottomFrac: 0.55, bodyHeightFrac: 0.2, tether: true },
  woodenCart: { defaultPlacement: "grounded", heroBoost: 1.54, groundBottomFrac: 0.9, bodyHeightFrac: 0.68 },
  spokedCart: { defaultPlacement: "grounded", heroBoost: 1.56, groundBottomFrac: 0.9, bodyHeightFrac: 0.72 },
  axle: { defaultPlacement: "floating", heroBoost: 1.38, groundBottomFrac: 0.85, bodyHeightFrac: 0.68, diagramHalo: true },
  lightbulb: { defaultPlacement: "floating", heroBoost: 1.12, groundBottomFrac: 0.92, bodyHeightFrac: 1.0, holdable: { grip: { x: 0.5, y: 0.9 }, hands: 1, scale: 0.6 }, states: ["on", "off"], focus: true },
  gear: { defaultPlacement: "floating", heroBoost: 1.24, groundBottomFrac: 0.9, bodyHeightFrac: 0.8, diagramHalo: true },
  crate: { defaultPlacement: "grounded", heroBoost: 1.22, groundBottomFrac: 0.91, bodyHeightFrac: 0.68, pullable: { ring: { x: 0.14, y: 0.63 } }, shudderOnGag: true, holdable: { grip: { x: 0.24, y: 0.56 }, hands: 2, scale: 0.75 } },
  clayPot: { defaultPlacement: "floating", heroBoost: 1.12, groundBottomFrac: 0.88, bodyHeightFrac: 0.7, holdable: { grip: { x: 0.3, y: 0.6 }, hands: 2, scale: 0.7 } },
  stickyNote: { defaultPlacement: "floating", heroBoost: 1.08, groundBottomFrac: 0.82, bodyHeightFrac: 0.66, holdable: { grip: { x: 0.3, y: 0.75 }, hands: 1, scale: 0.6 } },
  questionMark: { defaultPlacement: "floating", heroBoost: 1.08, groundBottomFrac: 0.9, bodyHeightFrac: 0.8 },
  hammer: { defaultPlacement: "floating", heroBoost: 1.1, groundBottomFrac: 0.88, bodyHeightFrac: 0.72, holdable: { grip: { x: 0.34, y: 0.84 }, hands: 1, angle: -20, scale: 0.7 } },
  book: { defaultPlacement: "floating", heroBoost: 1.12, groundBottomFrac: 0.84, bodyHeightFrac: 0.6, holdable: { grip: { x: 0.3, y: 0.62 }, hands: 2, scale: 0.7 } },
  speechBubble: { defaultPlacement: "floating", heroBoost: 1.1, groundBottomFrac: 0.84, bodyHeightFrac: 0.7 },
  boulder: { defaultPlacement: "grounded", heroBoost: 1.38, groundBottomFrac: 0.91, bodyHeightFrac: 0.68, pullable: { ring: { x: 0.16, y: 0.66 } } },
  magnifyingGlass: { defaultPlacement: "floating", heroBoost: 1.16, groundBottomFrac: 0.9, bodyHeightFrac: 0.8, holdable: { grip: { x: 0.8, y: 0.8 }, hands: 1, scale: 0.7 } },
  zipper: { defaultPlacement: "floating", heroBoost: 1.44, groundBottomFrac: 0.92, bodyHeightFrac: 0.84 },
  claspLocker: { defaultPlacement: "floating", heroBoost: 1.38, groundBottomFrac: 0.9, bodyHeightFrac: 0.82, shudderOnGag: true },
  buttonBoot: { defaultPlacement: "grounded", heroBoost: 1.36, groundBottomFrac: 0.91, bodyHeightFrac: 0.78 },
  jacket: { defaultPlacement: "floating", heroBoost: 1.34, groundBottomFrac: 0.98, bodyHeightFrac: 0.8, holdable: { grip: { x: 0.32, y: 0.3 }, hands: 2, scale: 0.75 } },
  patentDoc: { defaultPlacement: "floating", heroBoost: 1.24, groundBottomFrac: 0.88, bodyHeightFrac: 0.76, holdable: { grip: { x: 0.3, y: 0.6 }, hands: 2, scale: 0.7 } },
  scissors: { defaultPlacement: "floating", heroBoost: 1.42, groundBottomFrac: 0.78, bodyHeightFrac: 0.48, holdable: { grip: { x: 0.28, y: 0.52 }, hands: 1, scale: 0.6 } },
  springScissors: { defaultPlacement: "floating", heroBoost: 1.42, groundBottomFrac: 0.76, bodyHeightFrac: 0.47, holdable: { grip: { x: 0.28, y: 0.52 }, hands: 1, scale: 0.6 } },
  paperClip: { defaultPlacement: "floating", heroBoost: 1.44, groundBottomFrac: 0.88, bodyHeightFrac: 0.78 },
  toothbrush: { defaultPlacement: "floating", heroBoost: 1.42, groundBottomFrac: 0.74, bodyHeightFrac: 0.55, holdable: { grip: { x: 0.24, y: 0.68 }, hands: 1, scale: 0.6 } },
  safetyPin: { defaultPlacement: "floating", heroBoost: 1.44, groundBottomFrac: 0.77, bodyHeightFrac: 0.54 },
  microwave: { defaultPlacement: "grounded", heroBoost: 1.46, groundBottomFrac: 0.91, bodyHeightFrac: 0.72 },
  magnetron: { defaultPlacement: "floating", heroBoost: 1.4, groundBottomFrac: 0.82, bodyHeightFrac: 0.62, diagramHalo: true },
  petriDish: { defaultPlacement: "floating", heroBoost: 1.44, groundBottomFrac: 0.9, bodyHeightFrac: 0.8, holdable: { grip: { x: 0.3, y: 0.6 }, hands: 2, scale: 0.6 } },
  fungus: { defaultPlacement: "floating", heroBoost: 1.26, groundBottomFrac: 0.88, bodyHeightFrac: 0.76, diagramHalo: true },
  bacteria: { defaultPlacement: "floating", heroBoost: 1.26, groundBottomFrac: 0.76, bodyHeightFrac: 0.47, diagramHalo: true },
  pillBottle: { defaultPlacement: "floating", heroBoost: 1.34, groundBottomFrac: 0.9, bodyHeightFrac: 0.78, holdable: { grip: { x: 0.5, y: 0.6 }, hands: 1, scale: 0.55 } },
  burdockBurr: { defaultPlacement: "floating", heroBoost: 1.38, groundBottomFrac: 0.9, bodyHeightFrac: 0.8, diagramHalo: true },
  fabricLoop: { defaultPlacement: "floating", heroBoost: 1.32, groundBottomFrac: 0.81, bodyHeightFrac: 0.4, diagramHalo: true },
  hookLoopFastener: { defaultPlacement: "floating", heroBoost: 1.44, groundBottomFrac: 0.82, bodyHeightFrac: 0.63, diagramHalo: true },
  potato: { defaultPlacement: "floating", heroBoost: 1.26, groundBottomFrac: 0.84, bodyHeightFrac: 0.6, holdable: { grip: { x: 0.5, y: 0.55 }, hands: 1, scale: 0.55 } },
  potatoChip: { defaultPlacement: "floating", heroBoost: 1.34, groundBottomFrac: 0.82, bodyHeightFrac: 0.62, holdable: { grip: { x: 0.5, y: 0.6 }, hands: 1, scale: 0.5 } },
  knife: { defaultPlacement: "floating", heroBoost: 1.3, groundBottomFrac: 0.84, bodyHeightFrac: 0.44 },
  button: { defaultPlacement: "floating", heroBoost: 1.3, groundBottomFrac: 0.84, bodyHeightFrac: 0.66, holdable: { grip: { x: 0.5, y: 0.6 }, hands: 1, scale: 0.45 } },
  umbrella: { defaultPlacement: "floating", heroBoost: 1.42, groundBottomFrac: 0.93, bodyHeightFrac: 0.88, holdable: { grip: { x: 0.5, y: 0.8 }, hands: 1, scale: 0.85 }, states: ["open", "closed"] },
  fork: { defaultPlacement: "floating", heroBoost: 1.34, groundBottomFrac: 0.9, bodyHeightFrac: 0.8, holdable: { grip: { x: 0.35, y: 0.7 }, hands: 1, scale: 0.6 } },
  bicycle: { defaultPlacement: "grounded", heroBoost: 1.54, groundBottomFrac: 0.91, bodyHeightFrac: 0.6, rideable: { seat: { x: 0.41, y: 0.43 }, bar: { x: 0.74, y: 0.39 }, crank: { x: 0.48, y: 0.73, r: 0.085 }, wheelR: 0.175 } },
  draisine: { defaultPlacement: "grounded", heroBoost: 1.52, groundBottomFrac: 0.905, bodyHeightFrac: 0.58, rideable: { seat: { x: 0.47, y: 0.45 }, bar: { x: 0.75, y: 0.35 }, wheelR: 0.165 } },
  airplane: { defaultPlacement: "floating", heroBoost: 1.56, groundBottomFrac: 0.74, bodyHeightFrac: 0.5 },
  wrightFlyer: { defaultPlacement: "floating", heroBoost: 1.56, groundBottomFrac: 0.74, bodyHeightFrac: 0.4 },
  elevatorPlatform: { defaultPlacement: "grounded", heroBoost: 1.56, groundBottomFrac: 0.92, bodyHeightFrac: 0.85, states: ["idle", "cut"], contacts: { cut: { frame: 9, at: { x: 0.5, y: 0.8 } } } },
  safetyBrake: { defaultPlacement: "floating", heroBoost: 1.42, groundBottomFrac: 0.86, bodyHeightFrac: 0.74, diagramHalo: true, states: ["idle", "engaged"], contacts: { engaged: { frame: 6, at: { x: 0.5, y: 0.52 } } } },
};

/** Largest on-screen prop size in px (see getPropDisplaySize). */
/**
 * Sanity cap on a normal prop's rendered size (W18). It used to be 370 px, which kept thin or wide
 * art (Wright Flyer, airplane, bicycle) from ever reading big; the layout engine now decides the
 * size and this only stops absurd values.
 */
export const PROP_DISPLAY_CAP = 480;
/** Cap for a composition's hero prop (heroObjectCloseup, hook, diagramBoard): ~55 % of frame width. */
export const HERO_DISPLAY_CAP = 600;

/** Effective rendered pixel size of a prop (hero boost, capped for phone framing). */
export const propDisplaySize = (name: string, rawSize = 220, hero = false): number => {
  const meta = PROP_META[name as PropName];
  if (!meta) return rawSize;
  return Math.round(Math.min(hero ? HERO_DISPLAY_CAP : PROP_DISPLAY_CAP, rawSize * meta.heroBoost));
};
