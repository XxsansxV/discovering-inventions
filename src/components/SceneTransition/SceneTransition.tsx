import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { COLORS, MOTION } from "../../theme";

export type TransitionName = "cut" | "slide" | "whipWipe" | "paperTear" | "iris";

export const transitionDuration = (name: TransitionName): number =>
  name === "cut" ? 0 : MOTION.transitionFrames;

const tearPoints = (edge: number) => {
  const points: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= 10; i++) {
    const y = i * 10;
    const offset = i % 2 === 0 ? -2.2 : 2.2;
    points.push({ x: Math.max(0, edge + offset), y });
  }
  return points;
};

export type SceneTransitionProps = {
  type: TransitionName;
  children: React.ReactNode;
  durationInFrames?: number;
  /** 0-1 override, for previews and contact sheets. */
  progress?: number;
  originX?: number;
  originY?: number;
  style?: React.CSSProperties;
};

/**
 * Wraps an incoming scene and animates it over the outgoing scene.
 * The previous scene must be kept alive for `transitionDuration(type)` frames.
 */
export const SceneTransition: React.FC<SceneTransitionProps> = ({
  type,
  children,
  durationInFrames = transitionDuration(type),
  progress: progressOverride,
  originX = 0.5,
  originY = 0.5,
  style,
}) => {
  const frame = useCurrentFrame();

  if (type === "cut") {
    return <AbsoluteFill style={style}>{children}</AbsoluteFill>;
  }

  const computed = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const p = progressOverride ?? computed;

  let wrapperStyle: React.CSSProperties = {};
  let clipPath: string | undefined;

  if (type === "slide") {
    wrapperStyle = {
      transform: `translateX(${(1 - p) * 100}%)`,
      filter: "drop-shadow(-12px 0 12px rgba(43,43,51,0.15))",
    };
  } else if (type === "whipWipe") {
    wrapperStyle = {
      transform: `translateX(${(1 - p) * 115}%) skewX(${(1 - p) * -12}deg)`,
      filter: "drop-shadow(-12px 0 12px rgba(43,43,51,0.15))",
    };
  } else if (type === "paperTear") {
    const edge = p * 120;
    const points = tearPoints(edge);
    clipPath = `polygon(0% 0%, ${edge}% 0%, ${points
      .map((point) => `${point.x}% ${point.y}%`)
      .join(", ")}, ${edge}% 100%, 0% 100%)`;
  } else if (type === "iris") {
    clipPath = `circle(${p * 82}% at ${originX * 100}% ${originY * 100}%)`;
  }

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ ...style, ...wrapperStyle, clipPath }}>
        {children}
      </AbsoluteFill>
      {type === "paperTear" && p > 0.02 && p < 0.99 && (
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
        >
          <polyline
            points={tearPoints(p * 120)
              .map((point) => `${point.x},${point.y}`)
              .join(" ")}
            fill="none"
            stroke={COLORS.paper}
            strokeWidth={2.2}
            vectorEffect="non-scaling-stroke"
          />
          <polyline
            points={tearPoints(p * 120)
              .map((point) => `${point.x},${point.y}`)
              .join(" ")}
            fill="none"
            stroke={COLORS.ink}
            strokeWidth={4}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}
    </AbsoluteFill>
  );
};
