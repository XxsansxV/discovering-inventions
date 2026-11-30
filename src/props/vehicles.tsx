import React from "react";
import { Easing, interpolate } from "remotion";
import { COLORS, TONES } from "../theme";
import { DiagramHalo, mkStroke, type DrawingProps } from "./shared";

/** Engineered 8-spoke wheel (200x200). */
export const Wheel: React.FC<DrawingProps> = ({ accent, sw, localFrame, showHalo }) => {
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
export const SolidWheel: React.FC<DrawingProps> = ({ accent, sw, localFrame, showHalo }) => {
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
        <circle cx={100} cy={100} r={78} fill={accent} {...s} />
        <path
          d="M 42 54 A 70 70 0 0 1 154 48"
          fill="none"
          stroke={TONES.paperLight}
          strokeWidth={sw * 0.85}
          strokeLinecap="round"
          opacity={0.5}
        />
        <path d="M 60 33 L 60 167 M 140 33 L 140 167" fill="none" {...s} strokeWidth={sw * 0.85} />
        <path
          d="M 40 78 Q 46 98 41 124 M 158 76 Q 152 100 157 126 M 86 44 L 86 68 M 114 132 L 114 158"
          fill="none"
          stroke={COLORS.ink}
          strokeWidth={sw * 0.55}
          strokeLinecap="round"
          opacity={0.35}
        />
        <rect x={44} y={56} width={112} height={14} rx={5} fill={TONES.paperWarm} {...s} strokeWidth={sw * 0.78} />
        <rect x={44} y={130} width={112} height={14} rx={5} fill={TONES.paperWarm} {...s} strokeWidth={sw * 0.78} />
        {[58, 100, 142].map((dx) => (
          <React.Fragment key={dx}>
            <circle cx={dx} cy={63} r={3.2} fill={COLORS.ink} />
            <circle cx={dx} cy={137} r={3.2} fill={COLORS.ink} />
          </React.Fragment>
        ))}
        <rect x={80} y={80} width={40} height={40} rx={6} fill={TONES.paperLight} {...s} />
        <circle cx={100} cy={100} r={10} fill={COLORS.ink} />
        <circle cx={100} cy={100} r={4} fill={TONES.paperLight} />
      </g>
    </g>
  );
};

