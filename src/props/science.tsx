import React from "react";
import { COLORS, TONES } from "../theme";
import { DiagramHalo, mkStroke, type DrawingProps } from "./shared";

/**
 * Top-down laboratory petri dish showing a Penicillium mold colony surrounded
 * by a clear bacteria-free inhibition zone (flat 2D editorial craft, 200x200 viewBox).
 */
export const PetriDish: React.FC<DrawingProps> = ({ accent, sw, time, showHalo }) => {
  const s = mkStroke(sw);
  // Subtle calm breathing pulse on the clear inhibition zone (~0.35 Hz)
  const pulse = Math.sin(time * 2.2) * 1.4;

  const colonies: Array<[number, number, number, string]> = [
    [135, 76, 6.5, COLORS.coral],
    [144, 102, 5.5, COLORS.amber],
    [134, 126, 7, COLORS.coral],
    [110, 141, 6, COLORS.amber],
    [82, 143, 5.5, COLORS.coral],
    [59, 130, 6.5, COLORS.amber],
    [120, 58, 5, COLORS.amber],
    [146, 118, 4.5, COLORS.coral],
  ];

  return (
    <g>
      {showHalo && <DiagramHalo r={90} />}

      {/* Flat offset shadow */}
      <circle cx={105} cy={107} r={68} fill={COLORS.ink} opacity={0.13} />

      {/* Outer glass petri dish rim */}
      <circle cx={100} cy={100} r={68} fill={TONES.paperLight} {...s} />
      {/* Inner agar medium */}
      <circle cx={100} cy={100} r={58} fill={TONES.paperWarm} stroke={TONES.inkSoft} strokeWidth={sw * 0.65} />

      {/* Clear zone of inhibition (zona bening) around the mold */}
      <circle
        cx={82}
        cy={86}
        r={29 + pulse}
        fill={TONES.paperLight}
        stroke={COLORS.teal}
        strokeWidth={sw * 0.62}
        strokeDasharray="6 5"
      />

      {/* Penicillium mold colony */}
      <path
        d="M 70 86 Q 68 74 80 73 Q 91 71 95 82 Q 98 94 86 98 Q 73 99 70 86 Z"
        fill={accent}
        {...s}
        strokeWidth={sw * 0.78}
      />
      <circle cx={81} cy={84} r={5.5} fill={TONES.paperLight} opacity={0.6} />
      <circle cx={88} cy={89} r={2.8} fill={COLORS.ink} opacity={0.45} />
      <circle cx={76} cy={88} r={2.4} fill={COLORS.ink} opacity={0.45} />

      {/* Bacterial colonies growing only outside the clear zone */}
      {colonies.map(([cx, cy, r, fill], idx) => (
        <circle key={idx} cx={cx} cy={cy} r={r} fill={fill} stroke={COLORS.ink} strokeWidth={sw * 0.58} />
      ))}

      {/* Curved glass rim highlight */}
      <path
        d="M 52 68 Q 68 46 96 42"
        fill="none"
        stroke={TONES.paperLight}
        strokeWidth={sw * 0.65}
        strokeLinecap="round"
        opacity={0.9}
      />
      <path
        d="M 148 132 Q 134 150 112 155"
        fill="none"
        stroke={TONES.paperLight}
        strokeWidth={sw * 0.45}
        strokeLinecap="round"
        opacity={0.75}
      />
    </g>
  );
};

/**
 * Stylized Penicillium fungus colony with branching spore-bearing conidiophores
 * (flat 2D editorial craft, 200x200 viewBox).
 */
export const Fungus: React.FC<DrawingProps> = ({ accent, sw, time, showHalo }) => {
  const s = mkStroke(sw);
  // Gentle calm sway (~0.35 Hz)
  const sway = Math.sin(time * 2.1) * 2.4;

  const spores: Array<[number, number, number]> = [
    [60, 62, 6],
    [72, 54, 6.5],
    [84, 60, 5.5],
    [98, 48, 7],
    [112, 54, 6.5],
    [126, 62, 6],
    [138, 72, 5.5],
    [54, 76, 5],
  ];

  return (
    <g>
      {showHalo && <DiagramHalo r={88} />}

      {/* Flat offset shadow */}
      <ellipse cx={104} cy={156} rx={52} ry={14} fill={COLORS.ink} opacity={0.13} />

      {/* Branching conidiophore stalks */}
      <g transform={`rotate(${sway} 100 144)`}>
        <path d="M 100 138 L 100 72" fill="none" {...s} strokeWidth={sw * 0.95} />
        <path d="M 100 108 Q 82 96 72 72" fill="none" {...s} strokeWidth={sw * 0.85} />
        <path d="M 100 104 Q 118 94 126 74" fill="none" {...s} strokeWidth={sw * 0.85} />
        <path d="M 100 84 Q 90 74 84 64" fill="none" {...s} strokeWidth={sw * 0.72} />
        <path d="M 100 82 Q 110 72 114 60" fill="none" {...s} strokeWidth={sw * 0.72} />

        {/* Spore bead cluster at tips */}
        {spores.map(([cx, cy, r], idx) => (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r={r}
            fill={idx % 2 === 0 ? accent : COLORS.teal}
            stroke={COLORS.ink}
            strokeWidth={sw * 0.65}
          />
        ))}
      </g>

      {/* Soft scalloped mycelium cushion base */}
      <path
        d="M 48 148 Q 46 130 68 128 Q 82 118 102 122 Q 124 118 136 130 Q 154 134 150 148 Q 148 158 100 158 Q 50 158 48 148 Z"
        fill={TONES.paperWarm}
        {...s}
        strokeWidth={sw * 0.9}
      />
      {/* Subtle cushion accent wash */}
      <path
        d="M 64 146 Q 100 136 136 146"
        fill="none"
        stroke={accent}
        strokeWidth={sw * 0.65}
        strokeLinecap="round"
        opacity={0.7}
      />
    </g>
  );
};

