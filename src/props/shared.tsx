import React from "react";
import { COLORS, TONES } from "../theme";

export type { PropLayoutMeta, PropPlacement } from "./meta";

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
