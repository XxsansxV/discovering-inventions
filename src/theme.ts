/**
 * Single source of truth for the channel's visual identity.
 * Do not change palette, fonts, stroke weights or spring presets per-video.
 */
import { loadFont as loadPoppins } from "@remotion/google-fonts/Poppins";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";

const poppins = loadPoppins("normal", {
  weights: ["800"],
  subsets: ["latin"],
});

const inter = loadInter("normal", {
  weights: ["400", "600", "700"],
  subsets: ["latin"],
});

/** The six core colors. Never use pure black or pure white. */
export const COLORS = {
  paper: "#F6EFE3",
  ink: "#2B2B33",
  amber: "#F2A93B",
  teal: "#2A9D8F",
  coral: "#E76F51",
  night: "#1F2A44",
} as const;

export type ColorName = keyof typeof COLORS;

/** Flat-vector skin tones (only used by FlatPerson, never by Stickman). */
export const SKIN_TONES = [
  "#F2C9A8",
  "#E8B48C",
  "#C98D62",
  "#9C6644",
  "#6F4530",
] as const;

export const FONTS = {
  /** Heavy rounded geometric sans for emphasis text, labels, years. */
  display: poppins.fontFamily,
  /** Clean sans for secondary text and small labels. */
  body: inter.fontFamily,
} as const;

/** Stroke weights, in px. */
export const STROKES = {
  character: 8,
  prop: 5,
  detail: 3,
  outline: 4,
} as const;

/** Only these three springs may be used anywhere in the project. */
export const SPRINGS = {
  soft: { damping: 20, stiffness: 90, mass: 1 },
  snappy: { damping: 16, stiffness: 140, mass: 0.9 },
  bouncy: { damping: 12, stiffness: 120, mass: 0.8 },
} as const;

export type SpringName = keyof typeof SPRINGS;

export const LAYOUT = {
  width: 1080,
  height: 1920,
  fps: 30,
  /** Feet / ground line, as a fraction of frame height. Keeps feet out of the bottom UI zone. */
  groundY: 0.8,
  /** Caption block top, as a fraction of frame height (62-70% band). */
  captionY: 0.64,
  /** Platform UI safe zones, as fractions of the frame. */
  safe: {
    top: 0.1,
    bottom: 0.2,
    right: 0.15,
    left: 0.03,
  },
  /** Horizontal content margin used by text, cards and callouts. */
  marginX: 72,
} as const;

/** The one soft drop-shadow level allowed in the channel. */
export const SHADOW = "0px 8px 12px rgba(43, 43, 51, 0.15)";

export const GRAIN = {
  opacity: 0.06,
} as const;

export const MOTION = {
  /** A scene may never be longer than this. */
  maxSceneMs: 5000,
  /** Big topic-change transitions are 8-12 frames. */
  transitionFrames: 10,
  /** Draw-on default. */
  drawFrames: 18,
  /** Text / prop pop-in. */
  popFrames: 8,
  /** Character pose changes. */
  poseFrames: 18,
} as const;

export const theme = {
  colors: COLORS,
  skinTones: SKIN_TONES,
  fonts: FONTS,
  strokes: STROKES,
  springs: SPRINGS,
  layout: LAYOUT,
  shadow: SHADOW,
  grain: GRAIN,
  motion: MOTION,
} as const;

export type Theme = typeof theme;