/**
 * Microscopic bacterial cells (bacilli rods with flagella + cocci dots)
 * (flat 2D editorial craft, 200x200 viewBox).
 */
export const Bacteria: React.FC<DrawingProps> = ({ accent, sw, time, showHalo }) => {
  const s = mkStroke(sw);
  const bob = Math.sin(time * 2.3) * 2.8;

  return (
    <g>
      {showHalo && <DiagramHalo r={88} />}

      {/* Primary bacillus rod (tilted upper-left to lower-right) */}
      <g transform={`translate(0 ${bob * 0.6}) rotate(-24 94 86)`}>
        {/* Wavy flagella tails */}
        <path
          d="M 54 84 Q 38 78 30 88"
          fill="none"
          stroke={COLORS.ink}
          strokeWidth={sw * 0.65}
          strokeLinecap="round"
        />
        <path
          d="M 54 90 Q 40 98 32 94"
          fill="none"
          stroke={COLORS.ink}
          strokeWidth={sw * 0.6}
          strokeLinecap="round"
        />
        {/* Flat shadow */}
        <rect x={57} y={76} width={76} height={30} rx={15} fill={COLORS.ink} opacity={0.13} />
        {/* Rod body */}
        <rect x={52} y={71} width={76} height={30} rx={15} fill={accent} {...s} />
        {/* Inner cell membrane pill & nucleoid dots */}
        <rect x={60} y={78} width={60} height={16} rx={8} fill={TONES.paperLight} opacity={0.45} />
        <circle cx={78} cy={86} r={3.5} fill={COLORS.ink} opacity={0.65} />
        <circle cx={96} cy={86} r={3} fill={COLORS.ink} opacity={0.65} />
        <circle cx={110} cy={86} r={2.5} fill={COLORS.ink} opacity={0.65} />
      </g>

      {/* Secondary smaller bacillus rod */}
      <g transform={`translate(0 ${-bob * 0.5}) rotate(18 118 134)`}>
        <path
          d="M 86 134 Q 72 128 66 136"
          fill="none"
          stroke={COLORS.ink}
          strokeWidth={sw * 0.58}
          strokeLinecap="round"
        />
        <rect x={84} y={122} width={58} height={24} rx={12} fill={COLORS.teal} {...s} strokeWidth={sw * 0.88} />
        <circle cx={104} cy={134} r={3} fill={TONES.paperLight} opacity={0.75} />
        <circle cx={120} cy={134} r={2.5} fill={TONES.paperLight} opacity={0.75} />
      </g>

      {/* Companion cocci spheres */}
      <circle cx={58} cy={128 + bob * 0.4} r={10} fill={COLORS.coral} {...s} strokeWidth={sw * 0.78} />
      <circle cx={142} cy={70 - bob * 0.4} r={8.5} fill={TONES.paperWarm} {...s} strokeWidth={sw * 0.75} />
      <circle cx={154} cy={84 - bob * 0.4} r={6.5} fill={COLORS.amber} {...s} strokeWidth={sw * 0.7} />
    </g>
  );
};

/**
 * Classic antibiotic medicine vial / pill bottle with ribbed cap, medical cross label,
 * and companion two-tone capsule (flat 2D editorial craft, 200x200 viewBox).
 */
