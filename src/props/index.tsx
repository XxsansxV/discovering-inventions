import React from "react";
import { evolvePath } from "@remotion/paths";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { comedicTugCurve } from "../components/Stickman";
import { COLORS, FONTS, LAYOUT, SPRINGS, TONES, type ColorName } from "../theme";

export type PropName =
  | "wheel"
  | "solidWheel"
  | "pottersWheel"
  | "clayLump"
  | "sack"
  | "rope"
  | "woodenCart"
  | "spokedCart"
  | "axle"
  | "lightbulb"
  | "gear"
  | "crate"
  | "clayPot"
  | "stickyNote"
  | "questionMark"
  | "hammer"
  | "book"
  | "speechBubble";

export const PROP_NAMES: PropName[] = [
  "wheel",
  "solidWheel",
  "pottersWheel",
  "clayLump",
  "sack",
  "rope",
  "woodenCart",
  "spokedCart",
  "axle",
  "lightbulb",
  "gear",
  "crate",
  "clayPot",
  "stickyNote",
  "questionMark",
  "hammer",
  "book",
  "speechBubble",
];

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
};

/** Helper to compute the effective rendered pixel size of a prop (clamped nicely for phone framing). */
export const getPropDisplaySize = (name: string, rawSize = 220): number => {
  const meta = PROP_META[name as PropName];
  if (!meta) return rawSize;
  return Math.round(Math.min(370, rawSize * meta.heroBoost));
};

/** Compute the exact screen-space center & iron-ring anchor of a prop (for tethered ropes). */
export const computePropScreenBox = (
  prop: {
    name: string;
    x: number;
    y: number;
    size?: number;
    placement?: PropPlacement;
    shudder?: boolean;
    stackOffsetPx?: number;
  },
  stageWidth: number,
  stageHeight: number,
  time: number,
) => {
  const meta = PROP_META[prop.name as PropName] ?? PROP_META.crate;
  const displaySize = getPropDisplaySize(prop.name, prop.size ?? 220);
  const placement = prop.placement ?? meta.defaultPlacement;
  const groundPx = LAYOUT.groundY * stageHeight;

  // Keep hero grounded props comfortably inside horizontal safe zones (right 15% UI band)
  const rawCenterX = prop.x * stageWidth;
  const maxRightX = stageWidth * (1 - LAYOUT.safe.right) + 34;
  const centerX =
    placement === "grounded"
      ? Math.min(rawCenterX, maxRightX - displaySize * 0.44)
      : rawCenterX;

  const centerY =
    placement === "grounded"
      ? groundPx - (prop.stackOffsetPx ?? 0) - (meta.groundBottomFrac - 0.5) * displaySize
      : prop.y * stageHeight;

  // Exact same comedic scrape displacement as Prop rendering
  const tug = prop.shudder ? comedicTugCurve(time) : 0;
  const scrapeX = prop.shudder ? -Math.max(0, (tug - 0.4) / 0.6) * 7 : 0;

  const ring = meta.ringOffset ?? { x: 0.14, y: 0.62 };
  const ringScreen = {
    x: centerX + scrapeX + (ring.x - 0.5) * displaySize,
    y: centerY + (ring.y - 0.5) * displaySize,
  };

  return { centerX: centerX + scrapeX, centerY, displaySize, ringScreen, placement };
};

const hashString = (value: string) => {
  let hash = 0;
  for (let i = 0; i < value.length; i++) hash = (hash * 31 + value.charCodeAt(i)) | 0;
  return Math.abs(hash);
};

type DrawingProps = {
  accent: string;
  sw: number;
  time: number;
  localFrame: number;
  shudder?: boolean;
  showHalo?: boolean;
};

const mkStroke = (sw: number) => ({
  stroke: COLORS.ink,
  strokeWidth: sw,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});

/** Subtle flat editorial diagram halo for floating conceptual props (zero gradients). */
const DiagramHalo: React.FC<{ r?: number }> = ({ r = 88 }) => (
  <g>
    <circle cx={100} cy={100} r={r} fill={TONES.paperWarm} opacity={0.58} />
    <circle
      cx={100}
      cy={100}
      r={r - 8}
      fill="none"
      stroke={TONES.inkFaint}
      strokeWidth={2.5}
      strokeDasharray="8 8"
      opacity={0.75}
    />
  </g>
);

/** Engineered 8-spoke wheel (200x200). */
const Wheel: React.FC<DrawingProps> = ({ accent, sw, localFrame, showHalo }) => {
  const s = mkStroke(sw);
  const roll = interpolate(localFrame, [0, 18], [-125, 0], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <g>
      {showHalo && <DiagramHalo r={92} />}
      <g transform={`rotate(${roll} 100 100)`}>
        <circle cx={100} cy={100} r={78} fill={TONES.paperWarm} {...s} />
        <circle cx={100} cy={100} r={62} fill={TONES.paperLight} {...s} strokeWidth={sw * 0.8} />
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4;
          return (
            <line
              key={i}
              x1={100 + Math.cos(a) * 18}
              y1={100 + Math.sin(a) * 18}
              x2={100 + Math.cos(a) * 62}
              y2={100 + Math.sin(a) * 62}
              {...s}
              strokeWidth={sw * 0.95}
            />
          );
        })}
        <circle cx={100} cy={100} r={20} fill={accent} {...s} />
        <circle cx={100} cy={100} r={7} fill={COLORS.ink} />
      </g>
    </g>
  );
};

