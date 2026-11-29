import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS, SPRINGS, TONES, type ColorName } from "../theme";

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

type DrawingProps = {
  accent: string;
  sw: number;
  time: number;
};

const mkStroke = (sw: number) => ({
  stroke: COLORS.ink,
  strokeWidth: sw,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});

const Wheel: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  const angle = time * 42;
  return (
    <g transform={`rotate(${angle} 50 50)`}>
      <circle cx={50} cy={50} r={40} fill={TONES.paperLight} {...s} />
      <circle cx={50} cy={50} r={31} fill="none" {...s} strokeWidth={sw * 0.72} />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4;
        return (
          <line
            key={i}
            x1={50 + Math.cos(a) * 9}
            y1={50 + Math.sin(a) * 9}
            x2={50 + Math.cos(a) * 38}
            y2={50 + Math.sin(a) * 38}
            {...s}
          />
        );
      })}
      <circle cx={50} cy={50} r={10} fill={accent} {...s} />
      <circle cx={50} cy={50} r={3} fill={COLORS.ink} />
    </g>
  );
};

const Lightbulb: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  const pulse = 0.5 + 0.5 * Math.sin(time * 7);
  return (
    <g>
      <circle cx={50} cy={41} r={34 + pulse * 6} fill={TONES.amberSoft} opacity={0.55} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((angle, i) => {
        const rad = (angle * Math.PI) / 180;
        const r1 = 36 + (i % 2 === 0 ? pulse * 2.5 : (1 - pulse) * 2.5);
        const r2 = 46 + (i % 2 === 0 ? pulse * 3.5 : (1 - pulse) * 3.5);
        return (
          <line
            key={angle}
            x1={50 + Math.cos(rad) * r1}
            y1={41 + Math.sin(rad) * r1}
            x2={50 + Math.cos(rad) * r2}
            y2={41 + Math.sin(rad) * r2}
            stroke={accent}
            strokeWidth={sw * 0.95}
            strokeLinecap="round"
          />
        );
      })}
      <path
        d="M 50 11 Q 77 11 77 40 Q 77 58 61 70 L 61 80 L 39 80 L 39 70 Q 23 58 23 40 Q 23 11 50 11 Z"
        fill={accent}
        {...s}
      />
      {/* Crisp highlight arc + filament */}
      <path d="M 34 32 Q 37 22 47 20" fill="none" stroke={TONES.paperLight} strokeWidth={sw * 0.85} strokeLinecap="round" opacity={0.8} />
      <path d="M 44 62 L 47 48 L 53 48 L 56 62" fill="none" stroke={COLORS.ink} strokeWidth={sw * 0.65} strokeLinecap="round" strokeLinejoin="round" opacity={0.55} />
      <path d="M 39 86 L 61 86 M 42 92 L 58 92" fill="none" {...s} />
    </g>
  );
};

const Gear: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  const angle = time * 36;
  return (
    <g transform={`rotate(${angle} 50 50)`}>
      {Array.from({ length: 8 }, (_, i) => (
        <rect
          key={i}
          x={45}
          y={6}
          width={10}
          height={18}
          rx={2.5}
          fill={TONES.paperLight}
          {...s}
          transform={`rotate(${i * 45} 50 50)`}
        />
      ))}
      <circle cx={50} cy={50} r={31} fill={TONES.paperLight} {...s} />
      <circle cx={50} cy={50} r={21} fill={TONES.paperWarm} stroke="none" />
      <circle cx={50} cy={50} r={11} fill={accent} {...s} />
    </g>
  );
};

const Crate: React.FC<DrawingProps> = ({ accent, sw }) => {
  const s = mkStroke(sw);
  return (
    <g>
      <rect x={16} y={24} width={68} height={58} rx={4} fill={TONES.paperWarm} {...s} />
      <rect x={16} y={24} width={68} height={13} rx={2} fill={accent} {...s} />
      <path d="M 20 37 L 80 78 M 80 37 L 20 78" fill="none" {...s} strokeWidth={sw * 0.85} />
      <rect x={16} y={70} width={68} height={12} rx={2} fill={TONES.paperLight} {...s} />
    </g>
  );
};

const ClayPot: React.FC<DrawingProps> = ({ accent, sw }) => {
  const s = mkStroke(sw);
  return (
    <g>
      <path d="M 30 34 Q 24 62 37 84 L 63 84 Q 76 62 70 34 Z" fill={TONES.paperWarm} {...s} />
      <rect x={24} y={22} width={52} height={14} rx={5} fill={accent} {...s} />
      <path d="M 33 52 Q 50 57 67 52" fill="none" stroke={accent} strokeWidth={sw * 0.85} strokeLinecap="round" opacity={0.85} />
      <path d="M 36 44 Q 40 62 42 74" fill="none" stroke={TONES.paperLight} strokeWidth={sw * 0.7} strokeLinecap="round" opacity={0.75} />
    </g>
  );
};

