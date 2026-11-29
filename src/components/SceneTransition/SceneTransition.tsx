import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { COLORS, MOTION, TONES } from "../../theme";

export type TransitionName = "cut" | "slide" | "whipWipe" | "paperTear" | "iris" | "inkSwipe";

export const transitionDuration = (name: TransitionName): number =>
  name === "cut" ? 0 : MOTION.transitionFrames;

/** 36-step organic deckle-edge torn paper profile (natural fiber roughness, no sawtooth). */
const tearPoints = (edge: number) => {
  const steps = 36;
  const points: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const y = (i / steps) * 100;
    const n1 = Math.sin(i * 0.95) * 1.45;
    const n2 = Math.cos(i * 2.35) * 0.85;
    const n3 = Math.sin(i * 5.1) * 0.45;
    points.push({ x: Math.max(-4, edge + n1 + n2 + n3), y });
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
  const active = p > 0.01 && p < 0.99;

  let wrapperStyle: React.CSSProperties = {};
  let clipPath: string | undefined;

  if (type === "slide") {
    wrapperStyle = {
      transform: `translateX(${(1 - p) * 100}%)`,
    };
  } else if (type === "whipWipe") {
    wrapperStyle = {
      transform: `translateX(${(1 - p) * 116}%) skewX(${(1 - p) * -11}deg)`,
    };
  } else if (type === "paperTear") {
    const edge = p * 114;
    const points = tearPoints(edge);
    clipPath = `polygon(0% 0%, ${edge}% 0%, ${points
      .map((point) => `${point.x.toFixed(2)}% ${point.y.toFixed(2)}%`)
      .join(", ")}, ${edge}% 100%, 0% 100%)`;
  } else if (type === "iris") {
    clipPath = `circle(${(p * 115).toFixed(2)}% at ${originX * 100}% ${originY * 100}%)`;
  } else if (type === "inkSwipe") {
    const edge = p * 135;
    clipPath = `polygon(0% 0%, ${edge}% 0%, ${edge - 28}% 100%, 0% 100%)`;
  }

  const tearPts = type === "paperTear" && active ? tearPoints(p * 114) : null;

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ ...style, ...wrapperStyle, clipPath }}>
        {children}
      </AbsoluteFill>

      {/* Crisp leading-edge craft accents */}
      {type === "slide" && active && (
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: `${(1 - p) * 100}%`,
            width: 14,
            marginLeft: -7,
            backgroundColor: COLORS.amber,
            borderLeft: `4px solid ${COLORS.ink}`,
            borderRight: `4px solid ${COLORS.ink}`,
            pointerEvents: "none",
          }}
        />
      )}

      {type === "whipWipe" && active && (
        <div
          style={{
            position: "absolute",
            top: -40,
            bottom: -40,
            left: `${(1 - p) * 116}%`,
            width: 28,
            marginLeft: -14,
            transform: `skewX(${(1 - p) * -11}deg)`,
            backgroundColor: COLORS.amber,
            borderLeft: `6px solid ${COLORS.ink}`,
            borderRight: `6px solid ${COLORS.ink}`,
            pointerEvents: "none",
          }}
        />
      )}

      {type === "paperTear" && tearPts && (
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
        >
          {/* Soft torn fiber shadow */}
          <polyline
            points={tearPts.map((pt) => `${(pt.x + 1.1).toFixed(2)},${pt.y.toFixed(2)}`).join(" ")}
            fill="none"
            stroke={COLORS.ink}
            strokeWidth={7}
            opacity={0.18}
            vectorEffect="non-scaling-stroke"
          />
          {/* White/paper torn edge lip */}
          <polyline
            points={tearPts.map((pt) => `${pt.x.toFixed(2)},${pt.y.toFixed(2)}`).join(" ")}
            fill="none"
            stroke={TONES.paperLight}
            strokeWidth={9}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          {/* Crisp ink deckle contour */}
          <polyline
            points={tearPts.map((pt) => `${pt.x.toFixed(2)},${pt.y.toFixed(2)}`).join(" ")}
            fill="none"
            stroke={COLORS.ink}
            strokeWidth={3.5}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}

      {type === "iris" && active && (
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 1080 1920"
          style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
        >
          <circle
            cx={originX * 1080}
            cy={originY * 1920}
            r={p * 115 * 0.01 * Math.hypot(1080, 1920) * 0.707}
            fill="none"
            stroke={COLORS.amber}
            strokeWidth={14}
          />
          <circle
            cx={originX * 1080}
            cy={originY * 1920}
            r={p * 115 * 0.01 * Math.hypot(1080, 1920) * 0.707}
            fill="none"
            stroke={COLORS.ink}
            strokeWidth={5}
          />
        </svg>
      )}

      {type === "inkSwipe" && active && (
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
        >
          <line
            x1={p * 135}
            y1={0}
            x2={p * 135 - 28}
            y2={100}
            stroke={COLORS.amber}
            strokeWidth={16}
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1={p * 135}
            y1={0}
            x2={p * 135 - 28}
            y2={100}
            stroke={COLORS.ink}
            strokeWidth={5}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}
    </AbsoluteFill>
  );
};