/** Authentic ancient 3-plank tripartite solid wooden wheel with cross-battens & wooden dowels. */
const SolidWheel: React.FC<DrawingProps> = ({ accent, sw, localFrame, showHalo }) => {
  const s = mkStroke(sw);
  const roll = interpolate(localFrame, [0, 16], [-95, 0], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <g>
      {showHalo && <DiagramHalo r={92} />}
      <g transform={`rotate(${roll} 100 100)`}>
        {/* Heavy timber disc */}
        <circle cx={100} cy={100} r={78} fill={accent} {...s} />
        {/* Subtle lighter rim bevel arc */}
        <path
          d="M 42 54 A 70 70 0 0 1 154 48"
          fill="none"
          stroke={TONES.paperLight}
          strokeWidth={sw * 0.85}
          strokeLinecap="round"
          opacity={0.5}
        />
        {/* Tripartite 3-plank seams */}
        <path d="M 60 33 L 60 167 M 140 33 L 140 167" fill="none" {...s} strokeWidth={sw * 0.85} />
        {/* Wood grain accents */}
        <path
          d="M 40 78 Q 46 98 41 124 M 158 76 Q 152 100 157 126 M 86 44 L 86 68 M 114 132 L 114 158"
          fill="none"
          stroke={COLORS.ink}
          strokeWidth={sw * 0.55}
          strokeLinecap="round"
          opacity={0.35}
        />
        {/* Two horizontal wooden locking battens + dowels */}
        <rect x={44} y={56} width={112} height={14} rx={5} fill={TONES.paperWarm} {...s} strokeWidth={sw * 0.78} />
        <rect x={44} y={130} width={112} height={14} rx={5} fill={TONES.paperWarm} {...s} strokeWidth={sw * 0.78} />
        {[58, 100, 142].map((dx) => (
          <React.Fragment key={dx}>
            <circle cx={dx} cy={63} r={3.2} fill={COLORS.ink} />
            <circle cx={dx} cy={137} r={3.2} fill={COLORS.ink} />
          </React.Fragment>
        ))}
        {/* Square timber axle hub + center pin */}
        <rect x={80} y={80} width={40} height={40} rx={6} fill={TONES.paperLight} {...s} />
        <circle cx={100} cy={100} r={10} fill={COLORS.ink} />
        <circle cx={100} cy={100} r={4} fill={TONES.paperLight} />
      </g>
    </g>
  );
};

/** Tall grounded ancient kick-wheel pottery station — turntable sits right at waist crafting height! */
const PottersWheel: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  const spinX = Math.sin(time * 7.5) * 38;
  const spinX2 = Math.cos(time * 7.5) * 32;
  const potScaleX = 1 + Math.sin(time * 6.5) * 0.035;
  const arcPulse = 0.5 + 0.5 * Math.abs(Math.sin(time * 5));
  return (
    <g>
      {/* Crisp floor contact shadow */}
      <ellipse cx={100} cy={184} rx={68} ry={9} fill={COLORS.ink} opacity={0.13} />
      {/* Sturdy wooden kick-wheel base plinth & legs */}
      <path d="M 48 182 L 60 112 L 140 112 L 152 182" fill="none" stroke={COLORS.ink} strokeWidth={sw * 1.4} strokeLinecap="round" />
      <rect x={40} y={172} width={120} height={12} rx={5} fill={TONES.paperDeep} {...s} />
      {/* Lower heavy flywheel */}
      <ellipse cx={100} cy={156} rx={54} ry={13} fill={TONES.paperWarm} {...s} />
      <line
        x1={100 + spinX2 - 10}
        y1={158}
        x2={100 + spinX2 + 10}
        y2={158}
        stroke={COLORS.ink}
        strokeWidth={sw * 0.7}
        strokeLinecap="round"
        opacity={0.45}
      />
      {/* Central vertical timber spindle */}
      <rect x={90} y={84} width={20} height={72} rx={4} fill={TONES.paperLight} {...s} />
      {/* Wide rotating upper turntable */}
      <ellipse cx={100} cy={88} rx={72} ry={20} fill={accent} {...s} />
      <ellipse cx={100} cy={84} rx={68} ry={16} fill={accent} stroke={COLORS.ink} strokeWidth={sw * 0.75} />
      <line
        x1={100 + spinX - 14}
        y1={87}
        x2={100 + spinX + 14}
        y2={87}
        stroke={TONES.paperLight}
        strokeWidth={sw * 0.9}
        strokeLinecap="round"
        opacity={0.85}
      />
      {/* Clay pot actively forming on the turntable */}
      <g transform={`translate(100 80) scale(${potScaleX} ${1 / potScaleX}) translate(-100 -80)`}>
        <path
          d="M 74 82 Q 62 56 76 34 L 124 34 Q 138 56 126 82 Z"
          fill={TONES.paperLight}
          {...s}
        />
        <ellipse cx={100} cy={34} rx={24} ry={7.5} fill={TONES.paperWarm} {...s} strokeWidth={sw * 0.85} />
        <path d="M 72 56 Q 100 63 128 56" fill="none" stroke={TONES.inkSoft} strokeWidth={sw * 0.65} opacity={0.5} />
        <path d="M 76 44 Q 82 60 84 72" fill="none" stroke={TONES.paperWarm} strokeWidth={sw * 0.85} strokeLinecap="round" />
      </g>
      {/* Crisp animated spin motion arcs */}
      <g opacity={arcPulse} stroke={COLORS.ink} strokeWidth={sw * 0.78} fill="none" strokeLinecap="round">
        <path d="M 18 96 Q 42 114 74 112" />
        <path d="M 126 112 Q 158 114 182 96" />
        <path d="M 28 70 Q 34 62 44 60" opacity={0.6} />
        <path d="M 172 70 Q 166 62 156 60" opacity={0.6} />
      </g>
    </g>
  );
};