const StickyNote: React.FC<DrawingProps> = ({ accent, sw }) => {
  const s = mkStroke(sw);
  return (
    <g>
      <path d="M 22 18 L 78 18 L 78 64 L 64 78 L 22 78 Z" fill={accent} {...s} />
      <path d="M 78 64 L 64 64 L 64 78 Z" fill={TONES.paperLight} {...s} />
      <path
        d="M 32 34 L 66 34 M 32 46 L 60 46 M 32 58 L 54 58"
        fill="none"
        {...s}
        strokeWidth={sw * 0.7}
      />
    </g>
  );
};

const QuestionMark: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  const bob = Math.sin(time * 3.8) * 3;
  const tilt = Math.sin(time * 2.6) * 5;
  return (
    <g transform={`translate(0 ${bob}) rotate(${tilt} 50 50)`}>
      <circle cx={53} cy={53} r={39} fill={COLORS.ink} opacity={0.14} />
      <circle cx={50} cy={50} r={39} fill={TONES.paperLight} {...s} />
      <text
        x={50}
        y={74}
        textAnchor="middle"
        fontFamily={FONTS.display}
        fontWeight={800}
        fontSize={68}
        fill={accent}
        stroke={COLORS.ink}
        strokeWidth={1.6}
      >
        ?
      </text>
    </g>
  );
};

const Hammer: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  const swing = Math.sin(time * 5.2) * 8;
  return (
    <g transform={`rotate(${swing} 32 86)`}>
      <line x1={32} y1={86} x2={62} y2={38} {...s} strokeWidth={sw * 2.5} />
      <rect
        x={46}
        y={20}
        width={38}
        height={18}
        rx={4}
        fill={accent}
        {...s}
        transform="rotate(24 65 29)"
      />
      <circle cx={32} cy={86} r={4} fill={COLORS.ink} />
    </g>
  );
};

const Book: React.FC<DrawingProps> = ({ accent, sw }) => {
  const s = mkStroke(sw);
  return (
    <g>
      <rect x={18} y={24} width={64} height={54} rx={5} fill={TONES.paperLight} {...s} />
      <rect x={18} y={24} width={14} height={54} rx={3} fill={accent} {...s} />
      <path
        d="M 41 38 L 72 38 M 41 50 L 68 50 M 41 62 L 60 62"
        fill="none"
        {...s}
        strokeWidth={sw * 0.68}
      />
    </g>
  );
};

const SpeechBubble: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  return (
    <g>
      <path
        d="M 14 20 Q 14 12 22 12 L 78 12 Q 86 12 86 20 L 86 58 Q 86 66 78 66 L 44 66 L 30 82 L 32 66 L 22 66 Q 14 66 14 58 Z"
        fill={TONES.paperLight}
        {...s}
      />
      {[34, 50, 66].map((cx, i) => (
        <circle
          key={cx}
          cx={cx}
          cy={40 + Math.sin(time * 6 - i * 1.1) * 3}
          r={4.8}
          fill={accent}
        />
      ))}
    </g>
  );
};

const SolidWheel: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  const rock = Math.sin(time * 2.4) * 14;
  return (
    <g transform={`rotate(${rock} 50 50)`}>
      <circle cx={50} cy={50} r={41} fill={accent} {...s} />
      <path d="M 28 16 L 28 84 M 72 16 L 72 84" fill="none" {...s} strokeWidth={sw * 0.78} />
      <path d="M 16 36 L 84 36 M 16 64 L 84 64" fill="none" {...s} strokeWidth={sw * 0.65} opacity={0.45} />
      {/* Subtle wooden rim highlight */}
      <path d="M 22 28 A 34 34 0 0 1 68 20" fill="none" stroke={TONES.paperLight} strokeWidth={sw * 0.7} strokeLinecap="round" opacity={0.55} />
      <rect x={42} y={42} width={16} height={16} rx={3} fill={TONES.paperLight} {...s} />
      <circle cx={50} cy={50} r={3.8} fill={COLORS.ink} />
    </g>
  );
};

