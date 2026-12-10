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
  /** Explicit state (see PROP_META.states); undefined = the drawing's default behaviour. */
  state?: string;
  fromState?: string;
  /** 0..1 spring progress of the latest state change (1 = settled). */
  stateT?: number;
  /** Frames since the latest state change (undefined = settled from the start). */
  stateAge?: number;
  /** Signed distance travelled in viewBox units (drives wheel spin, pedals). */
  travel?: number;
};

/** Blend 0..1 between two named states: 1 when fully in `on`. */
export const stateMix = (on: string, state: string | undefined, fromState: string | undefined, t = 1, fallback = 1): number => {
  if (state === undefined) return fallback;
  const to = state === on ? 1 : 0;
  const from = fromState === undefined ? to : fromState === on ? 1 : 0;
  return from + (to - from) * Math.max(0, Math.min(1.1, t));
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