/** Grounded terracotta clay lump resting on a wooden potter's block at waist height. */
const ClayLump: React.FC<DrawingProps> = ({ accent, sw }) => {
  const s = mkStroke(sw);
  return (
    <g>
      <ellipse cx={100} cy={184} rx={62} ry={8.5} fill={COLORS.ink} opacity={0.13} />
      {/* Sturdy wooden potter's stool / workblock */}
      <path d="M 56 182 L 64 118 M 144 182 L 136 118 M 60 156 L 140 156" stroke={COLORS.ink} strokeWidth={sw * 1.4} strokeLinecap="round" />
      <rect x={42} y={108} width={116} height={18} rx={5} fill={TONES.paperWarm} {...s} />
      {/* Lumpy raw clay mound on top */}
      <path
        d="M 48 108 Q 42 74 66 64 Q 68 38 100 36 Q 130 34 140 58 Q 160 66 154 108 Z"
        fill={accent}
        {...s}
      />
      <path d="M 68 84 Q 98 76 130 86" fill="none" {...s} strokeWidth={sw * 0.75} opacity={0.5} />
      <path d="M 74 58 Q 92 48 112 54" fill="none" stroke={TONES.paperLight} strokeWidth={sw * 0.75} strokeLinecap="round" opacity={0.55} />
    </g>
  );
};

/** Heavy reinforced timber cargo crate with left-side iron pull-ring + friction dust on scrape! */
const Crate: React.FC<DrawingProps> = ({ accent, sw, time, shudder }) => {
  const s = mkStroke(sw);
  const tug = shudder ? comedicTugCurve(time) : 0;
  const scrapeP = shudder ? Math.max(0, (tug - 0.45) / 0.55) : 0;

  return (
    <g>
      {/* Heavy grounded floor shadow */}
      <ellipse cx={106} cy={182} rx={78} ry={10} fill={COLORS.ink} opacity={0.16} />

      {/* Friction dust puffs kicking up at bottom-left corner when scraped */}
      {scrapeP > 0.05 && (
        <g opacity={scrapeP * 0.55} fill={TONES.paperDeep} stroke={TONES.inkSoft} strokeWidth={sw * 0.55}>
          <circle cx={34 - scrapeP * 14} cy={176 - scrapeP * 8} r={7 + scrapeP * 5} />
          <circle cx={24 - scrapeP * 20} cy={182 - scrapeP * 4} r={5 + scrapeP * 4} />
          <circle cx={44 - scrapeP * 10} cy={183} r={4 + scrapeP * 3} />
        </g>
      )}

      {/* Main timber crate body */}
      <rect x={36} y={48} width={140} height={132} rx={7} fill={TONES.paperWarm} {...s} />
      {/* Wood slats */}
      <line x1={36} y1={92} x2={176} y2={92} stroke={TONES.inkSoft} strokeWidth={sw * 0.55} opacity={0.45} />
      <line x1={36} y1={136} x2={176} y2={136} stroke={TONES.inkSoft} strokeWidth={sw * 0.55} opacity={0.45} />
      {/* Cross brace planks */}
      <path d="M 48 72 L 164 156 M 164 72 L 48 156" fill="none" stroke={COLORS.ink} strokeWidth={sw * 1.1} opacity={0.85} />
      {/* Reinforced accent top & bottom timber beams */}
      <rect x={36} y={48} width={140} height={24} rx={5} fill={accent} {...s} />
      <rect x={36} y={156} width={140} height={24} rx={5} fill={TONES.paperDeep} {...s} />
      {/* Corner iron brackets */}
      {[
        [44, 56],
        [168, 56],
        [44, 168],
        [168, 168],
      ].map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r={4} fill={COLORS.ink} />
      ))}

      {/* Left-side iron anchor plate & pull ring (exact target for TetheredRope!) */}
      <rect x={30} y={114} width={10} height={24} rx={3} fill={COLORS.ink} />
      <circle cx={26} cy={126} r={9} fill="none" stroke={COLORS.ink} strokeWidth={sw * 1.1} />
    </g>
  );
};