const PottersWheel: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  // Lively spinning turntable highlight + subtle pot wobble
  const spinX = Math.sin(time * 8.5) * 18;
  const potScaleX = 1 + Math.sin(time * 9) * 0.04;
  const arcPulse = 0.45 + 0.55 * Math.abs(Math.sin(time * 6));
  return (
    <g>
      {/* Ground base shadow */}
      <ellipse cx={50} cy={89} rx={32} ry={5} fill={COLORS.ink} opacity={0.12} />
      {/* Base and spindle */}
      <rect x={22} y={78} width={56} height={10} rx={4} fill={TONES.paperWarm} {...s} />
      <rect x={45} y={48} width={10} height={30} fill={TONES.paperLight} {...s} />
      {/* Rotating flat turntable */}
      <ellipse cx={50} cy={49} rx={37} ry={11} fill={accent} {...s} />
      {/* Spinning surface tick marks */}
      <line
        x1={50 + spinX - 6}
        y1={51}
        x2={50 + spinX + 6}
        y2={51}
        stroke={TONES.paperLight}
        strokeWidth={sw * 0.8}
        strokeLinecap="round"
        opacity={0.75}
      />
      {/* Clay pot forming on top */}
      <g transform={`translate(50 46) scale(${potScaleX} ${1 / potScaleX}) translate(-50 -46)`}>
        <path d="M 37 46 Q 32 30 39 20 L 61 20 Q 68 30 63 46 Z" fill={TONES.paperLight} {...s} />
        <ellipse cx={50} cy={20} rx={11} ry={3.8} fill={TONES.paperWarm} {...s} strokeWidth={sw * 0.78} />
      </g>
      {/* Animated motion spin arcs */}
      <g opacity={arcPulse} stroke={COLORS.ink} strokeWidth={sw * 0.75} fill="none" strokeLinecap="round">
        <path d="M 11 56 Q 24 66 40 64" />
        <path d="M 60 64 Q 76 66 89 56" />
      </g>
    </g>
  );
};

const ClayLump: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  const squish = 1 + Math.sin(time * 3.5) * 0.025;
  return (
    <g transform={`translate(50 76) scale(${squish} ${1 / squish}) translate(-50 -76)`}>
      <path
        d="M 18 76 Q 14 54 28 46 Q 26 28 46 26 Q 64 22 72 38 Q 86 44 82 76 Z"
        fill={accent}
        {...s}
      />
      <path d="M 32 58 Q 48 52 66 60" fill="none" {...s} strokeWidth={sw * 0.75} opacity={0.55} />
      <path d="M 36 39 Q 46 34 56 38" fill="none" stroke={TONES.paperLight} strokeWidth={sw * 0.7} strokeLinecap="round" opacity={0.6} />
    </g>
  );
};

const Sack: React.FC<DrawingProps> = ({ accent, sw }) => {
  const s = mkStroke(sw);
  return (
    <g>
      <path d="M 38 20 L 44 30 L 56 30 L 62 20 Q 50 14 38 20 Z" fill={accent} {...s} />
      <path
        d="M 42 30 Q 20 42 20 72 Q 20 86 50 86 Q 80 86 80 72 Q 80 42 58 30 Z"
        fill={TONES.paperWarm}
        {...s}
      />
      <path d="M 37 31 L 63 31" fill="none" stroke={accent} strokeWidth={sw * 1.4} strokeLinecap="round" />
      <path d="M 34 62 Q 50 68 66 62" fill="none" {...s} strokeWidth={sw * 0.68} opacity={0.45} />
    </g>
  );
};

const Rope: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const sag = Math.sin(time * 4.2) * 3;
  return (
    <g>
      <path
        d={`M 6 52 Q 30 ${47 + sag} 50 ${52 - sag * 0.5} Q 70 ${57 + sag} 94 50`}
        fill="none"
        stroke={COLORS.ink}
        strokeWidth={sw * 2.4}
        strokeLinecap="round"
      />
      <path
        d={`M 6 52 Q 30 ${47 + sag} 50 ${52 - sag * 0.5} Q 70 ${57 + sag} 94 50`}
        fill="none"
        stroke={accent}
        strokeWidth={sw * 1.1}
        strokeLinecap="round"
        strokeDasharray="6 6"
      />
    </g>
  );
};

const WoodenCart: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  const bump = Math.abs(Math.sin(time * 5.2)) * 2.2;
  const spin = time * 65;
  return (
    <g>
      <ellipse cx={49} cy={87} rx={34} ry={4.5} fill={COLORS.ink} opacity={0.12} />
      <g transform={`translate(0 ${-bump})`}>
        <rect x={28} y={24} width={22} height={18} rx={2.5} fill={accent} {...s} />
        <rect x={54} y={28} width={20} height={14} rx={2.5} fill={TONES.paperWarm} {...s} />
        <rect x={16} y={40} width={66} height={22} rx={3.5} fill={TONES.paperLight} {...s} />
        <path d="M 16 51 L 82 51" fill="none" {...s} strokeWidth={sw * 0.72} />
        <path d="M 82 52 L 96 46" fill="none" {...s} strokeWidth={sw * 1.15} />
      </g>
      <line x1={28} y1={72} x2={70} y2={72} {...s} strokeWidth={sw * 1.15} />
      {[30, 68].map((wx) => (
        <g key={wx} transform={`rotate(${spin} ${wx} 72)`}>
          <circle cx={wx} cy={72} r={14} fill={accent} {...s} />
          <line x1={wx - 11} y1={72} x2={wx + 11} y2={72} stroke={COLORS.ink} strokeWidth={sw * 0.6} opacity={0.5} />
          <circle cx={wx} cy={72} r={4} fill={TONES.paperLight} {...s} strokeWidth={sw * 0.72} />
        </g>
      ))}
    </g>
  );
};

