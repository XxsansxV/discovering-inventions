import React from "react";
import { COLORS, FONTS, TONES } from "../theme";
import { mkStroke, stateMix, type DrawingProps } from "./shared";

export const Lightbulb: React.FC<DrawingProps> = ({ accent, sw, time, state, fromState, stateT }) => {
  const s = mkStroke(sw);
  const pulse = 0.5 + 0.5 * Math.sin(time * 4.2);
  // on/off state: the glow, rays and warm glass fade together (with a quick flicker when switching on).
  const flicker = state === "on" && stateT !== undefined && stateT < 0.6 ? (Math.sin(stateT * 40) > 0 ? 1 : 0.35) : 1;
  const on = stateMix("on", state, fromState, stateT) * flicker;
  return (
    <g>
      <g opacity={on}>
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
      </g>
      <path
        d="M 100 22 Q 154 22 154 80 Q 154 116 122 140 L 122 160 L 78 160 L 78 140 Q 46 116 46 80 Q 46 22 100 22 Z"
        fill={TONES.paperLight}
        {...s}
      />
      <path
        d="M 100 22 Q 154 22 154 80 Q 154 116 122 140 L 122 160 L 78 160 L 78 140 Q 46 116 46 80 Q 46 22 100 22 Z"
        fill={accent}
        opacity={on}
        {...s}
      />
      <path d="M 68 64 Q 74 44 94 40" fill="none" stroke={TONES.paperLight} strokeWidth={sw * 0.9} strokeLinecap="round" opacity={0.85} />
      <path d="M 88 124 L 94 96 L 106 96 L 112 124" fill="none" stroke={COLORS.ink} strokeWidth={sw * 0.7} strokeLinecap="round" strokeLinejoin="round" opacity={0.55} />
      <path d="M 78 172 L 122 172 M 84 184 L 116 184" fill="none" {...s} />
    </g>
  );
};

export const StickyNote: React.FC<DrawingProps> = ({ accent, sw }) => {
  const s = mkStroke(sw);
  return (
    <g>
      <path d="M 44 36 L 156 36 L 156 128 L 128 156 L 44 156 Z" fill={accent} {...s} />
      <path d="M 156 128 L 128 128 L 128 156 Z" fill={TONES.paperLight} {...s} />
      <path d="M 64 68 L 132 68 M 64 92 L 120 92 M 64 116 L 108 116" fill="none" {...s} strokeWidth={sw * 0.72} />
    </g>
  );
};

export const QuestionMark: React.FC<DrawingProps> = ({ accent, sw, time }) => {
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

export const Hammer: React.FC<DrawingProps> = ({ accent, sw, time }) => {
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

export const Book: React.FC<DrawingProps> = ({ accent, sw }) => {
  const s = mkStroke(sw);
  return (
    <g>
      <rect x={36} y={48} width={128} height={108} rx={10} fill={TONES.paperLight} {...s} />
      <rect x={36} y={48} width={28} height={108} rx={6} fill={accent} {...s} />
      <path d="M 82 76 L 144 76 M 82 100 L 136 100 M 82 124 L 120 124" fill="none" {...s} strokeWidth={sw * 0.7} />
    </g>
  );
};

export const SpeechBubble: React.FC<DrawingProps> = ({ accent, sw, time }) => {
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

export const MagnifyingGlass: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  const bob = Math.sin(time * 2.1) * 4;
  const tilt = Math.sin(time * 1.5) * 4;
  return (
    <g transform={`translate(0 ${bob}) rotate(${tilt} 96 96)`}>
      <circle cx={90} cy={88} r={54} fill={COLORS.ink} opacity={0.12} />
      <path
        d="M 124 124 L 168 168"
        stroke={COLORS.ink}
        strokeWidth={sw * 4.4}
        strokeLinecap="round"
      />
      <path
        d="M 126 126 L 166 166"
        stroke={accent}
        strokeWidth={sw * 2.4}
        strokeLinecap="round"
      />
      <path
        d="M 118 118 L 130 130"
        stroke={TONES.paperWarm}
        strokeWidth={sw * 2.8}
        strokeLinecap="round"
      />
      <circle cx={84} cy={82} r={54} fill={COLORS.ink} {...s} />
      <circle cx={84} cy={82} r={43} fill={TONES.tealSoft} {...s} strokeWidth={sw * 0.7} />
      <path
        d="M 58 66 Q 66 52 84 50"
        fill="none"
        stroke={TONES.paperLight}
        strokeWidth={sw * 1.2}
        strokeLinecap="round"
      />
      <circle cx={56} cy={78} r={4} fill={TONES.paperLight} />
    </g>
  );
};

/** Official patent document sheet with technical schematic box & wax ribbon seal. */
export const PatentDoc: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  const bob = Math.sin(time * 1.9) * 3.5;
  return (
    <g transform={`translate(0 ${bob})`}>
      <rect x={44} y={28} width={120} height={152} rx={10} fill={COLORS.ink} opacity={0.14} />
      <rect x={36} y={20} width={120} height={152} rx={10} fill={TONES.paperLight} {...s} />
      <rect x={52} y={36} width={88} height={12} rx={4} fill={COLORS.ink} />
      <rect x={52} y={58} width={88} height={54} rx={6} fill={TONES.paperWarm} {...s} strokeWidth={sw * 0.72} />
      <path
        d="M 84 68 L 84 104 M 108 68 L 108 104 M 84 76 L 108 82 M 84 88 L 108 94"
        fill="none"
        stroke={COLORS.ink}
        strokeWidth={sw * 0.68}
        strokeLinecap="round"
      />
      <path
        d="M 54 126 L 98 126 M 54 140 L 90 140 M 54 154 L 84 154"
        fill="none"
        stroke={TONES.inkSoft}
        strokeWidth={sw * 0.75}
        strokeLinecap="round"
      />
      <path d="M 118 148 L 112 178 L 122 172 L 128 178 L 126 148 Z" fill={accent} {...s} strokeWidth={sw * 0.68} />
      <circle cx={123} cy={142} r={17} fill={accent} {...s} strokeWidth={sw * 0.85} />
      <circle cx={123} cy={142} r={9} fill={TONES.paperLight} stroke={COLORS.ink} strokeWidth={sw * 0.55} />
    </g>
  );
};