/** Hero Mesopotamian planked wooden cart — rolls smoothly on ground with physics-matched wheels! */
export const WoodenCart: React.FC<DrawingProps> = ({ accent, sw, localFrame }) => {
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
      <ellipse cx={96} cy={180} rx={76} ry={9} fill={COLORS.ink} opacity={0.14} />

      <g transform={`rotate(${brakeTilt} 96 150)`}>
        <rect x={44} y={54} width={48} height={38} rx={4} fill={accent} {...s} />
        <path d="M 48 58 L 88 88 M 88 58 L 48 88" stroke={COLORS.ink} strokeWidth={sw * 0.7} opacity={0.6} />
        <path d="M 98 92 Q 96 60 120 60 Q 144 60 142 92 Z" fill={TONES.paperWarm} {...s} />
        <rect x={28} y={90} width={128} height={42} rx={6} fill={TONES.paperLight} {...s} />
        <line x1={28} y1={104} x2={156} y2={104} stroke={COLORS.ink} strokeWidth={sw * 0.65} opacity={0.55} />
        <line x1={28} y1={118} x2={156} y2={118} stroke={COLORS.ink} strokeWidth={sw * 0.65} opacity={0.55} />
        <rect x={28} y={84} width={10} height={48} rx={3} fill={TONES.paperDeep} {...s} strokeWidth={sw * 0.8} />
        <rect x={146} y={84} width={10} height={48} rx={3} fill={TONES.paperDeep} {...s} strokeWidth={sw * 0.8} />
        <path d="M 156 114 L 192 98" fill="none" stroke={COLORS.ink} strokeWidth={sw * 1.45} strokeLinecap="round" />
      </g>

      <line x1={52} y1={150} x2={132} y2={150} stroke={COLORS.ink} strokeWidth={sw * 1.6} strokeLinecap="round" />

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
export const SpokedCart: React.FC<DrawingProps> = ({ accent, sw, localFrame }) => {
  const s = mkStroke(sw);
  const rollP = interpolate(localFrame, [0, 16], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const travelX = -86 * (1 - rollP);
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
      <ellipse cx={86} cy={180} rx={68} ry={9} fill={COLORS.ink} opacity={0.14} />

      {dustFade > 0.02 && (
        <g opacity={dustFade} fill={TONES.paperDeep}>
          <circle cx={24} cy={172} r={10} />
          <circle cx={8} cy={166} r={7} />
          <circle cx={36} cy={178} r={6} />
        </g>
      )}

      <g transform={`rotate(${brakeTilt} 86 136)`}>
        <path
          d="M 134 114 Q 166 102 194 78"
          fill="none"
          stroke={COLORS.ink}
          strokeWidth={sw * 1.45}
          strokeLinecap="round"
        />
        <path d="M 186 72 L 198 84" stroke={COLORS.ink} strokeWidth={sw * 1.2} strokeLinecap="round" />
        <path
          d="M 32 126 L 44 62 Q 94 46 134 78 L 138 126 Z"
          fill={accent}
          {...s}
        />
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
        <rect x={28} y={120} width={114} height={12} rx={5} fill={TONES.paperWarm} {...s} />
      </g>

      <g transform={`rotate(${spinDeg} 86 136)`}>
        <circle cx={86} cy={136} r={44} fill={TONES.paperWarm} {...s} />
        <circle cx={86} cy={136} r={34} fill={TONES.paperLight} {...s} strokeWidth={sw * 0.78} />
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
        <circle cx={86} cy={136} r={12} fill={COLORS.amber} {...s} />
        <circle cx={86} cy={136} r={4.5} fill={COLORS.ink} />
      </g>
    </g>
  );
};

/** Engineered 3/4 Wheel + Axle breakthrough diagram with rotational arrows. */
export const Axle: React.FC<DrawingProps> = ({ accent, sw, localFrame, showHalo }) => {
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
        <g stroke={COLORS.amber} strokeWidth={sw * 0.9} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 32 34 Q 48 22 64 34" />
          <path d="M 56 28 L 65 34 L 58 41" />
          <path d="M 136 166 Q 152 178 168 166" />
          <path d="M 144 172 L 135 166 L 142 159" />
        </g>
        <rect x={36} y={88} width={128} height={24} rx={7} fill={TONES.paperWarm} {...s} />
        <line x1={60} y1={96} x2={140} y2={96} stroke={TONES.paperLight} strokeWidth={sw * 0.7} strokeLinecap="round" opacity={0.75} />
        {[44, 156].map((cx) => (
          <g key={cx}>
            <ellipse cx={cx} cy={100} rx={22} ry={58} fill={accent} {...s} />
            <ellipse cx={cx} cy={100} rx={15} ry={44} fill="none" stroke={COLORS.ink} strokeWidth={sw * 0.6} opacity={0.35} />
            <ellipse cx={cx} cy={100} rx={8} ry={18} fill={TONES.paperLight} {...s} strokeWidth={sw * 0.8} />
            <circle cx={cx} cy={100} r={3.5} fill={COLORS.ink} />
          </g>
        ))}
        <rect x={68} y={80} width={8} height={40} rx={3} fill={COLORS.amber} {...s} strokeWidth={sw * 0.75} />
        <rect x={124} y={80} width={8} height={40} rx={3} fill={COLORS.amber} {...s} strokeWidth={sw * 0.75} />
      </g>
    </g>
  );
};

export const Gear: React.FC<DrawingProps> = ({ accent, sw, time, showHalo }) => {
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
