import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, GRAIN, LAYOUT, SPRINGS } from "../../theme";

export const FX_NAMES = [
  "impactBurst",
  "sparkle",
  "dust",
  "speedLines",
  "eureka",
] as const;

export type FXName = (typeof FX_NAMES)[number];

/**
 * Lightweight tiled SVG paper grain + cotton fibers (zero expensive <feTurbulence>).
 * Renders significantly faster than full-frame SVG filter noise while giving authentic
 * warm handmade paper stock texture.
 */
const buildPaperTile = () => {
  const dots: string[] = [];
  for (let i = 0; i < 95; i++) {
    const x = ((i * 53 + 17) % 156) + 2;
    const y = ((i * 97 + 31) % 156) + 2;
    const r = i % 7 === 0 ? 1.4 : i % 3 === 0 ? 1.0 : 0.7;
    const op = i % 5 === 0 ? 0.55 : 0.32;
    dots.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="#2B2B33" opacity="${op}"/>`);
  }
  const fibers = [
    `<path d="M 14 28 Q 22 25 28 31" stroke="#2B2B33" stroke-width="0.9" fill="none" opacity="0.28"/>`,
    `<path d="M 92 18 Q 98 24 106 20" stroke="#2B2B33" stroke-width="0.8" fill="none" opacity="0.25"/>`,
    `<path d="M 54 114 Q 63 110 70 116" stroke="#2B2B33" stroke-width="0.9" fill="none" opacity="0.24"/>`,
    `<path d="M 122 86 Q 130 92 138 88" stroke="#2B2B33" stroke-width="0.8" fill="none" opacity="0.26"/>`,
    `<path d="M 24 138 Q 32 134 39 140" stroke="#2B2B33" stroke-width="0.85" fill="none" opacity="0.22"/>`,
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">${dots.join("")}${fibers.join("")}</svg>`;
};

const grainUrl = `url("data:image/svg+xml,${encodeURIComponent(buildPaperTile())}")`;

/** Fast tiled paper-grain overlay. Rendered once above every scene. */
export const PaperGrain: React.FC<{ opacity?: number }> = ({ opacity = GRAIN.opacity }) => (
  <div
    aria-hidden
    style={{
      position: "absolute",
      inset: 0,
      backgroundImage: grainUrl,
      backgroundRepeat: "repeat",
      backgroundSize: "160px 160px",
      opacity: opacity * 1.15,
      pointerEvents: "none",
    }}
  />
);

export type FXPosition = {
  x?: number;
  y?: number;
  size?: number;
  color?: string;
  progress?: number;
};

/**
 * Crisp comic/editorial impact burst: shoots outward and retracts cleanly over 18 frames
 * so it NEVER stays frozen on screen.
 */
export const ImpactBurst: React.FC<FXPosition> = ({
  x = 0.5,
  y = 0.45,
  size = 135,
  color = COLORS.amber,
  progress,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  // Transient 0 -> 1 lifecycle over frames 0..18
  const t =
    progress !== undefined
      ? progress
      : interpolate(frame, [0, 18], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });

  if (t <= 0.01 || t >= 0.99) return null;

  const cx = x * width;
  const cy = y * height;
  const angles = [-150, -90, -30, 30, 90, 150];

  // Head shoots out fast; tail catches up so strokes cleanly fly outward & vanish
  const head = Math.min(1, t * 1.9);
  const tail = Math.max(0, (t - 0.32) / 0.68);
  const fade = interpolate(t, [0.72, 1], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <svg
      width={width}
      height={height}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      {angles.map((angle, i) => {
        const rad = ((angle + 12) * Math.PI) / 180;
        const reach = size * (i % 2 === 0 ? 1 : 0.78);
        const r1 = 22 + tail * reach;
        const r2 = 22 + head * reach;
        if (r2 <= r1 + 1) return null;
        return (
          <line
            key={angle}
            x1={cx + Math.cos(rad) * r1}
            y1={cy + Math.sin(rad) * r1}
            x2={cx + Math.cos(rad) * r2}
            y2={cy + Math.sin(rad) * r2}
            stroke={i % 2 === 0 ? color : COLORS.ink}
            strokeWidth={7}
            strokeLinecap="round"
            opacity={fade}
          />
        );
      })}
    </svg>
  );
};

const starPath = (s: number) =>
  `M 0 ${-s} Q ${s * 0.16} ${-s * 0.16} ${s} 0 Q ${s * 0.16} ${s * 0.16} 0 ${s} Q ${-s * 0.16} ${s * 0.16} ${-s} 0 Q ${-s * 0.16} ${-s * 0.16} 0 ${-s} Z`;

/** Staggered twinkling editorial sparkles that shimmer and cleanly fade out. */
export const Sparkle: React.FC<FXPosition> = ({
  x = 0.5,
  y = 0.42,
  size = 44,
  color = COLORS.amber,
  progress,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const cx = x * width;
  const cy = y * height;

  const stars = [
    { dx: -102, dy: -66, scale: 0.92, delay: 0 },
    { dx: 112, dy: -44, scale: 0.78, delay: 3 },
    { dx: -86, dy: 62, scale: 0.62, delay: 5 },
    { dx: 96, dy: 58, scale: 0.56, delay: 7 },
    { dx: 16, dy: -124, scale: 0.52, delay: 9 },
  ];

  return (
    <svg
      width={width}
      height={height}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      {stars.map((star, index) => {
        const localT =
          progress !== undefined
            ? progress
            : interpolate(frame - star.delay, [0, 26], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              });
        if (localT <= 0.01 || localT >= 0.99) return null;
        const pop = Math.sin(localT * Math.PI);
        const rot = localT * 42 * (index % 2 === 0 ? 1 : -1);
        return (
          <g
            key={index}
            transform={`translate(${cx + star.dx} ${cy + star.dy}) rotate(${rot}) scale(${
              star.scale * (0.25 + 0.85 * pop)
            })`}
            opacity={Math.min(1, pop * 1.4)}
          >
            <path d={starPath(size)} fill={color} stroke={COLORS.ink} strokeWidth={2.5} strokeLinejoin="round" />
          </g>
        );
      })}
    </svg>
  );
};

/** Cartoon dust puffs anchored to the character's feet on impact/effort. */
export const DustPuff: React.FC<FXPosition> = ({
  x = 0.5,
  y = LAYOUT.groundY,
  size = 78,
  color = COLORS.ink,
  progress,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const p =
    progress !== undefined
      ? progress
      : Math.max(
          0,
          Math.min(1, spring({ frame: frame - 2, fps, config: SPRINGS.soft, durationInFrames: 22 })),
        );

  if (p <= 0.01 || p >= 0.99) return null;

  const cx = x * width;
  const cy = y * height;

  const puffs = [
    { dx: -1.15, dy: -0.04, r: 0.46 },
    { dx: -0.58, dy: -0.28, r: 0.64 },
    { dx: 0.55, dy: -0.24, r: 0.58 },
    { dx: 1.15, dy: -0.02, r: 0.42 },
    { dx: 0.05, dy: -0.52, r: 0.36 },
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
          cx={cx + puff.dx * size * (0.35 + p * 0.95)}
          cy={cy + puff.dy * size * (0.35 + p * 0.95)}
          r={size * puff.r * (0.35 + p * 0.65)}
          fill={color}
          opacity={(1 - p) * 0.24}
        />
      ))}
    </svg>
  );
};