/** Plump stitched burlap grain sack grounded on stage. */
const Sack: React.FC<DrawingProps> = ({ accent, sw }) => {
  const s = mkStroke(sw);
  return (
    <g>
      <ellipse cx={100} cy={182} rx={64} ry={9} fill={COLORS.ink} opacity={0.14} />
      <path d="M 74 42 L 86 64 L 114 64 L 126 42 Q 100 30 74 42 Z" fill={accent} {...s} />
      <path
        d="M 82 64 Q 36 86 38 148 Q 38 180 100 180 Q 162 180 162 148 Q 164 86 118 64 Z"
        fill={TONES.paperWarm}
        {...s}
      />
      {/* Cinched tie band */}
      <path d="M 74 66 L 126 66" fill="none" stroke={accent} strokeWidth={sw * 2.2} strokeLinecap="round" />
      <path d="M 74 66 L 126 66" fill="none" stroke={COLORS.ink} strokeWidth={sw * 0.7} strokeLinecap="round" />
      {/* Stitched patch & weight crease */}
      <rect x={112} y={108} width={28} height={24} rx={4} fill={TONES.paperLight} stroke={COLORS.ink} strokeWidth={sw * 0.7} />
      <path d="M 66 138 Q 100 150 134 138" fill="none" {...s} strokeWidth={sw * 0.7} opacity={0.45} />
    </g>
  );
};

