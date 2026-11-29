import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS, SHADOW, SPRINGS, type ColorName } from "../theme";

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

const hashString = (value: string) => {
  let hash = 0;
  for (let i = 0; i < value.length; i++) hash = (hash * 31 + value.charCodeAt(i)) | 0;
  return Math.abs(hash);
};

const P = 2.4;
const stroke = {
  stroke: COLORS.ink,
  strokeWidth: P,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

type DrawingProps = { accent: string };

const Wheel: React.FC<DrawingProps> = ({ accent }) => (
  <g>
    <circle cx={50} cy={50} r={40} fill={COLORS.paper} {...stroke} />
    <circle cx={50} cy={50} r={30} fill="none" {...stroke} strokeWidth={1.8} />
    {Array.from({ length: 8 }, (_, i) => {
      const angle = (i * Math.PI) / 4;
      return (
        <line
          key={i}
          x1={50 + Math.cos(angle) * 9}
          y1={50 + Math.sin(angle) * 9}
          x2={50 + Math.cos(angle) * 38}
          y2={50 + Math.sin(angle) * 38}
          {...stroke}
        />
      );
    })}
    <circle cx={50} cy={50} r={10} fill={accent} {...stroke} />
  </g>
);

const Lightbulb: React.FC<DrawingProps> = ({ accent }) => (
  <g>
    {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => {
      const rad = (angle * Math.PI) / 180;
      return (
        <line
          key={angle}
          x1={50 + Math.cos(rad) * 38}
          y1={42 + Math.sin(rad) * 38}
          x2={50 + Math.cos(rad) * 48}
          y2={42 + Math.sin(rad) * 48}
          {...stroke}
          strokeWidth={2}
        />
      );
    })}
    <path
      d="M 50 10 Q 78 10 78 40 Q 78 58 62 70 L 62 80 L 38 80 L 38 70 Q 22 58 22 40 Q 22 10 50 10 Z"
      fill={accent}
      {...stroke}
    />
    <path d="M 38 86 L 62 86 M 40 92 L 60 92" fill="none" {...stroke} />
  </g>
);

const Gear: React.FC<DrawingProps> = ({ accent }) => (
  <g>
    {Array.from({ length: 8 }, (_, i) => (
      <rect
        key={i}
        x={46}
        y={6}
        width={8}
        height={18}
        rx={2}
        fill={COLORS.paper}
        {...stroke}
        transform={`rotate(${i * 45} 50 50)`}
      />
    ))}
    <circle cx={50} cy={50} r={30} fill={COLORS.paper} {...stroke} />
    <circle cx={50} cy={50} r={10} fill={accent} {...stroke} />
  </g>
);

const Crate: React.FC<DrawingProps> = ({ accent }) => (
  <g>
    <rect x={16} y={24} width={68} height={58} rx={3} fill={COLORS.paper} {...stroke} />
    <path d="M 16 24 L 84 82 M 84 24 L 16 82" fill="none" {...stroke} />
    <rect x={16} y={24} width={68} height={12} fill={accent} {...stroke} />
    <path d="M 16 70 L 84 70" fill="none" {...stroke} strokeWidth={1.8} />
  </g>
);

const ClayPot: React.FC<DrawingProps> = ({ accent }) => (
  <g>
    <path d="M 30 32 L 70 32 L 62 84 L 38 84 Z" fill={COLORS.paper} {...stroke} />
    <rect x={24} y={22} width={52} height={14} rx={4} fill={accent} {...stroke} />
    <path d="M 36 46 L 64 46" fill="none" {...stroke} strokeWidth={1.6} opacity={0.5} />
  </g>
);

const StickyNote: React.FC<DrawingProps> = ({ accent }) => (
  <g>
    <path d="M 22 18 L 78 18 L 78 64 L 64 78 L 22 78 Z" fill={accent} {...stroke} />
    <path d="M 78 64 L 64 64 L 64 78 Z" fill={COLORS.paper} {...stroke} />
    <path
      d="M 32 34 L 66 34 M 32 46 L 60 46 M 32 58 L 54 58"
      fill="none"
      {...stroke}
      strokeWidth={1.6}
    />
  </g>
);

const QuestionMark: React.FC<DrawingProps> = ({ accent }) => (
  <g>
    <circle cx={50} cy={50} r={40} fill={COLORS.paper} {...stroke} />
    <text
      x={50}
      y={76}
      textAnchor="middle"
      fontFamily={FONTS.display}
      fontWeight={800}
      fontSize={76}
      fill={accent}
      stroke={COLORS.ink}
      strokeWidth={1.2}
    >
      ?
    </text>
  </g>
);

