import React from "react";
import { COLORS, TONES } from "../theme";
import { DiagramHalo, mkStroke, stateMix, type DrawingProps } from "./shared";

/**
 * Four-hole sew-through clothing button with a raised rim, thread cross-stitch
 * and a flat paper highlight arc (flat 2D editorial craft, 200x200 viewBox).
 */
export const Button: React.FC<DrawingProps> = ({ accent, sw, time, showHalo, state, stateAge }) => {
  const s = mkStroke(sw);
  // States: "sewn" (default, stitched) and "loose" (no thread). Changing loose → sewn makes a
  // needle draw the cross-stitch, one stitch after the other.
  const sewing = state === "sewn" ? Math.max(0, Math.min(1, (stateAge ?? 99) / 26)) : state === "loose" ? 0 : 1;
  const stitch1 = Math.min(1, sewing * 2);
  const stitch2 = Math.max(0, sewing * 2 - 1);
  const needleAt =
    sewing > 0 && sewing < 1
      ? stitch2 > 0
        ? { x: 116 - 32 * stitch2, y: 84 + 32 * stitch2 }
        : { x: 84 + 32 * stitch1, y: 84 + 32 * stitch1 }
      : undefined;
  // Calm slow turn (~0.35 Hz), never a jitter.
  const turn = Math.sin(time * 2.2) * 3;

  return (
    <g>
      {showHalo && <DiagramHalo r={88} />}
      <g transform={`rotate(${turn.toFixed(2)} 100 100)`}>
        {/* Button disc */}
        <circle cx={100} cy={100} r={66} fill={accent} {...s} />
        {/* Flat lower-right shading crescent */}
        <path
          d="M 150 70 A 60 60 0 0 1 70 152 A 66 66 0 0 0 150 70 Z"
          fill={COLORS.ink}
          opacity={0.12}
          stroke="none"
        />
        {/* Raised inner rim */}
        <circle cx={100} cy={100} r={46} fill="none" stroke={COLORS.ink} strokeWidth={sw * 0.7} opacity={0.75} />
        <circle cx={100} cy={100} r={42} fill={TONES.paperLight} opacity={0.22} stroke="none" />

        {/* Thread cross-stitch through the four holes (drawn stitch by stitch when sewing) */}
        <g stroke={COLORS.ink} strokeWidth={sw * 0.95} strokeLinecap="round" opacity={0.85}>
          {stitch1 > 0 && <path d={`M 84 84 L ${84 + 32 * stitch1} ${84 + 32 * stitch1}`} fill="none" />}
          {stitch2 > 0 && <path d={`M 116 84 L ${116 - 32 * stitch2} ${84 + 32 * stitch2}`} fill="none" />}
        </g>
        <g stroke={TONES.paperLight} strokeWidth={sw * 0.42} strokeLinecap="round" opacity={0.9}>
          {stitch1 > 0.06 && <path d={`M 86 86 L ${84 + 30 * stitch1} ${84 + 30 * stitch1}`} fill="none" />}
          {stitch2 > 0.06 && <path d={`M 114 86 L ${116 - 30 * stitch2} ${84 + 30 * stitch2}`} fill="none" />}
        </g>

        {/* Four sewing holes */}
        {[
          [84, 84],
          [116, 84],
          [84, 116],
          [116, 116],
        ].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={8} fill={TONES.paperDeep} {...s} strokeWidth={sw * 0.75} />
        ))}

        {/* Needle with its trailing thread while sewing */}
        {needleAt && (
          <g transform={`translate(${needleAt.x} ${needleAt.y}) rotate(-35)`}>
            <path d="M 0 0 Q 24 -30 44 -62" fill="none" stroke={COLORS.ink} strokeWidth={sw * 0.5} strokeLinecap="round" />
            <path d="M -3 -2 L 34 -50 L 38 -46 Z" fill={TONES.paperLight} {...s} strokeWidth={sw * 0.55} />
            <ellipse cx={33} cy={-46} rx={2.5} ry={4} fill={COLORS.ink} />
          </g>
        )}

        {/* Paper highlight arc */}
        <path
          d="M 52 82 Q 60 54 88 42"
          fill="none"
          stroke={TONES.paperLight}
          strokeWidth={sw * 0.75}
          strokeLinecap="round"
          opacity={0.9}
        />
      </g>
    </g>
  );
};

/**
 * Open umbrella with a scalloped eight-panel canopy, ribs, ferrule tip, wooden
 * shaft and a curved J-handle (flat 2D editorial craft, 200x200 viewBox).
 */
