import type { CatalogColorName } from "./catalog";
/**
 * Single source of truth for the channel's visual identity.
 * Do not change palette, fonts, stroke weights or spring presets per-video.
 */
import { continueRender, delayRender, staticFile } from "remotion";

/**
 * Self-hosted Poppins (700, 800) & Inter (400–700) fonts stored in `public/fonts/`.
 * Renders 100% deterministically and offline with zero external network latency.
 * License: SIL Open Font License 1.1.
 */
const loadSelfHostedFonts = () => {
  if (typeof document === "undefined" || typeof FontFace === "undefined") {
    return;
  }
  const handle = delayRender("Loading self-hosted Poppins & Inter fonts");
  const faces = [
    new FontFace("Poppins", `url(${staticFile("fonts/poppins-700.woff2")}) format("woff2")`, {
      weight: "700",
      style: "normal",
    }),
    new FontFace("Poppins", `url(${staticFile("fonts/poppins-800.woff2")}) format("woff2")`, {
      weight: "800",
      style: "normal",
    }),
    new FontFace("Inter", `url(${staticFile("fonts/inter-latin.woff2")}) format("woff2")`, {
      weight: "400 700",
      style: "normal",
    }),
  ];
  Promise.all(
    faces.map((face) =>
      face.load().then((loaded) => {
        document.fonts.add(loaded);
      }),
    ),
  )
    .catch((err) => {
      console.warn("[theme] Failed to load self-hosted font:", err);
    })
    .finally(() => {
      continueRender(handle);
    });
};

loadSelfHostedFonts();

/** The six core colors. Never use pure black or pure white. */
export const COLORS = {
  paper: "#F6EFE3",
  ink: "#2B2B33",
  amber: "#F2A93B",
  teal: "#2A9D8F",
  coral: "#E76F51",
  night: "#1F2A44",
} as const satisfies Record<CatalogColorName, string>;

export type ColorName = keyof typeof COLORS;

/**
 * Derived warm tonal surfaces & muted background inks.
 * Keeps background sets rich and atmospheric while guaranteeing foreground
 * characters, props and typography pop effortlessly at phone size.
 */
export const TONES = {
  paperLight: "#FAF5EC",
  paperWarm: "#ECE1CD",
  paperDeep: "#DFD0B5",
  inkSoft: "#595968",
  inkMuted: "#87848C",
  inkFaint: "#BEB5A6",
  amberSoft: "#FAE4B7",
  tealSoft: "#C7E4DD",
  coralSoft: "#F6CFC2",
  nightMid: "#2B3A5C",
  nightLight: "#3F5178",
} as const;

/** Flat-vector skin tones (only used by FlatPerson, never by Stickman). */
export const SKIN_TONES = [
  "#F2C9A8",
  "#E8B48C",
  "#C98D62",
  "#9C6644",
  "#6F4530",
] as const;

export const FONTS = {
  /** Heavy rounded geometric sans for emphasis text, labels, years, captions. */
  display: "'Poppins', sans-serif",
  /** Clean sans for secondary text and small labels. */
  body: "'Inter', sans-serif",
} as const;

/** Stroke weights, in px. */
export const STROKES = {
  character: 8,
  prop: 5,
  detail: 3,
  outline: 4,
  background: 3.5,
} as const;

/** Only these three springs may be used anywhere in the project. */
export const SPRINGS = {
  soft: { damping: 20, stiffness: 90, mass: 1 },
  snappy: { damping: 16, stiffness: 150, mass: 0.85 },
  bouncy: { damping: 12, stiffness: 130, mass: 0.8 },
} as const;

export type SpringName = keyof typeof SPRINGS;

export const LAYOUT = {
  width: 1080,
  height: 1920,
  fps: 30,
  /**
   * Feet / ground line, as a fraction of frame height.
   * Raised slightly above the caption band so characters interact naturally with
   * props and captions never slice across character torsos.
   */
  groundY: 0.735,
  /** Caption block anchor (top fallback; Caption anchors cleanly above bottom 20%). */
  captionY: 0.725,
  /** Platform UI safe zones, as fractions of the frame. */
  safe: {
    top: 0.1,
    bottom: 0.2,
    right: 0.15,
    left: 0.03,
  },
  /** Horizontal content margin used by text, cards and callouts. */
  marginX: 64,
} as const;

/** Soft drop shadow (used lightly on archival photo frames). */
export const SHADOW = "0px 8px 12px rgba(43, 43, 51, 0.15)";

/** Crisp flat-editorial offset shadow for cards, captions, stamps and callouts. */
export const CARD_SHADOW = "5px 5px 0px rgba(43, 43, 51, 0.92)";

export const GRAIN = {
  opacity: 0.065,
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
  poseFrames: 16,
} as const;

export const theme = {
  colors: COLORS,
  tones: TONES,
  skinTones: SKIN_TONES,
  fonts: FONTS,
  strokes: STROKES,
  springs: SPRINGS,
  layout: LAYOUT,
  shadow: SHADOW,
  cardShadow: CARD_SHADOW,
  grain: GRAIN,
  motion: MOTION,
} as const;

export type Theme = typeof theme;
