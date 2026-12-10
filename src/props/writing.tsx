/**
 * Writing media through history (d12-v04-kertas): clay tablet, papyrus scroll, bamboo slips and
 * handmade paper. Flat 2D editorial craft, 200×200 viewBox, ink outlines from `sw`.
 */
import React from "react";
import { COLORS, TONES } from "../theme";
import { mkStroke, type DrawingProps } from "./shared";

/** Soft float shared by the floating media. */
const bobY = (time: number, phase = 0) => Math.sin(time * 1.8 + phase) * 3.5;

/** A Mesopotamian clay tablet with rows of cuneiform wedges. */
export const ClayTablet: React.FC<DrawingProps> = ({ sw, time }) => {
  const s = mkStroke(sw);
  const wedges = Array.from({ length: 5 }, (_, row) =>
    Array.from({ length: 4 + (row % 2) }, (_, col) => {
      const x = 62 + col * 20 + (row % 2) * 6;
      const y = 62 + row * 22;
      return <path key={`${row}-${col}`} d={`M ${x} ${y} L ${x + 11} ${y - 4} L ${x + 11} ${y + 4} Z M ${x + 11} ${y} L ${x + 15} ${y}`} fill={TONES.inkSoft} stroke={TONES.inkSoft} strokeWidth={sw * 0.35} strokeLinejoin="round" />;
    }),
  );
  return (
    <g transform={`translate(0 ${bobY(time)}) rotate(-4 100 100)`}>
      <rect x={50} y={36} width={112} height={146} rx={22} fill={COLORS.ink} opacity={0.14} />
      <rect x={42} y={28} width={112} height={146} rx={22} fill={TONES.coralSoft} {...s} />
      <rect x={54} y={40} width={88} height={122} rx={14} fill="none" stroke={TONES.inkFaint} strokeWidth={sw * 0.6} />
      {wedges}
    </g>
  );
};

/** An Egyptian papyrus scroll, half unrolled, with crossed reed fibres and a few marks. */
export const PapyrusScroll: React.FC<DrawingProps> = ({ sw, time, accent }) => {
  const s = mkStroke(sw);
  return (
    <g transform={`translate(0 ${bobY(time, 1)})`}>
      <rect x={42} y={58} width={124} height={96} fill={COLORS.ink} opacity={0.14} />
      <rect x={36} y={50} width={122} height={96} fill={TONES.amberSoft} {...s} />
      <g stroke={TONES.paperDeep} strokeWidth={sw * 0.35} opacity={0.9}>
        {Array.from({ length: 7 }, (_, i) => (
          <line key={`h${i}`} x1={40} y1={60 + i * 13} x2={154} y2={60 + i * 13} />
        ))}
        {Array.from({ length: 8 }, (_, i) => (
          <line key={`v${i}`} x1={48 + i * 15} y1={54} x2={48 + i * 15} y2={142} opacity={0.5} />
        ))}
      </g>
      <g fill="none" stroke={TONES.inkSoft} strokeWidth={sw * 0.6} strokeLinecap="round">
        <path d="M 58 76 l 0 16 M 66 76 q 8 8 0 16 M 82 78 a 6 6 0 1 0 0.1 0 M 98 74 l 8 18 l 8 -18" />
        <path d="M 58 110 l 30 0 M 96 110 l 22 0 M 58 124 l 18 0 M 84 124 l 34 0" />
      </g>
      {/* Rolled ends */}
      <rect x={24} y={42} width={22} height={112} rx={11} fill={TONES.paperDeep} {...s} />
      <rect x={150} y={42} width={22} height={112} rx={11} fill={TONES.paperDeep} {...s} />
      <ellipse cx={35} cy={44} rx={8} ry={4} fill={accent} opacity={0.7} />
      <ellipse cx={161} cy={44} rx={8} ry={4} fill={accent} opacity={0.7} />
    </g>
  );
};

