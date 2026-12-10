/**
 * Measurement sheet for `npm run props:measure` (REFACTOR_NOTES W18): every prop drawn alone in a
 * 200×200 cell (1 px = 1 viewBox unit) on a transparent background, no halo, settled frame.
 */
import React from "react";
import { AbsoluteFill } from "remotion";
import { PROP_NAMES, PropPreview } from "../props";

export const BOUNDS_COLS = 10;
export const BOUNDS_CELL = 200;
/** Gap so a drawing that overflows its viewBox does not bleed into the next cell. */
export const BOUNDS_GAP = 100;
export const boundsSheetSize = () => {
  const rows = Math.ceil(PROP_NAMES.length / BOUNDS_COLS);
  const step = BOUNDS_CELL + BOUNDS_GAP;
  return { width: BOUNDS_COLS * step + BOUNDS_GAP, height: rows * step + BOUNDS_GAP };
};

export const PropBoundsSheet: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "transparent" }}>
    {PROP_NAMES.map((name, i) => (
      <div
        key={name}
        style={{
          position: "absolute",
          left: BOUNDS_GAP + (i % BOUNDS_COLS) * (BOUNDS_CELL + BOUNDS_GAP),
          top: BOUNDS_GAP + Math.floor(i / BOUNDS_COLS) * (BOUNDS_CELL + BOUNDS_GAP),
          width: BOUNDS_CELL,
          height: BOUNDS_CELL,
        }}
      >
        <PropPreview name={name} size={BOUNDS_CELL} noHalo />
      </div>
    ))}
  </AbsoluteFill>
);
