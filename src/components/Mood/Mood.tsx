/**
 * Mood grade (REFACTOR_NOTES V16): one flat lighting treatment per chapter, applied to the
 * background only so characters and props keep full ink contrast. Flat shapes and blend modes,
 * no gradients or blur.
 *   cool      problem: cooler, desaturated paper
 *   warning   attempt / failure: coral wash
 *   spotlight breakthrough: dimmed stage with a flat circle of light on the focal point
 *   full      impact: the full palette, a touch richer
 */
import React from "react";
import { AbsoluteFill } from "remotion";
import type { Mood } from "../../catalog";
import { COLORS, LAYOUT } from "../../theme";

/** CSS filter for the background layer per mood. */
export const moodFilter = (mood: Mood | undefined): string | undefined =>
  mood === "cool" ? "saturate(0.72) brightness(0.98)" : mood === "full" ? "saturate(1.22)" : mood === "warning" ? "saturate(1.08)" : undefined;

export const MoodGrade: React.FC<{ mood?: Mood; focalX: number; focalY: number; id: string }> = ({ mood, focalX, focalY, id }) => {
  if (!mood || mood === "neutral" || mood === "full") return null;
  if (mood === "cool") {
    return <AbsoluteFill style={{ backgroundColor: "#6F8C96", mixBlendMode: "multiply", opacity: 0.17, pointerEvents: "none" }} />;
  }
  if (mood === "warning") {
    return <AbsoluteFill style={{ backgroundColor: COLORS.coral, mixBlendMode: "multiply", opacity: 0.11, pointerEvents: "none" }} />;
  }
  // spotlight
  const cx = focalX * LAYOUT.width;
  const cy = focalY * LAYOUT.height;
  const r = 330;
  return (
    <svg width={LAYOUT.width} height={LAYOUT.height} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <defs>
        <mask id={`mood-spot-${id}`}>
          <rect width={LAYOUT.width} height={LAYOUT.height} fill="white" />
          <circle cx={cx} cy={cy} r={r} fill="black" />
        </mask>
      </defs>
      <rect width={LAYOUT.width} height={LAYOUT.height} fill={COLORS.night} opacity={0.13} mask={`url(#mood-spot-${id})`} />
      <circle cx={cx} cy={cy} r={r} fill={COLORS.amber} opacity={0.12} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={COLORS.amber} strokeWidth={5} opacity={0.35} strokeDasharray="2 18" strokeLinecap="round" />
    </svg>
  );
};
