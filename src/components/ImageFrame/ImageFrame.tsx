import React from "react";
import { Img, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS, SHADOW, SPRINGS, TONES } from "../../theme";

const rand = (seed: number, index: number) => {
  const value = Math.sin(seed * 999.7 + index * 37.31) * 10000;
  return value - Math.floor(value);
};

/** 16-step organic deckle-edge torn archival paper polygon. */
const tornPolygon = (seed: number) => {
  const points: string[] = [];
  const steps = 16;

  for (let i = 0; i <= steps; i++) {
    points.push(`${(i / steps) * 100}% ${(rand(seed, i) * 2.1).toFixed(2)}%`);
  }
  for (let i = 1; i <= steps; i++) {
    points.push(`${(100 - rand(seed, 40 + i) * 2.1).toFixed(2)}% ${(i / steps) * 100}%`);
  }
  for (let i = steps - 1; i >= 0; i--) {
    points.push(`${(i / steps) * 100}% ${(100 - rand(seed, 80 + i) * 2.1).toFixed(2)}%`);
  }
  for (let i = steps - 1; i >= 1; i--) {
    points.push(`${(rand(seed, 120 + i) * 2.1).toFixed(2)}% ${(i / steps) * 100}%`);
  }

  return `polygon(${points.join(", ")})`;
};

const hashString = (value: string) => {
  let hash = 0;
  for (let i = 0; i < value.length; i++) hash = (hash * 31 + value.charCodeAt(i)) | 0;
  return Math.abs(hash);
};

export type ImageFrameProps = {
  src: string;
  x: number;
  y: number;
  width?: number;
  rotation?: number;
  durationInFrames: number;
  caption?: string;
  delay?: number;
};

/**
 * Archival photo treated via a true SVG ink-to-paper duotone matrix (#2B2B33 -> #F6EFE3),
 * mounted in a deckle-edge torn-paper scrapbook frame with tactile spring slap-in,
 * masking tape strips, and gentle Ken Burns drift.
 */
export const ImageFrame: React.FC<ImageFrameProps> = ({
  src,
  x,
  y,
  width = 400,
  rotation,
  durationInFrames,
  caption,
  delay = 2,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: frameWidth, height: frameHeight } = useVideoConfig();
  const seed = hashString(src);
  const filterId = `duotone-${seed}`;
  const rot = rotation ?? (seed % 7) - 3;

  const progress = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const enter = spring({
    frame: frame - delay,
    fps,
    config: SPRINGS.bouncy,
    durationInFrames: 12,
  });
  const enterClamped = Math.min(1.06, Math.max(0, enter));

  const tapeEnter = spring({
    frame: frame - delay - 4,
    fps,
    config: SPRINGS.snappy,
    durationInFrames: 8,
  });
  const tapeScale = Math.min(1, Math.max(0, tapeEnter));

  const height = width * 0.76;

  return (
    <div
      style={{
        position: "absolute",
        left: x * frameWidth,
        top: y * frameHeight,
        width: width + 32,
        opacity: Math.min(1, enterClamped * 3),
        transform: `translate(-50%, -50%) rotate(${rot + (1 - Math.min(1, enterClamped)) * -5}deg) scale(${0.82 + 0.18 * enterClamped})`,
        filter: `drop-shadow(${SHADOW})`,
        pointerEvents: "none",
      }}
    >
      {/* Inline SVG filter for exact channel ink (#2B2B33) to paper (#F6EFE3) duotone */}
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <defs>
          <filter id={filterId} colorInterpolationFilters="sRGB">
            <feColorMatrix
              type="matrix"
              values="
                0.238 0.467 0.091 0 0.169
                0.230 0.451 0.088 0 0.169
                0.206 0.405 0.079 0 0.200
                0     0     0     1 0
              "
            />
          </filter>
        </defs>
      </svg>

      {/* Torn archival paper frame */}
      <div
        style={{
          width: width + 32,
          padding: 16,
          boxSizing: "border-box",
          backgroundColor: TONES.paperLight,
          clipPath: tornPolygon(seed),
        }}
      >
        <div
          style={{
            position: "relative",
            width,
            height,
            overflow: "hidden",
            backgroundColor: TONES.paperWarm,
            border: `2px solid rgba(43,43,51,0.18)`,
            boxSizing: "border-box",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              transform: `scale(${1 + 0.11 * progress}) translate(${-5 + 10 * progress}px, ${
                -3 + 6 * progress
              }px)`,
            }}
          >
            <Img
              src={src}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                filter: `url(#${filterId}) contrast(1.06)`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Tactile amber masking tape strips */}
      <div
        style={{
          position: "absolute",
          top: -11,
          left: 26,
          width: 82,
          height: 24,
          backgroundColor: COLORS.amber,
          opacity: 0.82 * tapeScale,
          transform: `rotate(-8deg) scale(${0.7 + 0.3 * tapeScale})`,
          borderRadius: 2,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: -11,
          right: 26,
          width: 82,
          height: 24,
          backgroundColor: COLORS.amber,
          opacity: 0.82 * tapeScale,
          transform: `rotate(7deg) scale(${0.7 + 0.3 * tapeScale})`,
          borderRadius: 2,
        }}
      />

      {caption && (
        <div
          style={{
            marginTop: 8,
            textAlign: "center",
            fontFamily: FONTS.body,
            fontWeight: 700,
            fontSize: 21,
            color: COLORS.ink,
            opacity: 0.78,
          }}
        >
          {caption}
        </div>
      )}
    </div>
  );
};