/** Chinese bamboo slips: vertical strips laced with two cords, written top to bottom. */
export const BambooSlips: React.FC<DrawingProps> = ({ sw, time, accent }) => {
  const s = mkStroke(sw);
  const n = 7;
  return (
    <g transform={`translate(0 ${bobY(time, 2)})`}>
      <rect x={38} y={34} width={n * 18 + 4} height={150} rx={6} fill={COLORS.ink} opacity={0.14} />
      {Array.from({ length: n }, (_, i) => {
        const x = 30 + i * 18;
        return (
          <g key={i}>
            <rect x={x} y={26} width={16} height={150} rx={5} fill={i % 2 ? TONES.paperDeep : TONES.amberSoft} {...s} strokeWidth={sw * 0.8} />
            <line x1={x + 4} y1={36} x2={x + 4} y2={166} stroke={TONES.inkFaint} strokeWidth={sw * 0.3} />
            {[56, 82, 118, 142].map((y, k) => (
              <path key={k} d={`M ${x + 5} ${y + ((i + k) % 3) * 4} l 6 0 M ${x + 8} ${y - 4 + ((i + k) % 3) * 4} l 0 9`} stroke={TONES.inkSoft} strokeWidth={sw * 0.45} strokeLinecap="round" />
            ))}
          </g>
        );
      })}
      {/* The two binding cords */}
      <path d={`M 24 62 Q 100 70 ${36 + n * 18} 62`} fill="none" stroke={accent} strokeWidth={sw * 0.9} strokeLinecap="round" />
      <path d={`M 24 140 Q 100 148 ${36 + n * 18} 140`} fill="none" stroke={accent} strokeWidth={sw * 0.9} strokeLinecap="round" />
    </g>
  );
};

/** A handmade sheet of early paper: rough fibrous edges, visible fibres, a corner lifting. */
export const PaperSheet: React.FC<DrawingProps> = ({ sw, time, accent }) => {
  const s = mkStroke(sw);
  // Deterministic ragged outline (deckle edge).
  const edge: string[] = [];
  const pts = 28;
  for (let i = 0; i < pts; i++) {
    const t = i / pts;
    const side = Math.floor(t * 4);
    const u = (t * 4) % 1;
    const j = Math.sin(i * 12.9898) * 3.2;
    const [x, y] =
      side === 0 ? [40 + u * 120, 34 + j] : side === 1 ? [160 + j, 34 + u * 136] : side === 2 ? [160 - u * 120, 170 + j] : [40 + j, 170 - u * 136];
    edge.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  const lift = Math.sin(time * 1.5) * 2;
  return (
    <g transform={`translate(0 ${bobY(time, 3)}) rotate(3 100 100)`}>
      <path d={`${edge.join(" ")} Z`} fill={COLORS.ink} opacity={0.14} transform="translate(7 7)" />
      <path d={`${edge.join(" ")} Z`} fill={TONES.paperLight} {...s} />
      <g stroke={TONES.inkFaint} strokeWidth={sw * 0.35} strokeLinecap="round" fill="none">
        <path d="M 58 60 q 14 -6 26 2 M 104 52 q 12 8 30 2 M 62 96 q 18 6 34 -2 M 112 112 q 14 -8 28 0 M 56 138 q 16 4 30 -4 M 100 150 q 18 -4 36 4" />
      </g>
      <g stroke={TONES.inkSoft} strokeWidth={sw * 0.55} strokeLinecap="round">
        {[66, 88, 110, 132].map((x) => (
          <line key={x} x1={x} y1={70} x2={x} y2={136} strokeDasharray="10 7" opacity={0.75} />
        ))}
      </g>
      <path d={`M 160 140 Q ${148 - lift} ${150 - lift} 142 170 L 160 170 Z`} fill={TONES.paperWarm} {...s} strokeWidth={sw * 0.8} />
      <circle cx={52} cy={46} r={6} fill={accent} opacity={0.8} />
    </g>
  );
};