/** Hero Mesopotamian planked wooden cart — rolls smoothly on ground with physics-matched wheels! */
const WoodenCart: React.FC<DrawingProps> = ({ accent, sw, localFrame }) => {
  const s = mkStroke(sw);
  const rollP = interpolate(localFrame, [0, 18], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const travelX = -68 * (1 - rollP);
  const spinDeg = ((68 * rollP) / 30) * (180 / Math.PI);
  const brakeTilt =
    localFrame >= 13 && localFrame < 23
      ? Math.sin(((localFrame - 13) / 10) * Math.PI) * 2.4
      : 0;

  return (
    <g transform={`translate(${travelX} 0)`}>
      {/* Grounded road contact shadow */}
      <ellipse cx={96} cy={180} rx={76} ry={9} fill={COLORS.ink} opacity={0.14} />

      {/* Cart body + cargo */}
      <g transform={`rotate(${brakeTilt} 96 150)`}>
        {/* Lashed cargo (crate + sack) */}
        <rect x={44} y={54} width={48} height={38} rx={4} fill={accent} {...s} />
        <path d="M 48 58 L 88 88 M 88 58 L 48 88" stroke={COLORS.ink} strokeWidth={sw * 0.7} opacity={0.6} />
        <path d="M 98 92 Q 96 60 120 60 Q 144 60 142 92 Z" fill={TONES.paperWarm} {...s} />
        {/* Planked wagon bed */}
        <rect x={28} y={90} width={128} height={42} rx={6} fill={TONES.paperLight} {...s} />
        <line x1={28} y1={104} x2={156} y2={104} stroke={COLORS.ink} strokeWidth={sw * 0.65} opacity={0.55} />
        <line x1={28} y1={118} x2={156} y2={118} stroke={COLORS.ink} strokeWidth={sw * 0.65} opacity={0.55} />
        {/* Corner posts */}
        <rect x={28} y={84} width={10} height={48} rx={3} fill={TONES.paperDeep} {...s} strokeWidth={sw * 0.8} />
        <rect x={146} y={84} width={10} height={48} rx={3} fill={TONES.paperDeep} {...s} strokeWidth={sw * 0.8} />
        {/* Pull tongue */}
        <path d="M 156 114 L 192 98" fill="none" stroke={COLORS.ink} strokeWidth={sw * 1.45} strokeLinecap="round" />
      </g>

      {/* Heavy axle beam */}
      <line x1={52} y1={150} x2={132} y2={150} stroke={COLORS.ink} strokeWidth={sw * 1.6} strokeLinecap="round" />

      {/* Twin tripartite solid wooden wheels */}
      {[58, 128].map((wx) => (
        <g key={wx} transform={`rotate(${spinDeg} ${wx} 150)`}>
          <circle cx={wx} cy={150} r={30} fill={accent} {...s} />
          <line x1={wx - 11} y1={122} x2={wx - 11} y2={178} stroke={COLORS.ink} strokeWidth={sw * 0.65} opacity={0.55} />
          <line x1={wx + 11} y1={122} x2={wx + 11} y2={178} stroke={COLORS.ink} strokeWidth={sw * 0.65} opacity={0.55} />
          <rect x={wx - 8} y={142} width={16} height={16} rx={3} fill={TONES.paperLight} {...s} strokeWidth={sw * 0.78} />
          <circle cx={wx} cy={150} r={3.5} fill={COLORS.ink} />
        </g>
      ))}
    </g>
  );
};

/** Hero lightweight spoked chariot — sleek, fast, proud 8-spoke wheel + trailing dust wisps! */
const SpokedCart: React.FC<DrawingProps> = ({ accent, sw, localFrame }) => {
  const s = mkStroke(sw);
  const rollP = interpolate(localFrame, [0, 16], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const travelX = -86 * (1 - rollP);
  // Wheel radius = 44 -> degrees = (distance / r) * (180 / PI)
  const spinDeg = ((86 * rollP) / 44) * (180 / Math.PI);
  const brakeTilt =
    localFrame >= 12 && localFrame < 22
      ? Math.sin(((localFrame - 12) / 10) * Math.PI) * 3.0
      : 0;
  const dustFade = interpolate(localFrame, [2, 16], [0.7, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <g transform={`translate(${travelX} 0)`}>
      {/* Grounded contact shadow */}
      <ellipse cx={86} cy={180} rx={68} ry={9} fill={COLORS.ink} opacity={0.14} />

      {/* Speed dust wisps trailing behind fast roll-in */}
      {dustFade > 0.02 && (
        <g opacity={dustFade} fill={TONES.paperDeep}>
          <circle cx={24} cy={172} r={10} />
          <circle cx={8} cy={166} r={7} />
          <circle cx={36} cy={178} r={6} />
        </g>
      )}

      {/* Sleek curved chariot body + wooden rail + draught pole */}
      <g transform={`rotate(${brakeTilt} 86 136)`}>
        <path
          d="M 134 114 Q 166 102 194 78"
          fill="none"
          stroke={COLORS.ink}
          strokeWidth={sw * 1.45}
          strokeLinecap="round"
        />
        {/* Yoke cross-bar */}
        <path d="M 186 72 L 198 84" stroke={COLORS.ink} strokeWidth={sw * 1.2} strokeLinecap="round" />
        {/* Chariot cab */}
        <path
          d="M 32 126 L 44 62 Q 94 46 134 78 L 138 126 Z"
          fill={accent}
          {...s}
        />
        {/* Decorative light accent stripe & top rail */}
        <path
          d="M 40 94 Q 88 86 136 100"
          fill="none"
          stroke={TONES.paperLight}
          strokeWidth={sw * 1.1}
          strokeLinecap="round"
          opacity={0.75}
        />
        <path
          d="M 44 62 Q 94 46 134 78"
          fill="none"
          stroke={COLORS.amber}
          strokeWidth={sw * 1.3}
          strokeLinecap="round"
        />
        {/* Floor platform */}
        <rect x={28} y={120} width={114} height={12} rx={5} fill={TONES.paperWarm} {...s} />
      </g>

      {/* Big engineered 8-spoke wheel */}
      <g transform={`rotate(${spinDeg} 86 136)`}>
        {/* Outer wooden felloe rim */}
        <circle cx={86} cy={136} r={44} fill={TONES.paperWarm} {...s} />
        <circle cx={86} cy={136} r={34} fill={TONES.paperLight} {...s} strokeWidth={sw * 0.78} />
        {/* 8 crisp spokes */}
        {Array.from({ length: 8 }, (_, i) => {
          const r = (i * Math.PI) / 4;
          return (
            <line
              key={i}
              x1={86 + Math.cos(r) * 11}
              y1={136 + Math.sin(r) * 11}
              x2={86 + Math.cos(r) * 34}
              y2={136 + Math.sin(r) * 34}
              {...s}
              strokeWidth={sw * 0.88}
            />
          );
        })}
        {/* Bronze/amber hub + axle cap */}
        <circle cx={86} cy={136} r={12} fill={COLORS.amber} {...s} />
        <circle cx={86} cy={136} r={4.5} fill={COLORS.ink} />
      </g>
    </g>
  );
};

/** Engineered 3/4 Wheel + Axle breakthrough diagram with rotational arrows. */
const Axle: React.FC<DrawingProps> = ({ accent, sw, localFrame, showHalo }) => {
  const s = mkStroke(sw);
  const settleTilt = interpolate(localFrame, [0, 14], [-10, 0], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <g>
      {showHalo && <DiagramHalo r={92} />}
      <g transform={`rotate(${settleTilt} 100 100)`}>
        {/* Rotational diagram arrows */}
        <g stroke={COLORS.amber} strokeWidth={sw * 0.9} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 32 34 Q 48 22 64 34" />
          <path d="M 56 28 L 65 34 L 58 41" />
          <path d="M 136 166 Q 152 178 168 166" />
          <path d="M 144 172 L 135 166 L 142 159" />
        </g>
        {/* Solid timber axle shaft */}
        <rect x={36} y={88} width={128} height={24} rx={7} fill={TONES.paperWarm} {...s} />
        <line x1={60} y1={96} x2={140} y2={96} stroke={TONES.paperLight} strokeWidth={sw * 0.7} strokeLinecap="round" opacity={0.75} />
        {/* Left & right 3/4 wheels */}
        {[44, 156].map((cx) => (
          <g key={cx}>
            <ellipse cx={cx} cy={100} rx={22} ry={58} fill={accent} {...s} />
            <ellipse cx={cx} cy={100} rx={15} ry={44} fill="none" stroke={COLORS.ink} strokeWidth={sw * 0.6} opacity={0.35} />
            <ellipse cx={cx} cy={100} rx={8} ry={18} fill={TONES.paperLight} {...s} strokeWidth={sw * 0.8} />
            <circle cx={cx} cy={100} r={3.5} fill={COLORS.ink} />
          </g>
        ))}
        {/* Locking wooden axle pins */}
        <rect x={68} y={80} width={8} height={40} rx={3} fill={COLORS.amber} {...s} strokeWidth={sw * 0.75} />
        <rect x={124} y={80} width={8} height={40} rx={3} fill={COLORS.amber} {...s} strokeWidth={sw * 0.75} />
      </g>
    </g>
  );
};

const Lightbulb: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  const pulse = 0.5 + 0.5 * Math.sin(time * 4.2);
  return (
    <g>
      <circle cx={100} cy={82} r={66 + pulse * 10} fill={TONES.amberSoft} opacity={0.55} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((angle, i) => {
        const rad = (angle * Math.PI) / 180;
        const r1 = 72 + (i % 2 === 0 ? pulse * 4 : (1 - pulse) * 4);
        const r2 = 90 + (i % 2 === 0 ? pulse * 6 : (1 - pulse) * 6);
        return (
          <line
            key={angle}
            x1={100 + Math.cos(rad) * r1}
            y1={82 + Math.sin(rad) * r1}
            x2={100 + Math.cos(rad) * r2}
            y2={82 + Math.sin(rad) * r2}
            stroke={accent}
            strokeWidth={sw * 0.95}
            strokeLinecap="round"
          />
        );
      })}
      <path
        d="M 100 22 Q 154 22 154 80 Q 154 116 122 140 L 122 160 L 78 160 L 78 140 Q 46 116 46 80 Q 46 22 100 22 Z"
        fill={accent}
        {...s}
      />
      <path d="M 68 64 Q 74 44 94 40" fill="none" stroke={TONES.paperLight} strokeWidth={sw * 0.9} strokeLinecap="round" opacity={0.85} />
      <path d="M 88 124 L 94 96 L 106 96 L 112 124" fill="none" stroke={COLORS.ink} strokeWidth={sw * 0.7} strokeLinecap="round" strokeLinejoin="round" opacity={0.55} />
      <path d="M 78 172 L 122 172 M 84 184 L 116 184" fill="none" {...s} />
    </g>
  );
};

const Gear: React.FC<DrawingProps> = ({ accent, sw, time, showHalo }) => {
  const s = mkStroke(sw);
  const angle = time * 32;
  return (
    <g>
      {showHalo && <DiagramHalo r={92} />}
      <g transform={`rotate(${angle} 100 100)`}>
        {Array.from({ length: 8 }, (_, i) => (
          <rect
            key={i}
            x={90}
            y={14}
            width={20}
            height={34}
            rx={5}
            fill={TONES.paperLight}
            {...s}
            transform={`rotate(${i * 45} 100 100)`}
          />
        ))}
        <circle cx={100} cy={100} r={60} fill={TONES.paperLight} {...s} />
        <circle cx={100} cy={100} r={42} fill={TONES.paperWarm} stroke="none" />
        <circle cx={100} cy={100} r={22} fill={accent} {...s} />
        <circle cx={100} cy={100} r={8} fill={COLORS.ink} />
      </g>
    </g>
  );
};

const ClayPot: React.FC<DrawingProps> = ({ accent, sw }) => {
  const s = mkStroke(sw);
  return (
    <g>
      <path d="M 60 68 Q 44 126 72 170 L 128 170 Q 156 126 140 68 Z" fill={TONES.paperWarm} {...s} />
      <rect x={48} y={44} width={104} height={28} rx={10} fill={accent} {...s} />
      <path d="M 62 104 Q 100 114 138 104" fill="none" stroke={accent} strokeWidth={sw * 1.1} strokeLinecap="round" />
      <path d="M 70 88 Q 78 122 82 148" fill="none" stroke={TONES.paperLight} strokeWidth={sw * 0.85} strokeLinecap="round" opacity={0.8} />
    </g>
  );
};

const StickyNote: React.FC<DrawingProps> = ({ accent, sw }) => {
  const s = mkStroke(sw);
  return (
    <g>
      <path d="M 44 36 L 156 36 L 156 128 L 128 156 L 44 156 Z" fill={accent} {...s} />
      <path d="M 156 128 L 128 128 L 128 156 Z" fill={TONES.paperLight} {...s} />
      <path d="M 64 68 L 132 68 M 64 92 L 120 92 M 64 116 L 108 116" fill="none" {...s} strokeWidth={sw * 0.72} />
    </g>
  );
};

const QuestionMark: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  const bob = Math.sin(time * 2.2) * 4.5;
  const tilt = Math.sin(time * 1.6) * 2.4;
  return (
    <g transform={`translate(0 ${bob}) rotate(${tilt} 100 100)`}>
      <circle cx={106} cy={106} r={78} fill={COLORS.ink} opacity={0.14} />
      <circle cx={100} cy={100} r={78} fill={TONES.paperLight} {...s} />
      <text
        x={100}
        y={148}
        textAnchor="middle"
        fontFamily={FONTS.display}
        fontWeight={800}
        fontSize={136}
        fill={accent}
        stroke={COLORS.ink}
        strokeWidth={3.2}
      >
        ?
      </text>
    </g>
  );
};