export const PillBottle: React.FC<DrawingProps> = ({ accent, sw, showHalo }) => {
  const s = mkStroke(sw);

  return (
    <g>
      {showHalo && <DiagramHalo r={88} />}

      {/* Flat offset shadow */}
      <rect x={60} y={71} width={78} height={102} rx={12} fill={COLORS.ink} opacity={0.13} />

      {/* Bottle neck */}
      <rect x={76} y={54} width={46} height={16} rx={4} fill={TONES.paperWarm} {...s} strokeWidth={sw * 0.88} />

      {/* Ribbed screw cap */}
      <rect x={70} y={34} width={58} height={22} rx={6} fill={TONES.paperLight} {...s} strokeWidth={sw * 0.9} />
      {[82, 92, 102, 112, 120].map((x) => (
        <line
          key={x}
          x1={x}
          y1={39}
          x2={x}
          y2={51}
          stroke={TONES.inkSoft}
          strokeWidth={sw * 0.48}
          strokeLinecap="round"
        />
      ))}

      {/* Main glass bottle body */}
      <rect x={55} y={66} width={88} height={104} rx={14} fill={accent} {...s} />
      {/* Subtle shaded right edge */}
      <path d="M 132 72 L 138 72 Q 141 72 141 78 L 141 158 Q 141 166 133 166 L 132 166 Z" fill={COLORS.ink} opacity={0.12} />

      {/* Editorial prescription label */}
      <rect x={63} y={88} width={72} height={62} rx={6} fill={TONES.paperLight} {...s} strokeWidth={sw * 0.78} />
      {/* Medical cross badge */}
      <path
        d="M 80 100 L 88 100 L 88 108 L 96 108 L 96 116 L 88 116 L 88 124 L 80 124 L 80 116 L 72 116 L 72 108 L 80 108 Z"
        fill={COLORS.coral}
        stroke={COLORS.ink}
        strokeWidth={sw * 0.55}
        strokeLinejoin="round"
      />
      {/* Prescription text lines */}
      <line x1={103} y1={106} x2={127} y2={106} stroke={COLORS.ink} strokeWidth={sw * 0.62} strokeLinecap="round" />
      <line x1={103} y1={116} x2={123} y2={116} stroke={TONES.inkSoft} strokeWidth={sw * 0.52} strokeLinecap="round" />
      <line x1={74} y1={136} x2={124} y2={136} stroke={TONES.inkFaint} strokeWidth={sw * 0.55} strokeLinecap="round" />

      {/* Crisp glass shoulder highlight */}
      <path
        d="M 64 76 L 64 82"
        fill="none"
        stroke={TONES.paperLight}
        strokeWidth={sw * 0.58}
        strokeLinecap="round"
        opacity={0.85}
      />

      {/* Companion two-tone capsule pill at bottom right */}
      <g transform="rotate(-24 148 160)">
        <rect x={128} y={150} width={40} height={18} rx={9} fill={TONES.paperLight} {...s} strokeWidth={sw * 0.78} />
        <path
          d="M 148 150 L 159 150 A 9 9 0 0 1 159 168 L 148 168 Z"
          fill={COLORS.coral}
          stroke={COLORS.ink}
          strokeWidth={sw * 0.78}
        />
      </g>
    </g>
  );
};

/**
 * Burdock seed burr pod with 12 radially arranged curved natural hooks and overlapping bract scales
 * (flat 2D editorial craft, 200x200 viewBox).
 */
export const BurdockBurr: React.FC<DrawingProps> = ({ accent, sw, time, showHalo }) => {
  const s = mkStroke(sw);
  const tilt = Math.sin(time * 2.0) * 2.5;
  const hooks = Array.from({ length: 12 }, (_, i) => i * 30);

  return (
    <g>
      {showHalo && <DiagramHalo r={90} />}

      {/* Subtle flat offset shadow */}
      <circle cx={105} cy={107} r={42} fill={COLORS.ink} opacity={0.13} />

      <g transform={`rotate(${tilt} 100 100)`}>
        {/* 12 radially arranged hooked spines */}
        {hooks.map((deg) => (
          <g key={deg} transform={`rotate(${deg} 100 100)`}>
            {/* Curved stem extending to J-hook */}
            <path
              d="M 100 62 L 100 41 Q 100 31 110 33 Q 114 35 111 40"
              fill="none"
              stroke={COLORS.ink}
              strokeWidth={sw * 0.92}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Tiny hooked barb accent tip */}
            <circle cx={110} cy={38} r={2.8} fill={accent} stroke={COLORS.ink} strokeWidth={sw * 0.45} />
          </g>
        ))}

        {/* Central spherical burr pod */}
        <circle cx={100} cy={100} r={40} fill={accent} {...s} />

        {/* Overlapping bract scale arcs for organic seed-pod texture */}
        <path
          d="M 74 92 Q 86 80 98 92"
          fill={TONES.paperWarm}
          stroke={COLORS.ink}
          strokeWidth={sw * 0.65}
          strokeLinecap="round"
        />
        <path
          d="M 102 88 Q 114 76 126 88"
          fill={TONES.paperDeep}
          stroke={COLORS.ink}
          strokeWidth={sw * 0.65}
          strokeLinecap="round"
        />
        <path
          d="M 86 112 Q 100 99 114 112"
          fill={TONES.paperWarm}
          stroke={COLORS.ink}
          strokeWidth={sw * 0.65}
          strokeLinecap="round"
        />
        <path
          d="M 72 118 Q 84 109 94 120"
          fill={TONES.paperDeep}
          stroke={COLORS.ink}
          strokeWidth={sw * 0.6}
          strokeLinecap="round"
        />
        <path
          d="M 106 120 Q 116 109 128 118"
          fill={TONES.paperWarm}
          stroke={COLORS.ink}
          strokeWidth={sw * 0.6}
          strokeLinecap="round"
        />

        {/* Crisp paper highlight arc */}
        <path
          d="M 75 74 Q 88 64 102 66"
          fill="none"
          stroke={TONES.paperLight}
          strokeWidth={sw * 0.55}
          strokeLinecap="round"
          opacity={0.8}
        />
      </g>
    </g>
  );
};