export const Umbrella: React.FC<DrawingProps> = ({ accent, sw, time, state, fromState, stateT }) => {
  const s = mkStroke(sw);
  // Gentle sway (~0.35 Hz) around the handle.
  const sway = Math.sin(time * 2.2) * 2.4;
  // open/closed state: the canopy furls around the shaft.
  const open = stateMix("open", state, fromState, stateT);
  const furl = `translate(100 24) scale(${(0.16 + 0.84 * open).toFixed(3)} ${(1 + 0.5 * (1 - open)).toFixed(3)}) translate(-100 -24)`;

  // Canopy scallop edge points
  const edgeY = 92;
  const tips = [22, 61, 100, 139, 178];

  return (
    <g transform={`rotate(${sway.toFixed(2)} 100 170)`}>
      <g transform={furl}>
      {/* Canopy */}
      <path
        d={`M 22 ${edgeY} C 26 48 62 24 100 24 C 138 24 174 48 178 ${edgeY}
            Q 158 78 139 ${edgeY} Q 120 78 100 ${edgeY} Q 80 78 61 ${edgeY} Q 42 78 22 ${edgeY} Z`}
        fill={accent}
        {...s}
      />
      {/* Alternating flat panel shading */}
      <path
        d={`M 100 24 C 120 30 134 56 139 ${edgeY} Q 120 78 100 ${edgeY} Z`}
        fill={COLORS.ink}
        opacity={0.12}
        stroke="none"
      />
      <path
        d={`M 100 24 C 66 30 46 56 22 ${edgeY} Q 42 78 61 ${edgeY} C 66 56 80 32 100 24 Z`}
        fill={COLORS.ink}
        opacity={0.08}
        stroke="none"
      />
      {/* Ribs */}
      <g fill="none" stroke={COLORS.ink} strokeWidth={sw * 0.6} strokeLinecap="round" opacity={0.7}>
        <path d={`M 100 24 C 84 34 66 58 61 ${edgeY}`} />
        <path d={`M 100 24 L 100 ${edgeY}`} />
        <path d={`M 100 24 C 116 34 134 58 139 ${edgeY}`} />
      </g>
      {/* Rib tips */}
      {tips.map((tx) => (
        <circle key={tx} cx={tx} cy={edgeY} r={3.6} fill={TONES.paperLight} stroke={COLORS.ink} strokeWidth={sw * 0.5} />
      ))}
      {/* Canopy highlight */}
      <path
        d="M 40 70 Q 52 44 80 32"
        fill="none"
        stroke={TONES.paperLight}
        strokeWidth={sw * 0.7}
        strokeLinecap="round"
        opacity={0.85}
      />
      </g>
      {/* Ferrule */}
      <path d="M 100 24 L 100 10" fill="none" {...s} />
      <circle cx={100} cy={9} r={4} fill={COLORS.ink} />

      {/* Shaft */}
      <path d={`M 100 ${edgeY} L 100 158`} fill="none" {...s} />
      {/* Runner collar */}
      <rect x={94} y={104} width={12} height={10} rx={2} fill={TONES.paperDeep} {...s} strokeWidth={sw * 0.6} />

      {/* J-handle */}
      <path
        d="M 100 156 L 100 168 C 100 186 76 186 76 170"
        fill="none"
        stroke={COLORS.ink}
        strokeWidth={sw * 2.3}
        strokeLinecap="round"
      />
      <path
        d="M 100 156 L 100 168 C 100 186 76 186 76 170"
        fill="none"
        stroke={TONES.paperDeep}
        strokeWidth={sw * 1.1}
        strokeLinecap="round"
      />
    </g>
  );
};

/**
 * Four-tine table fork with a curved neck, shaped handle and flat steel shading
 * (flat 2D editorial craft, 200x200 viewBox, shown diagonally).
 */
export const Fork: React.FC<DrawingProps> = ({ accent, sw, time, showHalo }) => {
  const s = mkStroke(sw);
  const tilt = Math.sin(time * 2.2) * 2.4;

  return (
    <g>
      {showHalo && <DiagramHalo r={86} />}
      <g transform={`rotate(${(38 + tilt).toFixed(2)} 100 100)`}>
        {/* Tines + head as one silhouette */}
        <path
          d="M 74 26 Q 74 18 78 18 Q 82 18 82 26 L 82 60 L 88 60 L 88 26 Q 88 18 92 18 Q 96 18 96 26
             L 96 60 L 102 60 L 102 26 Q 102 18 106 18 Q 110 18 110 26 L 110 60 L 116 60 L 116 26
             Q 116 18 120 18 Q 124 18 124 26 L 124 72 C 124 86 110 92 105 96 L 93 96 C 88 92 74 86 74 72 Z"
          fill={TONES.paperLight}
          {...s}
        />
        {/* Flat steel shading on the head */}
        <path d="M 116 64 L 122 64 L 122 72 C 122 84 110 90 105 94 L 103 94 C 110 86 116 80 116 64 Z" fill={TONES.paperDeep} stroke="none" />
        {/* Neck */}
        <path d="M 93 96 L 105 96 L 103 118 L 95 118 Z" fill={TONES.paperLight} {...s} />
        {/* Handle */}
        <path
          d="M 96 118 L 104 118 C 112 140 114 160 110 176 C 108 184 92 184 90 176 C 86 160 88 140 96 118 Z"
          fill={accent}
          {...s}
        />
        {/* Handle shading + highlight */}
        <path d="M 104 122 C 110 142 112 160 108 174 C 106 178 103 180 100 180 C 106 160 106 140 104 122 Z" fill={COLORS.ink} opacity={0.14} stroke="none" />
        <path
          d="M 94 136 C 92 150 92 162 94 170"
          fill="none"
          stroke={TONES.paperLight}
          strokeWidth={sw * 0.55}
          strokeLinecap="round"
          opacity={0.85}
        />
        {/* Tine highlight */}
        <path d="M 80 30 L 80 66" fill="none" stroke={TONES.paperWarm} strokeWidth={sw * 0.5} strokeLinecap="round" opacity={0.9} />
      </g>
    </g>
  );
};
