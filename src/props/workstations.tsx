import React from "react";
import { comedicTugCurve } from "../components/Stickman";
import { COLORS, TONES } from "../theme";
import { mkStroke, type DrawingProps } from "./shared";

/** Tall grounded ancient kick-wheel pottery station — turntable sits right at waist crafting height! */
export const PottersWheel: React.FC<DrawingProps> = ({ accent, sw, time }) => {
  const s = mkStroke(sw);
  const spinX = Math.sin(time * 7.5) * 38;
  const spinX2 = Math.cos(time * 7.5) * 32;
  const potScaleX = 1 + Math.sin(time * 6.5) * 0.035;
  const arcPulse = 0.5 + 0.5 * Math.abs(Math.sin(time * 5));
  return (
    <g>
      <ellipse cx={100} cy={184} rx={68} ry={9} fill={COLORS.ink} opacity={0.13} />
      <path d="M 48 182 L 60 112 L 140 112 L 152 182" fill="none" stroke={COLORS.ink} strokeWidth={sw * 1.4} strokeLinecap="round" />
      <rect x={40} y={172} width={120} height={12} rx={5} fill={TONES.paperDeep} {...s} />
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
      <rect x={90} y={84} width={20} height={72} rx={4} fill={TONES.paperLight} {...s} />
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
export const ClayLump: React.FC<DrawingProps> = ({ accent, sw }) => {
  const s = mkStroke(sw);
  return (
    <g>
      <ellipse cx={100} cy={184} rx={62} ry={8.5} fill={COLORS.ink} opacity={0.13} />
      <path d="M 56 182 L 64 118 M 144 182 L 136 118 M 60 156 L 140 156" stroke={COLORS.ink} strokeWidth={sw * 1.4} strokeLinecap="round" />
      <rect x={42} y={108} width={116} height={18} rx={5} fill={TONES.paperWarm} {...s} />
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

export const ClayPot: React.FC<DrawingProps> = ({ accent, sw }) => {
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

/** Heavy reinforced timber cargo crate with left-side iron pull-ring + friction dust on scrape! */
export const Crate: React.FC<DrawingProps> = ({ accent, sw, time, shudder }) => {
  const s = mkStroke(sw);
  const tug = shudder ? comedicTugCurve(time) : 0;
  const scrapeP = shudder ? Math.max(0, (tug - 0.45) / 0.55) : 0;

  return (
    <g>
      <ellipse cx={106} cy={182} rx={78} ry={10} fill={COLORS.ink} opacity={0.16} />

      {scrapeP > 0.05 && (
        <g opacity={scrapeP * 0.55} fill={TONES.paperDeep} stroke={TONES.inkSoft} strokeWidth={sw * 0.55}>
          <circle cx={34 - scrapeP * 14} cy={176 - scrapeP * 8} r={7 + scrapeP * 5} />
          <circle cx={24 - scrapeP * 20} cy={182 - scrapeP * 4} r={5 + scrapeP * 4} />
          <circle cx={44 - scrapeP * 10} cy={183} r={4 + scrapeP * 3} />
        </g>
      )}

      <rect x={36} y={48} width={140} height={132} rx={7} fill={TONES.paperWarm} {...s} />
      <line x1={36} y1={92} x2={176} y2={92} stroke={TONES.inkSoft} strokeWidth={sw * 0.55} opacity={0.45} />
      <line x1={36} y1={136} x2={176} y2={136} stroke={TONES.inkSoft} strokeWidth={sw * 0.55} opacity={0.45} />
      <path d="M 48 72 L 164 156 M 164 72 L 48 156" fill="none" stroke={COLORS.ink} strokeWidth={sw * 1.1} opacity={0.85} />
      <rect x={36} y={48} width={140} height={24} rx={5} fill={accent} {...s} />
      <rect x={36} y={156} width={140} height={24} rx={5} fill={TONES.paperDeep} {...s} />
      {[
        [44, 56],
        [168, 56],
        [44, 168],
        [168, 168],
      ].map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r={4} fill={COLORS.ink} />
      ))}

      <rect x={30} y={114} width={10} height={24} rx={3} fill={COLORS.ink} />
      <circle cx={26} cy={126} r={9} fill="none" stroke={COLORS.ink} strokeWidth={sw * 1.1} />
    </g>
  );
};

/** Plump stitched burlap grain sack grounded on stage. */
export const Sack: React.FC<DrawingProps> = ({ accent, sw }) => {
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
      <path d="M 74 66 L 126 66" fill="none" stroke={accent} strokeWidth={sw * 2.2} strokeLinecap="round" />
      <path d="M 74 66 L 126 66" fill="none" stroke={COLORS.ink} strokeWidth={sw * 0.7} strokeLinecap="round" />
      <rect x={112} y={108} width={28} height={24} rx={4} fill={TONES.paperLight} stroke={COLORS.ink} strokeWidth={sw * 0.7} />
      <path d="M 66 138 Q 100 150 134 138" fill="none" {...s} strokeWidth={sw * 0.7} opacity={0.45} />
    </g>
  );
};

/** Heavy stone boulder resting on wooden sled runners. */
export const Boulder: React.FC<DrawingProps> = ({ sw }) => {
  const s = mkStroke(sw);
  return (
    <g>
      <ellipse cx={102} cy={182} rx={78} ry={12} fill={COLORS.ink} opacity={0.14} />
      <path
        d="M 24 176 L 176 176 Q 186 176 190 166"
        fill="none"
        stroke={COLORS.ink}
        strokeWidth={sw * 1.4}
        strokeLinecap="round"
      />
      <path
        d="M 30 168 L 26 124 Q 30 78 68 56 Q 112 42 154 68 Q 178 96 176 146 L 166 170 Z"
        fill={TONES.paperDeep}
        {...s}
      />
      <path
        d="M 96 106 L 154 70 Q 176 98 174 146 L 164 168 L 76 168 Z"
        fill={TONES.inkFaint}
        opacity={0.75}
      />
      <path
        d="M 42 116 Q 48 82 78 66 Q 108 56 128 66 L 96 104 Z"
        fill={TONES.paperLight}
        opacity={0.7}
      />
      <path
        d="M 48 118 L 96 104 L 142 84 M 96 104 L 84 156 M 130 124 L 154 134"
        fill="none"
        stroke={TONES.inkSoft}
        strokeWidth={sw * 0.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 30 168 L 26 124 Q 30 78 68 56 Q 112 42 154 68 Q 178 96 176 146 L 166 170 Z"
        fill="none"
        {...s}
      />
      <ellipse cx={42} cy={176} rx={10} ry={6} fill={TONES.inkFaint} {...s} strokeWidth={sw * 0.72} />
      <ellipse cx={162} cy={177} rx={8} ry={5} fill={TONES.paperDeep} {...s} strokeWidth={sw * 0.72} />
    </g>
  );
};

/** Fallback standalone rope (used only if no character/target exists to tether to). */
export const StandaloneRope: React.FC<DrawingProps> = ({ accent, sw, time }) => {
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
