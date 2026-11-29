import React from "react";
import { Img, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS, SHADOW } from "../../theme";

const rand = (seed: number, index: number) => {
  const value = Math.sin(seed * 999.7 + index * 37.31) * 10000;
  return value - Math.floor(value);
};

const tornPolygon = (seed: number) => {
  const points: string[] = [];
  const steps = 7;

  for (let i = 0; i <= steps; i++) {
    points.push(`${(i / steps) * 100}% ${rand(seed, i) * 2.4}%`);
  }
  for (let i = 1; i <= steps; i++) {
    points.push(`${100 - rand(seed, 20 + i) * 2.4}% ${(i / steps) * 100}%`);
  }
  for (let i = steps - 1; i >= 0; i--) {
    points.push(`${(i / steps) * 100}% ${100 - rand(seed, 40 + i) * 2.4}%`);
  }
  for (let i = steps - 1; i >= 1; i--) {
    points.push(`${rand(seed, 60 + i) * 2.4}% ${(i / steps) * 100}%`);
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
};

/**
 * A photo treated as a warm duotone print in a torn-paper frame, with a slow
 * Ken Burns move. Real people stay as still portraits.
 */
export const ImageFrame: React.FC<ImageFrameProps> = ({
  src,
  x,
  y,
  width = 420,
  rotation,
  durationInFrames,
  caption,
}) => {
  const frame = useCurrentFrame();
  const { width: frameWidth, height: frameHeight } = useVideoConfig();
  const seed = hashString(src);
  const rot = rotation ?? (seed % 7) - 3;
  const progress = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const height = width * 0.78;

  return (
    <div
      style={{
        position: "absolute",
        left: x * frameWidth,
        top: y * frameHeight,
        width: width + 28,
        transform: `translate(-50%, -50%) rotate(${rot}deg)`,
        filter: `drop-shadow(${SHADOW})`,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          width: width + 28,
          padding: 14,
          backgroundColor: COLORS.paper,
          clipPath: tornPolygon(seed),
        }}
      >
        <div
          style={{
            position: "relative",
            width,
            height,
            overflow: "hidden",
            backgroundColor: COLORS.ink,
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              transform: `scale(${1 + 0.12 * progress}) translate(${-6 + 12 * progress}px, ${
                -4 + 8 * progress
              }px)`,
            }}
          >
            <Img
              src={src}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                filter: "grayscale(1) sepia(0.38) contrast(1.1) brightness(1.03)",
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                backgroundColor: COLORS.ink,
                mixBlendMode: "multiply",
                opacity: 0.1,
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                backgroundColor: COLORS.paper,
                mixBlendMode: "screen",
                opacity: 0.1,
              }}
            />
          </div>
        </div>
      </div>

      {/* Tape */}
      <div
        style={{
          position: "absolute",
          top: -12,
          left: 26,
          width: 88,
          height: 26,
          backgroundColor: COLORS.amber,
          opacity: 0.8,
          transform: "rotate(-9deg)",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: -12,
          right: 26,
          width: 88,
          height: 26,
          backgroundColor: COLORS.amber,
          opacity: 0.8,
          transform: "rotate(8deg)",
        }}
      />

      {caption && (
        <div
          style={{
            marginTop: 10,
            textAlign: "center",
            fontFamily: FONTS.body,
            fontWeight: 600,
            fontSize: 22,
            color: COLORS.ink,
            opacity: 0.75,
          }}
        >
          {caption}
        </div>
      )}
    </div>
  );
};