const Hammer: React.FC<DrawingProps> = ({ accent }) => (
  <g>
    <line x1={32} y1={86} x2={62} y2={38} {...stroke} strokeWidth={7} />
    <rect
      x={46}
      y={20}
      width={38}
      height={18}
      rx={4}
      fill={accent}
      {...stroke}
      transform="rotate(24 65 29)"
    />
    <circle cx={32} cy={86} r={4} fill={COLORS.ink} />
  </g>
);

const Book: React.FC<DrawingProps> = ({ accent }) => (
  <g>
    <rect x={18} y={24} width={64} height={54} rx={4} fill={COLORS.paper} {...stroke} />
    <rect x={18} y={24} width={12} height={54} rx={3} fill={accent} {...stroke} />
    <path
      d="M 40 38 L 72 38 M 40 50 L 68 50 M 40 62 L 60 62"
      fill="none"
      {...stroke}
      strokeWidth={1.6}
    />
  </g>
);

const SpeechBubble: React.FC<DrawingProps> = ({ accent }) => (
  <g>
    <path
      d="M 14 20 Q 14 12 22 12 L 78 12 Q 86 12 86 20 L 86 58 Q 86 66 78 66 L 44 66 L 30 82 L 32 66 L 22 66 Q 14 66 14 58 Z"
      fill={COLORS.paper}
      {...stroke}
    />
    {[34, 50, 66].map((cx) => (
      <circle key={cx} cx={cx} cy={40} r={4.5} fill={accent} />
    ))}
  </g>
);

const SolidWheel: React.FC<DrawingProps> = ({ accent }) => (
  <g>
    <circle cx={50} cy={50} r={41} fill={accent} {...stroke} />
    <path d="M 28 16 L 28 84 M 72 16 L 72 84" fill="none" {...stroke} strokeWidth={1.8} />
    <path d="M 16 36 L 84 36 M 16 64 L 84 64" fill="none" {...stroke} strokeWidth={1.6} opacity={0.5} />
    <rect x={42} y={42} width={16} height={16} rx={2} fill={COLORS.paper} {...stroke} />
    <circle cx={50} cy={50} r={3.5} fill={COLORS.ink} />
  </g>
);

const PottersWheel: React.FC<DrawingProps> = ({ accent }) => (
  <g>
    {/* Base and spindle */}
    <rect x={22} y={78} width={56} height={10} rx={4} fill={COLORS.paper} {...stroke} />
    <rect x={45} y={48} width={10} height={30} fill={COLORS.paper} {...stroke} />
    {/* Rotating flat turntable */}
    <ellipse cx={50} cy={48} rx={36} ry={10} fill={accent} {...stroke} />
    {/* Clay pot forming on top */}
    <path d="M 38 46 Q 34 30 40 22 L 60 22 Q 66 30 62 46 Z" fill={COLORS.paper} {...stroke} />
    <ellipse cx={50} cy={22} rx={10} ry={3.5} fill={COLORS.paper} {...stroke} strokeWidth={1.8} />
    {/* Motion spin arcs */}
    <path d="M 14 56 Q 26 64 40 62" fill="none" {...stroke} strokeWidth={1.8} />
    <path d="M 60 62 Q 74 64 86 56" fill="none" {...stroke} strokeWidth={1.8} />
  </g>
);

const ClayLump: React.FC<DrawingProps> = ({ accent }) => (
  <g>
    <path
      d="M 18 76 Q 14 54 28 46 Q 26 28 46 26 Q 64 22 72 38 Q 86 44 82 76 Z"
      fill={accent}
      {...stroke}
    />
    <path d="M 32 58 Q 48 52 66 60" fill="none" {...stroke} strokeWidth={1.8} opacity={0.6} />
    <path d="M 38 40 Q 48 36 58 42" fill="none" {...stroke} strokeWidth={1.6} opacity={0.5} />
  </g>
);

const Sack: React.FC<DrawingProps> = ({ accent }) => (
  <g>
    <path d="M 38 20 L 44 30 L 56 30 L 62 20 Q 50 14 38 20 Z" fill={accent} {...stroke} />
    <path
      d="M 42 30 Q 20 42 20 72 Q 20 86 50 86 Q 80 86 80 72 Q 80 42 58 30 Z"
      fill={COLORS.paper}
      {...stroke}
    />
    <path d="M 38 30 L 62 30" fill="none" {...stroke} strokeWidth={3.5} />
    <path d="M 34 62 Q 50 68 66 62" fill="none" {...stroke} strokeWidth={1.6} opacity={0.5} />
  </g>
);

const Rope: React.FC<DrawingProps> = ({ accent }) => (
  <g>
    <path d="M 8 52 Q 30 46 50 52 Q 70 58 92 50" fill="none" stroke={COLORS.ink} strokeWidth={6} strokeLinecap="round" />
    <path d="M 8 52 Q 30 46 50 52 Q 70 58 92 50" fill="none" stroke={accent} strokeWidth={2.5} strokeLinecap="round" strokeDasharray="6 6" />
  </g>
);