const SpokedCart: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  const bump = Math.abs(Math.sin(time * 7.5)) * 2.5;
  const spin = time * 140;
  return (
    <g>
      <ellipse cx={46} cy={89} rx={28} ry={4.5} fill={COLORS.ink} opacity={0.12} />
      <g transform={`translate(0 ${-bump})`}>
        <path d="M 20 56 L 26 28 Q 52 24 68 38 L 70 56 Z" fill={accent} {...s} />
        <path d="M 70 48 L 96 36" fill="none" {...s} strokeWidth={sw * 1.1} />
      </g>
      <g transform={`rotate(${spin} 44 68)`}>
        <circle cx={44} cy={68} r={20} fill={TONES.paperLight} {...s} />
        <circle cx={44} cy={68} r={14} fill="none" {...s} strokeWidth={sw * 0.62} />
        {[0, 45, 90, 135].map((d) => {
          const r = (d * Math.PI) / 180;
          return (
            <line
              key={d}
              x1={44 - Math.cos(r) * 18}
              y1={68 - Math.sin(r) * 18}
              x2={44 + Math.cos(r) * 18}
              y2={68 + Math.sin(r) * 18}
              {...s}
              strokeWidth={sw * 0.72}
            />
          );
        })}
        <circle cx={44} cy={68} r={4.5} fill={accent} {...s} />
      </g>
    </g>
  );
};

const Axle: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  const tilt = Math.sin(time * 3) * 4;
  return (
    <g transform={`rotate(${tilt} 50 50)`}>
      <rect x={20} y={44} width={60} height={12} rx={4} fill={TONES.paperLight} {...s} />
      <ellipse cx={22} cy={50} rx={12} ry={30} fill={accent} {...s} />
      <ellipse cx={22} cy={50} rx={4} ry={9} fill={TONES.paperLight} {...s} strokeWidth={sw * 0.75} />
      <ellipse cx={78} cy={50} rx={12} ry={30} fill={accent} {...s} />
      <ellipse cx={78} cy={50} rx={4} ry={9} fill={TONES.paperLight} {...s} strokeWidth={sw * 0.75} />
    </g>
  );
};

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
  /** Optional comedic shudder (e.g. heavy unmovable crate in a gag scene). */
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
  shudder = false,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const Drawing = DRAWINGS[name as PropName];

  if (!Drawing) return null;

  const localFrame = frame - delay;
  const time = frame / fps;

  // Before delay, animated props stay cleanly invisible (fixes the 80% pre-delay ghost bug!)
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

  const clamped = Math.min(1.12, Math.max(0, p));
  const opacity = enter === "none" ? 1 : Math.min(1, clamped * 3.5);

  const scale =
    enter === "popIn"
      ? clamped
      : enter === "slideUp"
        ? 0.88 + 0.12 * clamped
        : 1;
  const lift = enter === "slideUp" ? (1 - Math.min(1, clamped)) * 68 : 0;
  const clip =
    enter === "drawIn"
      ? `inset(0 ${Math.max(0, 100 - 100 * Math.min(1, clamped))}% 0 0)`
      : undefined;

  const baseRot = rotation ?? (hashString(name) % 7) - 3;
  // Subtle comedic rattle when shuddering (e.g., heavy crate gag)
  const gagShakeX = shudder ? Math.sin(time * 28) * 2.5 * Math.max(0, Math.sin(time * 4.2)) : 0;
  const gagRot = shudder ? Math.sin(time * 24) * 1.4 * Math.max(0, Math.sin(time * 4.2)) : 0;

  // Normalize stroke width relative to prop size so all props read with crisp ~4.8px channel lines
  const normalizedSw = Math.max(2.1, Math.min(3.5, (4.8 / size) * 100));

  return (
    <div
      style={{
        position: "absolute",
        left: x * width + gagShakeX,
        top: y * height,
        width: size,
        height: size,
        opacity,
        transform: `translate(-50%, -50%) translateY(${lift}px) rotate(${baseRot + gagRot}deg) scale(${scale})`,
        clipPath: clip,
        pointerEvents: "none",
      }}
    >
      <svg width="100%" height="100%" viewBox="0 0 100 100" style={{ overflow: "visible" }}>
        <Drawing accent={COLORS[color]} sw={normalizedSw} time={time} />
      </svg>
    </div>
  );
};
