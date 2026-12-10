import React from "react";
import { COLORS, TONES } from "../theme";
import { mkStroke, type DrawingProps } from "./shared";

/**
 * Whole russet potato with skin eyes, flat tonal shading and a paper highlight arc
 * (flat 2D editorial craft, 200x200 viewBox).
 */
export const Potato: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  // Calm slow bob (~0.35 Hz), never a nervous jitter.
  const bob = Math.sin(time * 2.2) * 1.8;

  return (
    <g transform={`translate(0 ${bob.toFixed(2)})`}>
      {/* Flat offset ground shadow */}
      <ellipse cx={104} cy={158} rx={55} ry={13} fill={COLORS.ink} opacity={0.13} />

      {/* Tuber body */}
      <path
        d="M 100 38
           C 128 38 152 56 158 84
           C 164 112 152 142 126 152
           C 104 160 78 156 60 142
           C 42 128 38 104 44 82
           C 50 60 70 38 100 38 Z"
        fill={TONES.paperWarm}
        {...s}
      />

      {/* Flat shading crescent along the lower-right */}
      <path
        d="M 126 152 C 152 142 164 112 158 84 C 155 99 148 118 132 132 C 118 144 106 148 126 152 Z"
        fill={TONES.paperDeep}
        stroke={TONES.inkSoft}
        strokeWidth={sw * 0.5}
        opacity={0.8}
      />

      {/* Left-side highlight arc */}
      <path
        d="M 58 74 Q 66 56 86 46"
        fill="none"
        stroke={TONES.paperLight}
        strokeWidth={sw * 0.62}
        strokeLinecap="round"
        opacity={0.95}
      />

      {/* Skin eyes: small dots with a tiny sprout dash */}
      <g fill={COLORS.ink} opacity={0.55}>
        <circle cx={84} cy={70} r={3} />
        <circle cx={120} cy={62} r={2.6} />
        <circle cx={132} cy={96} r={3} />
        <circle cx={70} cy={104} r={2.7} />
        <circle cx={110} cy={126} r={2.9} />
        <circle cx={90} cy={140} r={2.4} />
      </g>
      <g stroke={COLORS.ink} strokeWidth={sw * 0.42} strokeLinecap="round" opacity={0.45}>
        <path d="M 84 70 Q 88 66 90 62" fill="none" />
        <path d="M 132 96 Q 136 92 138 88" fill="none" />
        <path d="M 70 104 Q 66 101 64 97" fill="none" />
      </g>

      {/* Small accent freckles to tie to scene accent */}
      <g fill={accent} opacity={0.5}>
        <circle cx={100} cy={84} r={2.2} />
        <circle cx={96} cy={114} r={2} />
        <circle cx={124} cy={136} r={2.1} />
      </g>
    </g>
  );
};

/**
 * Single wavy potato crisp with flat amber shading, little fried bubbles and
 * a light paper highlight (flat 2D editorial craft, 200x200 viewBox).
 */
