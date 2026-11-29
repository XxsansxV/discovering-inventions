import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, GRAIN, SPRINGS } from "../../theme";

export const FX_NAMES = [
  "impactBurst",
  "sparkle",
  "dust",
  "speedLines",
  "eureka",
] as const;

export type FXName = (typeof FX_NAMES)[number];

const grainSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="100%" height="100%" filter="url(#g)"/></svg>`;
const grainUrl = `url("data:image/svg+xml,${encodeURIComponent(grainSvg)}")`;

/** Static paper-grain overlay. Rendered once, above every scene. */
export const PaperGrain: React.FC<{ opacity?: number }> = ({ opacity = GRAIN.opacity }) => (
  <div
    aria-hidden
    style={{
      position: "absolute",
      inset: 0,
      backgroundImage: grainUrl,
      backgroundSize: "100% 100%",
      opacity,
      mixBlendMode: "multiply",
      pointerEvents: "none",
    }}
  />
);

const progressFromFrame = (frame: number, fps: number, durationInFrames = 14) =>
  Math.max(
    0,
    Math.min(
      1,
      spring({ frame, fps, config: SPRINGS.snappy, durationInFrames }),
    ),
  );

export type FXPosition = {
  x?: number;
  y?: number;
  size?: number;
  color?: string;
  progress?: number;
};

/** 3-5 radiating ink lines on a reveal. */
export const ImpactBurst: React.FC<FXPosition> = ({
  x = 0.5,
  y = 0.45,
  size = 130,
  color = COLORS.ink,
  progress,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const p = progress ?? progressFromFrame(frame, fps);
  const cx = x * width;
  const cy = y * height;
  const len = size * (0.55 + 0.45 * p);
  const angles = [-144, -72, 0, 72, 144];

  return (
    <svg
      width={width}
      height={height}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      {angles.map((angle) => {
        const rad = (angle * Math.PI) / 180;
        return (
          <line
            key={angle}
            x1={cx + Math.cos(rad) * 14}
            y1={cy + Math.sin(rad) * 14}
            x2={cx + Math.cos(rad) * len}
            y2={cy + Math.sin(rad) * len}
            stroke={color}
            strokeWidth={7}
            strokeLinecap="round"
            strokeDasharray={`${len} ${len}`}
            strokeDashoffset={len * (1 - p)}
          />
        );
      })}
    </svg>
  );
};

const starPath = (s: number) =>
  `M 0 ${-s} Q ${s * 0.18} ${-s * 0.18} ${s} 0 Q ${s * 0.18} ${s * 0.18} 0 ${s} Q ${-s * 0.18} ${s * 0.18} ${-s} 0 Q ${-s * 0.18} ${-s * 0.18} 0 ${-s} Z`;

/** Eureka sparkles. */
export const Sparkle: React.FC<FXPosition> = ({
  x = 0.5,
  y = 0.42,
  size = 46,
  color = COLORS.amber,
  progress,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const p = progress ?? progressFromFrame(frame, fps, 16);
  const fade = 1 - Math.max(0, (p - 0.7) / 0.3);
  const cx = x * width;
  const cy = y * height;

  const stars = [
    { dx: 0, dy: 0, scale: 1 },
    { dx: -110, dy: -40, scale: 0.55 },
    { dx: 105, dy: 55, scale: 0.65 },
    { dx: 40, dy: -120, scale: 0.45 },
  ];

  return (
    <svg
      width={width}
      height={height}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      {stars.map((star, index) => (
        <g
          key={index}
          transform={`translate(${cx + star.dx} ${cy + star.dy}) rotate(${p * 25 * (index + 1)}) scale(${
            star.scale * (0.3 + 0.7 * p)
          })`}
          opacity={fade}
        >
          <path d={starPath(size)} fill={color} />
        </g>
      ))}
    </svg>
  );
};

/** Dust puffs on a landing. */
export const DustPuff: React.FC<FXPosition> = ({
  x = 0.5,
  y = 0.8,
  size = 80,
  color = COLORS.ink,
  progress,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const p = progress ?? progressFromFrame(frame, fps, 16);
  const cx = x * width;
  const cy = y * height;

  const puffs = [
    { dx: -1, dy: 0, r: 0.5 },
    { dx: -0.5, dy: -0.25, r: 0.7 },
    { dx: 0.45, dy: -0.2, r: 0.6 },
    { dx: 1, dy: 0.02, r: 0.45 },
    { dx: 0.1, dy: -0.5, r: 0.4 },
  ];

  return (
    <svg
      width={width}
      height={height}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      {puffs.map((puff, index) => (
        <circle
          key={index}
          cx={cx + puff.dx * size * (0.4 + p * 0.9)}
          cy={cy + puff.dy * size * (0.4 + p * 0.9)}
          r={size * puff.r * (0.35 + p * 0.65)}
          fill={color}
          opacity={(1 - p) * 0.28}
        />
      ))}
    </svg>
  );
};

/** Horizontal speed lines behind a fast movement. */
export const SpeedLines: React.FC<FXPosition> = ({
  x = 0.5,
  y = 0.55,
  size = 260,
  color = COLORS.ink,
  progress,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const p = progress ?? progressFromFrame(frame, fps, 12);
  const cx = x * width;
  const cy = y * height;
  const lines = [-0.34, -0.2, -0.07, 0.06, 0.19, 0.32];

  return (
    <svg
      width={width}
      height={height}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      {lines.map((offset, index) => {
        const side = index % 2 === 0 ? -1 : 1;
        const length = size * (0.55 + ((index * 37) % 40) / 100) * p;
        const startX = cx + side * (size * 0.25 + (1 - p) * 90);
        return (
          <line
            key={offset}
            x1={startX}
            y1={cy + offset * size}
            x2={startX - side * length}
            y2={cy + offset * size}
            stroke={color}
            strokeWidth={5}
            strokeLinecap="round"
            opacity={0.35 * (1 - p * 0.35)}
          />
        );
      })}
    </svg>
  );
};

/** Brief Night background flash + amber rays for a eureka beat (AGENTS.md §6). */
export const EurekaFlash: React.FC<{
  progress?: number;
  color?: string;
  y?: number;
  backdrop?: boolean;
}> = ({ progress, color = COLORS.amber, y = 0.36, backdrop = true }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const p = progress ?? interpolate(frame, [0, 4, 22], [0, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const intensity = p <= 0.25 ? p / 0.25 : 1 - (p - 0.25) / 0.75;
  const cx = width / 2;
  const cy = height * y;

  return (
    <>
      {backdrop && (
        <AbsoluteFill style={{ backgroundColor: COLORS.night, opacity: 0.45 * intensity }} />
      )}
      <svg
        width={width}
        height={height}
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        {Array.from({ length: 8 }, (_, index) => {
          const angle = (index * Math.PI) / 4 + Math.PI / 8;
          const inner = 110 + p * 35;
          const outer = inner + 190 * intensity;
          return (
            <line
              key={index}
              x1={cx + Math.cos(angle) * inner}
              y1={cy + Math.sin(angle) * inner}
              x2={cx + Math.cos(angle) * outer}
              y2={cy + Math.sin(angle) * outer}
              stroke={color}
              strokeWidth={8}
              strokeLinecap="round"
              opacity={0.92 * intensity}
            />
          );
        })}
      </svg>
    </>
  );
};

export type FXLayerProps = {
  items: string[];
  eurekaBackdrop?: boolean;
};

/** Renders the `fx` array of a script scene at its local time. */
export const FXLayer: React.FC<FXLayerProps> = ({ items, eurekaBackdrop = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = progressFromFrame(frame, fps);
  const eurekaProgress = interpolate(frame, [0, 4, 24], [0, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {items.map((item) => {
        switch (item) {
          case "impactBurst":
            return <ImpactBurst key={item} progress={p} />;
          case "sparkle":
            return <Sparkle key={item} progress={p} />;
          case "dust":
            return <DustPuff key={item} progress={p} />;
          case "speedLines":
            return <SpeedLines key={item} progress={p} />;
          case "eureka":
            return (
              <EurekaFlash
                key={item}
                progress={eurekaProgress}
                backdrop={eurekaBackdrop}
              />
            );
          default:
            return null;
        }
      })}
    </AbsoluteFill>
  );
};
