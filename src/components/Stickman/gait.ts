import { STRIDE_UNITS } from "../../scene/staging.ts";

export { STRIDE_UNITS };

/** Planted walk: share of the cycle a foot is on the floor, step half-length, swing lift, hip sink. */
export const STANCE = 0.5;
const STEP_HALF = (STANCE * STRIDE_UNITS) / 2;
const SWING_LIFT = 22;
export const GAIT_SINK = 8;

/**
 * Foot position (rig units, floor at y = 0) at `cycles` into a planted walk. While planted it moves
 * back at exactly the body's speed (STRIDE_UNITS per cycle), so in the world it does not move.
 */
export const gaitFoot = (cycles: number, baseX: number) => {
  const phase = cycles - Math.floor(cycles);
  if (phase < STANCE) return { x: baseX + STEP_HALF - (2 * STEP_HALF * phase) / STANCE, y: 0 };
  const s = (phase - STANCE) / (1 - STANCE);
  return { x: baseX - STEP_HALF + 2 * STEP_HALF * (0.5 - 0.5 * Math.cos(Math.PI * s)), y: -SWING_LIFT * Math.sin(Math.PI * s) };
};
