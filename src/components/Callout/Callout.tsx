import React, { useMemo } from "react";
import { evolvePath } from "@remotion/paths";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { CARD_SHADOW, COLORS, FONTS, LAYOUT, SPRINGS, TONES, type ColorName } from "../../theme";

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

/** A tactile editorial label + hand-drawn arrow that draws itself toward a target via evolvePath. */
export const Callout: React.FC<CalloutProps> = ({
  text,
  targetX,
  targetY,
  labelX,
  labelY,
  color = "coral",
  delay = 3,
  fontSize = 40,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const trimmedText = text.trim();
  const effectiveFontSize =
    trimmedText.length > 16
      ? Math.max(32, Math.min(fontSize, Math.round((fontSize * 16) / trimmedText.length)))
      : fontSize;
  const maxCardWidth = 420;
  const estCardWidth = Math.min(maxCardWidth, Math.round(trimmedText.length * effectiveFontSize * 0.62) + 58);
  const leftSafePx = width * LAYOUT.safe.left + 16;
  const rightSafePx = width * (1 - LAYOUT.safe.right) - 16;
  const minLx = (leftSafePx + estCardWidth / 2) / width;
  const maxLx = Math.max(minLx, (rightSafePx - estCardWidth / 2) / width);

  const rawLx = labelX ?? (targetX < 0.5 ? targetX + 0.28 : targetX - 0.28);
  const lx = Math.min(Math.min(0.68, maxLx), Math.max(Math.max(0.22, minLx), rawLx));
  const ly = Math.min(0.6, Math.max(0.18, labelY ?? targetY - 0.16));

  const startX = lx * width;
  const startY = ly * height;
  const endX = targetX * width;
  const endY = targetY * height;

  const { path, headPath } = useMemo(() => {
    const bend = 0.16;
    const cx = (startX + endX) / 2 + (endY - startY) * bend;
    const cy = (startY + endY) / 2 - (endX - startX) * bend;
    const tangent = Math.atan2(endY - cy, endX - cx);
    const headLen = 28;
    const spread = 0.5;
    const ax = endX - Math.cos(tangent - spread) * headLen;
    const ay = endY - Math.sin(tangent - spread) * headLen;
    const bx = endX - Math.cos(tangent + spread) * headLen;
    const by = endY - Math.sin(tangent + spread) * headLen;
    return {
      path: `M ${startX} ${startY} Q ${cx} ${cy} ${endX} ${endY}`,
      headPath: `M ${ax} ${ay} L ${endX} ${endY} L ${bx} ${by}`,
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

  const headRaw = spring({
    frame: frame - delay - 8,
    fps,
    config: SPRINGS.snappy,
    durationInFrames: 8,
  });
  const headProg = Math.max(0, Math.min(1, headRaw));
  const drawnHead = evolvePath(headProg, headPath);

  const labelPop = spring({
    frame: frame - delay - 2,
    fps,
    config: SPRINGS.bouncy,
    durationInFrames: 10,
  });
  const labelClamped = Math.min(1.08, Math.max(0, labelPop));
  const accent = COLORS[color];

  return (
    <>
      <svg
        width={width}
        height={height}
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        {progress > 0.01 && (
          <>
            {/* Crisp paper halo stroke so arrow always reads cleanly over props/backgrounds */}
            <path
              d={path}
              {...drawn}
              fill="none"
              stroke={COLORS.paper}
              strokeWidth={11}
              strokeLinecap="round"
            />
            <path
              d={path}
              {...drawn}
              fill="none"
              stroke={accent}
              strokeWidth={6}
              strokeLinecap="round"
            />
          </>
        )}
        {headProg > 0.01 && (
          <>
            <path
              d={headPath}
              {...drawnHead}
              fill="none"
              stroke={COLORS.paper}
              strokeWidth={11}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={headPath}
              {...drawnHead}
              fill="none"
              stroke={accent}
              strokeWidth={6}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}
      </svg>

      {labelClamped > 0.01 && (
        <div
          style={{
            position: "absolute",
            left: lx * width,
            top: ly * height,
            transform: `translate(-50%, -50%) scale(${0.7 + 0.3 * labelClamped}) rotate(-1.5deg)`,
            opacity: Math.min(1, labelClamped * 2),
            backgroundColor: TONES.paperLight,
            border: `4px solid ${COLORS.ink}`,
            borderLeft: `14px solid ${accent}`,
            borderRadius: 16,
            padding: "10px 20px 11px",
            boxShadow: CARD_SHADOW,
            fontFamily: FONTS.display,
            fontWeight: 800,
            fontSize: effectiveFontSize,
            lineHeight: 1.12,
            color: COLORS.ink,
            maxWidth: maxCardWidth,
            textAlign: "center",
            whiteSpace: trimmedText.length > 18 ? "normal" : "nowrap",
            textWrap: "balance",
            pointerEvents: "none",
          }}
        >
          {trimmedText}
        </div>
      )}
    </>
  );
};