export const PotatoChip: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  // Gentle editorial wobble (~0.35 Hz).
  const wobble = Math.sin(time * 2.2) * 2.2;

  return (
    <g transform={`rotate(${wobble.toFixed(2)} 100 100)`}>
      {/* Flat offset ground shadow */}
      <ellipse cx={106} cy={162} rx={56} ry={12} fill={COLORS.ink} opacity={0.13} />

      {/* Crisp body: irregular wavy blob */}
      <path
        d="M 96 36
           C 120 30 146 44 154 64
           C 164 86 158 112 144 126
           C 132 140 110 152 88 150
           C 64 148 44 132 38 110
           C 32 90 38 66 54 52
           C 68 40 82 40 96 36 Z"
        fill={accent}
        {...s}
      />

      {/* Flat inner shading patch */}
      <path
        d="M 120 48 C 140 54 150 76 146 96 C 143 112 132 126 116 134
           C 128 118 136 100 132 82 C 129 66 126 56 120 48 Z"
        fill={COLORS.ink}
        opacity={0.12}
        stroke="none"
      />

      {/* Fried bubble pockets */}
      <g fill={TONES.paperLight} opacity={0.7}>
        <ellipse cx={78} cy={74} rx={9} ry={6.5} />
        <ellipse cx={112} cy={96} rx={7.5} ry={5.5} />
        <ellipse cx={66} cy={108} rx={6} ry={4.6} />
        <ellipse cx={104} cy={128} rx={5.5} ry={4.2} />
      </g>
      <g fill="none" stroke={COLORS.ink} strokeWidth={sw * 0.4} opacity={0.5}>
        <ellipse cx={78} cy={74} rx={9} ry={6.5} />
        <ellipse cx={112} cy={96} rx={7.5} ry={5.5} />
        <ellipse cx={66} cy={108} rx={6} ry={4.6} />
      </g>

      {/* Curl edge + paper highlight */}
      <path
        d="M 56 58 Q 72 44 96 40"
        fill="none"
        stroke={TONES.paperLight}
        strokeWidth={sw * 0.6}
        strokeLinecap="round"
        opacity={0.9}
      />
      <path
        d="M 44 118 Q 54 136 74 144"
        fill="none"
        stroke={COLORS.ink}
        strokeWidth={sw * 0.5}
        strokeLinecap="round"
        opacity={0.35}
      />
    </g>
  );
};

/**
 * Chef's knife with a warm wooden handle, steel blade and flat spine highlight
 * (flat 2D editorial craft, 200x200 viewBox).
 */
export const Knife: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  // Deliberate chopping tilt: one calm emphasis beat, not a fast flutter.
  const tilt = Math.sin(time * 2.2) * 2.6;

  return (
    <g transform={`rotate(${tilt.toFixed(2)} 100 120)`}>
      {/* Flat offset ground shadow */}
      <ellipse cx={104} cy={166} rx={58} ry={11} fill={COLORS.ink} opacity={0.13} />

      {/* Blade */}
      <path
        d="M 30 92 L 118 82 L 132 92 L 130 108 C 108 122 60 124 34 116 C 26 112 24 100 30 92 Z"
        fill={TONES.paperLight}
        {...s}
      />
      {/* Flat blade shading along the cutting edge */}
      <path
        d="M 34 116 C 60 124 108 122 130 108 L 126 116 C 104 128 58 128 34 118 Z"
        fill={TONES.paperDeep}
        stroke={TONES.inkSoft}
        strokeWidth={sw * 0.5}
      />
      {/* Blade spine highlight */}
      <path
        d="M 40 96 L 116 87"
        fill="none"
        stroke={TONES.paperLight}
        strokeWidth={sw * 0.55}
        strokeLinecap="round"
        opacity={0.9}
      />
      {/* Bolster */}
      <rect x={128} y={82} width={12} height={30} rx={3} fill={TONES.inkMuted} {...s} strokeWidth={sw * 0.8} />

      {/* Wooden handle */}
      <path
        d="M 140 84 L 170 80 C 176 79 180 84 180 90 L 180 102 C 180 108 176 112 170 112 L 140 112 Z"
        fill={accent}
        {...s}
      />
      {/* Handle wood seams + rivets */}
      <path d="M 150 84 L 150 112" fill="none" stroke={COLORS.ink} strokeWidth={sw * 0.45} opacity={0.5} />
      <path d="M 162 83 L 162 112" fill="none" stroke={COLORS.ink} strokeWidth={sw * 0.45} opacity={0.5} />
      <circle cx={146} cy={98} r={3.2} fill={TONES.paperLight} stroke={COLORS.ink} strokeWidth={sw * 0.5} />
      <circle cx={166} cy={96} r={3.2} fill={TONES.paperLight} stroke={COLORS.ink} strokeWidth={sw * 0.5} />
      {/* Handle highlight */}
      <path
        d="M 142 88 L 168 85"
        fill="none"
        stroke={TONES.paperLight}
        strokeWidth={sw * 0.5}
        strokeLinecap="round"
        opacity={0.6}
      />
    </g>
  );
};
