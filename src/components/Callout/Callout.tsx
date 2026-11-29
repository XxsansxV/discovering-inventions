import React, { useMemo } from "react";
import { evolvePath } from "@remotion/paths";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS, SHADOW, SPRINGS, type ColorName } from "../../theme";

export type CalloutProps = {
  text: string;
  /** Arrow target, as frame fractions. */
  targetX: number;
  targetY: number;
  /** Label center, as frame fractions. Defaults to a sensible offset from the target. */
  labelX?: number;
  labelY?: number;
  color?: ColorName;
  delay?: number;
  fontSize?: number;
};

/** A label plus a hand-drawn arrow that draws itself toward a target. */
export const Callout: React.FC<CalloutProps> = ({
  text,
  targetX,
  targetY,
  labelX,
  labelY,
  color = "coral",
  delay = 3,
  fontSize = 42,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const lx = Math.min(0.68, Math.max(0.22, labelX ?? (targetX < 0.5 ? targetX + 0.28 : targetX - 0.28)));
  const ly = Math.min(0.6, Math.max(0.18, labelY ?? targetY - 0.16));

  const startX = lx * width;
  const startY = ly * height;
  const endX = targetX * width;
  const endY = targetY * height;

  const { path, controlX, controlY } = useMemo(() => {
    const bend = 0.14;
    const cx = (startX + endX) / 2 + (endY - startY) * bend;
    const cy = (startY + endY) / 2 - (endX - startX) * bend;
    return {
      path: `M ${startX} ${startY} Q ${cx} ${cy} ${endX} ${endY}`,
      controlX: cx,
      controlY: cy,
    };
  }, [startX, startY, endX, endY]);

  const raw = spring({
    frame: frame - delay,
    fps,
    config: SPRINGS.snappy,
    durationInFrames: 16,
  });
  const progress = Math.max(0, Math.min(1, raw));
  const drawn = evolvePath(progress, path);
  const labelPop = spring({
    frame: frame - delay - 5,
    fps,
    config: SPRINGS.bouncy,
    durationInFrames: 10,
  });

  const tangent = Math.atan2(endY - controlY, endX - controlX);
  const headLength = 26;
  const headSpread = 0.48;
  const headA = {
    x: endX - Math.cos(tangent - headSpread) * headLength,
    y: endY - Math.sin(tangent - headSpread) * headLength,
  };
  const headB = {
    x: endX - Math.cos(tangent + headSpread) * headLength,
    y: endY - Math.sin(tangent + headSpread) * headLength,
  };
  const headOpacity = interpolate(progress, [0.72, 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const accent = COLORS[color];

  return (
    <>
      <svg
        width={width}
        height={height}
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        {progress > 0 && (
          <>
            <path
              d={path}
              {...drawn}
              fill="none"
              stroke={accent}
              strokeWidth={5}
              strokeLinecap="round"
            />
            <g opacity={headOpacity} stroke={accent} strokeWidth={5} strokeLinecap="round">
              <line x1={endX} y1={endY} x2={headA.x} y2={headA.y} />
              <line x1={endX} y1={endY} x2={headB.x} y2={headB.y} />
            </g>
          </>
        )}
      </svg>

      <div
        style={{
          position: "absolute",
          left: lx * width,
          top: ly * height,
          transform: `translate(-50%, -50%) scale(${0.85 + 0.15 * Math.min(1.05, Math.max(0, labelPop))})`,
          backgroundColor: COLORS.paper,
          border: `4px solid ${COLORS.ink}`,
          borderLeft: `12px solid ${accent}`,
          borderRadius: 16,
          padding: "10px 18px 12px",
          boxShadow: SHADOW,
          fontFamily: FONTS.display,
          fontWeight: 800,
          fontSize,
          lineHeight: 1,
          color: COLORS.ink,
          whiteSpace: "nowrap",
          pointerEvents: "none",
        }}
      >
        {text}
      </div>
    </>
  );
};
