import React from "react";
import { COLORS, TONES } from "../theme";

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

export type DrawingProps = {
  accent: string;
  sw: number;
  time: number;
  localFrame: number;
  shudder?: boolean;
  showHalo?: boolean;
};

export const mkStroke = (sw: number) => ({
  stroke: COLORS.ink,
  strokeWidth: sw,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});

/** Subtle flat editorial diagram halo for floating conceptual props (zero gradients). */
export const DiagramHalo: React.FC<{ r?: number }> = ({ r = 88 }) => (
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