const Hammer: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  const period = 1.25;
  const u = (((time - 0.15) % period) + period) % period / period;
  const swing = time >= 0.15 && u < 0.42 ? Math.sin((u / 0.42) * Math.PI) * 14 : 0;
  return (
    <g transform={`rotate(${swing} 64 172)`}>
      <line x1={64} y1={172} x2={124} y2={76} {...s} strokeWidth={sw * 2.5} />
      <rect x={92} y={40} width={76} height={36} rx={8} fill={accent} {...s} transform="rotate(24 130 58)" />
      <circle cx={64} cy={172} r={8} fill={COLORS.ink} />
    </g>
  );
};

const Book: React.FC<DrawingProps> = ({ accent, sw }) => {
  const s = mkStroke(sw);
  return (
    <g>
      <rect x={36} y={48} width={128} height={108} rx={10} fill={TONES.paperLight} {...s} />
      <rect x={36} y={48} width={28} height={108} rx={6} fill={accent} {...s} />
      <path d="M 82 76 L 144 76 M 82 100 L 136 100 M 82 124 L 120 124" fill="none" {...s} strokeWidth={sw * 0.7} />
    </g>
  );
};

const SpeechBubble: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  return (
    <g>
      <path
        d="M 28 40 Q 28 24 44 24 L 156 24 Q 172 24 172 40 L 172 116 Q 172 132 156 132 L 88 132 L 60 164 L 64 132 L 44 132 Q 28 132 28 116 Z"
        fill={TONES.paperLight}
        {...s}
      />
      {[68, 100, 132].map((cx, i) => (
        <circle key={cx} cx={cx} cy={80 + Math.sin(time * 4.5 - i * 1.1) * 4.2} r={9.5} fill={accent} />
      ))}
    </g>
  );
};