/** Kinetic streaming horizontal speed lines behind fast motion. */
export const SpeedLines: React.FC<FXPosition> = ({
  x = 0.5,
  y = 0.55,
  size = 290,
  color = COLORS.ink,
  progress,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const cx = x * width;
  const cy = y * height;
  const lines = [-0.42, -0.26, -0.1, 0.06, 0.22, 0.38];

  return (
    <svg
      width={width}
      height={height}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      {lines.map((offset, index) => {
        // Continuous kinetic streaming phase (or static snapshot when progress override is set)
        const cycle =
          progress !== undefined
            ? (progress + index * 0.19) % 1
            : ((frame * 0.065) + index * 0.23) % 1;
        const fade = Math.sin(cycle * Math.PI);
        const len = size * (0.45 + ((index * 37) % 40) / 100);
        const startX = cx + size * 1.15 - cycle * size * 2.3;
        return (
          <line
            key={offset}
            x1={startX}
            y1={cy + offset * size}
            x2={startX - len}
            y2={cy + offset * size}
            stroke={index % 3 === 0 ? COLORS.teal : color}
            strokeWidth={index % 2 === 0 ? 5 : 3.5}
            strokeLinecap="round"
            opacity={0.42 * fade}
          />
        );
      })}
    </svg>
  );
};

/**
 * Dramatic "Eureka!" moment: crisp radial Night vignette + expanding amber starburst rays
 * (never turns warm paper into muddy gray).
 */
export const EurekaFlash: React.FC<{
  progress?: number;
  color?: string;
  x?: number;
  y?: number;
  backdrop?: boolean;
}> = ({ progress, color = COLORS.amber, x = 0.5, y = 0.38, backdrop = true }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const p =
    progress !== undefined
      ? progress
      : interpolate(frame, [0, 5, 26], [0, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });

  if (p <= 0.01) return null;

  const cx = width * x;
  const cy = height * y;

  return (
    <>
      {backdrop && (
        <svg
          width={width}
          height={height}
          style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
        >
          <defs>
            <mask id="eureka-spotlight-mask">
              <rect width={width} height={height} fill="white" />
              <circle cx={cx} cy={cy} r={220 + (1 - p) * 180} fill="black" />
            </mask>
          </defs>
          {/* Pure flat Night spotlight cutout (zero gradients!) */}
          <rect
            width={width}
            height={height}
            fill={COLORS.night}
            opacity={0.78 * p}
            mask="url(#eureka-spotlight-mask)"
          />
          <circle
            cx={cx}
            cy={cy}
            r={220 + (1 - p) * 180}
            fill={COLORS.amber}
            opacity={0.14 * p}
          />
        </svg>
      )}
      <svg
        width={width}
        height={height}
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        {/* Crisp radiant amber burst ring */}
        <circle
          cx={cx}
          cy={cy}
          r={88 + (1 - p) * 54}
          fill="none"
          stroke={color}
          strokeWidth={6}
          opacity={0.55 * p}
        />
        {Array.from({ length: 12 }, (_, index) => {
          const angle = (index * Math.PI) / 6;
          const inner = 104 + (1 - p) * 28;
          const outer = inner + (index % 2 === 0 ? 185 : 115) * p;
          return (
            <line
              key={index}
              x1={cx + Math.cos(angle) * inner}
              y1={cy + Math.sin(angle) * inner}
              x2={cx + Math.cos(angle) * outer}
              y2={cy + Math.sin(angle) * outer}
              stroke={color}
              strokeWidth={index % 2 === 0 ? 9 : 6}
              strokeLinecap="round"
              opacity={0.94 * p}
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
  /** Focal target coordinates (e.g. primary prop or character position). */
  focalX?: number;
  focalY?: number;
  /** Active character foot coordinates for dust puffs. */
  characterX?: number;
  characterY?: number;
};

/** Renders the `fx` array of a script scene at its local time, smartly anchored to scene action. */
export const FXLayer: React.FC<FXLayerProps> = ({
  items,
  eurekaBackdrop = true,
  focalX = 0.5,
  focalY = 0.44,
  characterX = 0.5,
  characterY = LAYOUT.groundY,
}) => {
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {items.map((item) => {
        switch (item) {
          case "impactBurst":
            return <ImpactBurst key={item} x={focalX} y={focalY} />;
          case "sparkle":
            return <Sparkle key={item} x={focalX} y={focalY} />;
          case "dust":
            return <DustPuff key={item} x={characterX} y={characterY} />;
          case "speedLines":
            return <SpeedLines key={item} x={0.5} y={0.56} />;
          case "eureka":
            return (
              <EurekaFlash
                key={item}
                x={focalX}
                y={focalY}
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