const WoodenCart: React.FC<DrawingProps> = ({ accent }) => (
  <g>
    {/* Cargo */}
    <rect x={28} y={24} width={22} height={18} rx={2} fill={accent} {...stroke} />
    <rect x={54} y={28} width={20} height={14} rx={2} fill={COLORS.paper} {...stroke} />
    {/* Cart bed */}
    <rect x={16} y={40} width={66} height={22} rx={3} fill={COLORS.paper} {...stroke} />
    <path d="M 16 51 L 82 51" fill="none" {...stroke} strokeWidth={1.8} />
    {/* Pull tongue */}
    <path d="M 82 52 L 96 46" fill="none" {...stroke} strokeWidth={3} />
    {/* Solid wheels + axle */}
    <line x1={28} y1={72} x2={70} y2={72} {...stroke} strokeWidth={3} />
    <circle cx={30} cy={72} r={14} fill={accent} {...stroke} />
    <circle cx={30} cy={72} r={4} fill={COLORS.paper} {...stroke} strokeWidth={1.8} />
    <circle cx={68} cy={72} r={14} fill={accent} {...stroke} />
    <circle cx={68} cy={72} r={4} fill={COLORS.paper} {...stroke} strokeWidth={1.8} />
  </g>
);

const SpokedCart: React.FC<DrawingProps> = ({ accent }) => (
  <g>
    {/* Light curved body */}
    <path d="M 20 56 L 26 28 Q 52 24 68 38 L 70 56 Z" fill={accent} {...stroke} />
    {/* Harness shaft */}
    <path d="M 70 48 L 96 36" fill="none" {...stroke} strokeWidth={2.8} />
    {/* Lightweight spoked wheel */}
    <circle cx={44} cy={68} r={20} fill={COLORS.paper} {...stroke} />
    <circle cx={44} cy={68} r={14} fill="none" {...stroke} strokeWidth={1.5} />
    {[0, 45, 90, 135].map((deg) => {
      const r = (deg * Math.PI) / 180;
      return (
        <line
          key={deg}
          x1={44 - Math.cos(r) * 18}
          y1={68 - Math.sin(r) * 18}
          x2={44 + Math.cos(r) * 18}
          y2={68 + Math.sin(r) * 18}
          {...stroke}
          strokeWidth={1.8}
        />
      );
    })}
    <circle cx={44} cy={68} r={4.5} fill={accent} {...stroke} />
  </g>
);

const Axle: React.FC<DrawingProps> = ({ accent }) => (
  <g>
    {/* Connecting wooden axle */}
    <rect x={20} y={44} width={60} height={12} rx={4} fill={COLORS.paper} {...stroke} />
    {/* Two end wheels in 3/4 view */}
    <ellipse cx={22} cy={50} rx={12} ry={30} fill={accent} {...stroke} />
    <ellipse cx={22} cy={50} rx={4} ry={9} fill={COLORS.paper} {...stroke} strokeWidth={1.8} />
    <ellipse cx={78} cy={50} rx={12} ry={30} fill={accent} {...stroke} />
    <ellipse cx={78} cy={50} rx={4} ry={9} fill={COLORS.paper} {...stroke} strokeWidth={1.8} />
  </g>
);

const DRAWINGS: Record<PropName, React.FC<DrawingProps>> = {
  wheel: Wheel,
  solidWheel: SolidWheel,
  pottersWheel: PottersWheel,
  clayLump: ClayLump,
  sack: Sack,
  rope: Rope,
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
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const Drawing = DRAWINGS[name as PropName];

  if (!Drawing) return null;

  const p = spring({
    frame: frame - delay,
    fps,
    config: SPRINGS.bouncy,
    durationInFrames: 10,
  });
  const clamped = Math.min(1.12, Math.max(0, p));
  const scale = enter === "popIn" ? 0.8 + 0.2 * clamped : 1;
  const lift = enter === "slideUp" ? (1 - Math.min(1, clamped)) * 50 : 0;
  const clip =
    enter === "drawIn"
      ? `inset(0 ${100 - 100 * Math.min(1, clamped)}% 0 0)`
      : undefined;
  const rot = rotation ?? (hashString(name) % 7) - 3;

  return (
    <div
      style={{
        position: "absolute",
        left: x * width,
        top: y * height,
        width: size,
        height: size,
        transform: `translate(-50%, -50%) translateY(${lift}px) rotate(${rot}deg) scale(${scale})`,
        clipPath: clip,
        filter: `drop-shadow(${SHADOW})`,
        pointerEvents: "none",
      }}
    >
      <svg width="100%" height="100%" viewBox="0 0 100 100">
        <Drawing accent={COLORS[color]} />
      </svg>
    </div>
  );
};
