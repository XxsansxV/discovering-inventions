import React, { useMemo } from "react";
import { evolvePath } from "@remotion/paths";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { CARD_SHADOW, COLORS, FONTS, SPRINGS, TONES, type ColorName } from "../../theme";
import { calloutFontSize, calloutLabelCenter } from "../../layout/stage";

export type CalloutProps = {
  text: string;
  /** Arrow target in screen px (the composition projects the world-space target through the camera). */
  target: { x: number; y: number };
  /** Label centre in screen space, as frame fractions (clamped into the stage band). */
  labelX?: number;
  labelY?: number;
  color?: ColorName;
  delay?: number;
  fontSize?: number;
  /** diagramBoard step number: a badge on the label and a pulse ring on the part. */
  step?: number;
};

/** A tactile editorial label + hand-drawn arrow that draws itself toward a target via evolvePath. */
export const Callout: React.FC<CalloutProps> = ({
  text,
  target,
  labelX,
  labelY,
  color = "coral",
  delay = 3,
  fontSize = 40,
  step,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const trimmedText = text.trim();
  const effectiveFontSize = calloutFontSize(trimmedText, fontSize);
  const label = calloutLabelCenter(trimmedText, target, labelX, labelY);
  const lx = label.x / width;
  const ly = label.y / height;

  const startX = label.x;
  const startY = label.y;
  const endX = target.x;
  const endY = target.y;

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
        {step !== undefined && headProg > 0.5 && (() => {
          const u = Math.min(1, Math.max(0, (frame - delay - 10) / 16));
          return (
            <>
              <circle cx={endX} cy={endY} r={14 + 40 * u} fill="none" stroke={accent} strokeWidth={6 * (1 - u) + 1} opacity={1 - u * 0.8} />
              <circle cx={endX} cy={endY} r={11} fill={accent} stroke={COLORS.ink} strokeWidth={3.5} />
            </>
          );
        })()}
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
            maxWidth: 420,
            textAlign: "center",
            whiteSpace: trimmedText.length > 18 ? "normal" : "nowrap",
            textWrap: "balance",
            pointerEvents: "none",
          }}
        >
          {step !== undefined && (
            <span
              style={{
                display: "inline-block",
                minWidth: effectiveFontSize * 0.95,
                marginRight: 10,
                borderRadius: 999,
                backgroundColor: accent,
                color: COLORS.ink,
                border: `3px solid ${COLORS.ink}`,
                fontSize: effectiveFontSize * 0.7,
                lineHeight: 1.25,
                verticalAlign: "middle",
              }}
            >
              {step}
            </span>
          )}
          {trimmedText}
        </div>
      )}
    </>
  );
};