/** Fallback standalone rope (used only if no character/target exists to tether to). */
const StandaloneRope: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const tug = comedicTugCurve(time);
  const sag = (1 - tug) * 14;
  return (
    <g>
      <path
        d={`M 12 104 Q 60 ${104 + sag} 100 ${104 + sag * 1.2} Q 140 ${104 + sag} 188 100`}
        fill="none"
        stroke={COLORS.ink}
        strokeWidth={sw * 2.4}
        strokeLinecap="round"
      />
      <path
        d={`M 12 104 Q 60 ${104 + sag} 100 ${104 + sag * 1.2} Q 140 ${104 + sag} 188 100`}
        fill="none"
        stroke={accent}
        strokeWidth={sw * 1.1}
        strokeLinecap="round"
        strokeDasharray="12 12"
      />
    </g>
  );
};

const DRAWINGS: Record<PropName, React.FC<DrawingProps>> = {
  wheel: Wheel,
  solidWheel: SolidWheel,
  pottersWheel: PottersWheel,
  clayLump: ClayLump,
  sack: Sack,
  rope: StandaloneRope,
  woodenCart: WoodenCart,
  spokedCart: SpokedCart,
  axle: Axle,
  lightbulb: Lightbulb,
  gear: Gear,
  crate: Crate,
  clayPot: ClayPot,
  stickyNote: StickyNote,
  questionMark: QuestionMark,
  hammer: Hammer,
  book: Book,
  speechBubble: SpeechBubble,
};

/**
 * Live physically-tethered rope drawn directly between a character's animated hands
 * and a heavy prop's iron pull-ring! Pulls dead-taut on tug peaks and sags naturally on rest.
 */
export const TetheredRope: React.FC<{
  from: { x: number; y: number };
  to: { x: number; y: number };
  enter?: "popIn" | "slideUp" | "drawIn" | "none";
  delay?: number;
  color?: ColorName;
}> = ({ from, to, enter = "drawIn", delay = 0, color = "amber" }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const time = frame / fps;
  const localFrame = enter === "none" ? frame : frame - delay;
  if (enter !== "none" && localFrame < 0) return null;

  const enterP =
    enter === "none"
      ? 1
      : Math.max(
          0,
          Math.min(1, spring({ frame: localFrame, fps, config: SPRINGS.snappy, durationInFrames: 12 })),
        );

  // Pulls dead-taut (sag = 3px) under load; droops gracefully (sag = 28px) during recovery
  const tug = comedicTugCurve(time);
  const sag = 28 * (1 - tug) + 3;
  const midX = (from.x + to.x) * 0.5;
  const midY = (from.y + to.y) * 0.5 + sag;

  const mainPath = `M ${from.x.toFixed(1)} ${from.y.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${to.x.toFixed(1)} ${to.y.toFixed(1)}`;
  const drawn = enter === "drawIn" ? evolvePath(enterP, mainPath) : undefined;

  // Short trailing rope end hanging behind the character's fists
  const dx = to.x - from.x;
  const tailDir = dx >= 0 ? -1 : 1;
  const tailPath = `M ${from.x.toFixed(1)} ${from.y.toFixed(1)} Q ${(from.x + tailDir * 24).toFixed(1)} ${(from.y + 8).toFixed(1)} ${(from.x + tailDir * 36).toFixed(1)} ${(from.y + 34).toFixed(1)}`;

  return (
    <svg
      width={width}
      height={height}
      style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "visible" }}
    >
      {/* Trailing rope end behind fists */}
      <path
        d={tailPath}
        fill="none"
        stroke={COLORS.ink}
        strokeWidth={11}
        strokeLinecap="round"
        opacity={enterP}
      />
      <path
        d={tailPath}
        fill="none"
        stroke={COLORS[color]}
        strokeWidth={5}
        strokeLinecap="round"
        strokeDasharray="9 9"
        opacity={enterP}
      />

      {/* Main taut/catenary tension rope */}
      <path
        d={mainPath}
        {...drawn}
        fill="none"
        stroke={COLORS.ink}
        strokeWidth={12}
        strokeLinecap="round"
      />
      <path
        d={mainPath}
        {...drawn}
        fill="none"
        stroke={COLORS[color]}
        strokeWidth={5.5}
        strokeLinecap="round"
        strokeDasharray="10 10"
      />

      {/* Rope knot firmly tied onto the crate's iron ring */}
      {enterP > 0.75 && (
        <circle
          cx={to.x}
          cy={to.y}
          r={7.5}
          fill={COLORS[color]}
          stroke={COLORS.ink}
          strokeWidth={4}
        />
      )}
    </svg>
  );
};

export type PropProps = {
  name: string;
  /** Center position as frame fractions. */
  x: number;
  y: number;
  size?: number;
  rotation?: number;
  enter?: "popIn" | "slideUp" | "drawIn" | "none";
  delay?: number;
  color?: ColorName;
  /** Physical placement override (defaults automatically per prop category). */
  placement?: PropPlacement;
  /** Exact screen-pixel center override (e.g. when held in a character's animated hands). */
  screenCenterOverride?: { x: number; y: number };
  /** Vertical pixel offset when stacking multiple grounded props. */
  stackOffsetPx?: number;
  /** Comedic heavy-tug scrape synced with Stickman pull/carry. */
  shudder?: boolean;
};

export const Prop: React.FC<PropProps> = ({
  name,
  x,
  y,
  size = 220,
  rotation,
  enter = "popIn",
  delay = 2,
  color = "amber",
  placement: placementProp,
  screenCenterOverride,
  stackOffsetPx = 0,
  shudder = false,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const Drawing = DRAWINGS[name as PropName];

  if (!Drawing) return null;

  const meta = PROP_META[name as PropName];
  const localFrame = enter === "none" ? frame : frame - delay;
  const time = frame / fps;

  if (enter !== "none" && localFrame < 0) {
    return null;
  }

  const p =
    enter === "none"
      ? 1
      : spring({
          frame: localFrame,
          fps,
          config: SPRINGS.bouncy,
          durationInFrames: enter === "drawIn" ? 14 : 11,
        });

  const clamped = Math.min(1.1, Math.max(0, p));
  const opacity = enter === "none" ? 1 : Math.min(1, clamped * 3.5);

  const landingSquash =
    enter !== "none" && enter !== "drawIn" && localFrame >= 6 && localFrame < 12
      ? Math.sin(((localFrame - 6) / 6) * Math.PI) * 0.055
      : 0;

  const baseScale =
    enter === "popIn" ? clamped : enter === "slideUp" ? 0.9 + 0.1 * clamped : 1;
  const scaleX = baseScale * (1 + landingSquash);
  const scaleY = baseScale * (1 - landingSquash);

  const lift = enter === "slideUp" ? (1 - Math.min(1, clamped)) * 60 : 0;
  const clip =
    enter === "drawIn"
      ? `inset(0 ${Math.max(0, 100 - 100 * Math.min(1, clamped))}% 0 0)`
      : undefined;

  const box = computePropScreenBox(
    {
      name,
      x,
      y,
      size,
      placement: placementProp,
      shudder,
      stackOffsetPx,
    },
    width,
    height,
    time,
  );

  const finalX = screenCenterOverride ? screenCenterOverride.x : box.centerX;
  const finalY = screenCenterOverride ? screenCenterOverride.y : box.centerY;
  const displaySize = box.displaySize;

  // Grounded props sit flat & level on the stage floor; floating props keep playful tilt
  const isGrounded = box.placement === "grounded" && !screenCenterOverride;
  const baseRot = rotation ?? (isGrounded ? 0 : (hashString(name) % 7) - 3);
  const tug = shudder ? comedicTugCurve(time) : 0;
  const gagTilt = shudder ? -Math.max(0, (tug - 0.45) / 0.55) * 1.4 : 0;

  // Normalized stroke width in 200x200 viewBox (~5px on screen regardless of prop size)
  const normalizedSw = Math.max(3.4, Math.min(6.2, (5.2 / displaySize) * 200));

  return (
    <div
      style={{
        position: "absolute",
        left: finalX,
        top: finalY,
        width: displaySize,
        height: displaySize,
        opacity,
        transform: `translate(-50%, -50%) translateY(${lift}px) rotate(${baseRot + gagTilt}deg) scale(${scaleX}, ${scaleY})`,
        clipPath: clip,
        pointerEvents: "none",
      }}
    >
      <svg width="100%" height="100%" viewBox="0 0 200 200" style={{ overflow: "visible" }}>
        <Drawing
          accent={COLORS[color]}
          sw={normalizedSw}
          time={time}
          localFrame={Math.max(0, localFrame)}
          shudder={shudder}
          showHalo={!isGrounded && !screenCenterOverride && Boolean(meta.diagramHalo)}
        />
      </svg>
    </div>
  );
};
