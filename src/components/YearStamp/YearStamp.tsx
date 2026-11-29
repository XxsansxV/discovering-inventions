import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS, SHADOW, SPRINGS } from "../../theme";

const formatYear = (year: number) => {
  const digits = String(Math.abs(year)).split("");
  return { digits, suffix: year < 0 ? "BCE" : "" };
};

const FlipDigit: React.FC<{
  oldChar: string;
  newChar: string;
  delay: number;
  size: number;
}> = ({ oldChar, newChar, delay, size }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const raw = spring({
    frame: frame - delay,
    fps,
    config: SPRINGS.snappy,
    durationInFrames: 14,
  });
  const progress = Math.max(0, Math.min(1, raw));
  const width = size * 0.64;
  const height = size * 1.14;
  const changed = oldChar !== newChar;

  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        overflow: "hidden",
      }}
    >
      {changed ? (
        <>
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transform: `translateY(${-progress * 100}%)`,
              color: COLORS.ink,
            }}
          >
            {oldChar}
          </div>
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transform: `translateY(${(1 - progress) * 100}%)`,
              color: COLORS.ink,
            }}
          >
            {newChar}
          </div>
        </>
      ) : (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: COLORS.ink,
          }}
        >
          {newChar}
        </div>
      )}
    </div>
  );
};

export type YearStampProps = {
  year: number;
  /** Starting year. Defaults to one year earlier on the number line. */
  from?: number;
  x?: number;
  y?: number;
  fontSize?: number;
};

/** A flip-clock style year counter that ticks into place. */
export const YearStamp: React.FC<YearStampProps> = ({
  year,
  from,
  x = 0.44,
  y = 0.16,
  fontSize = 112,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const target = formatYear(year);
  const start = formatYear(from ?? year - 1);

  const pop = spring({
    frame,
    fps,
    config: SPRINGS.bouncy,
    durationInFrames: 12,
  });

  const oldDigits = start.digits
    .join("")
    .padStart(target.digits.length, " ")
    .split("");

  return (
    <div
      style={{
        position: "absolute",
        left: x * width,
        top: y * height,
        transform: `translate(-50%, -50%) scale(${0.88 + 0.12 * Math.min(1, pop)})`,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          position: "relative",
          backgroundColor: COLORS.paper,
          border: `4px solid ${COLORS.ink}`,
          borderRadius: 22,
          padding: "12px 24px 16px",
          boxShadow: SHADOW,
          display: "flex",
          alignItems: "baseline",
          gap: 10,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 14,
            right: 14,
            top: 0,
            height: 8,
            backgroundColor: COLORS.amber,
            borderBottomLeftRadius: 4,
            borderBottomRightRadius: 4,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 18,
            right: 18,
            top: "54%",
            height: 2,
            backgroundColor: COLORS.ink,
            opacity: 0.14,
          }}
        />
        <div
          style={{
            display: "flex",
            fontFamily: FONTS.display,
            fontWeight: 800,
            fontSize,
            lineHeight: 1,
            letterSpacing: -3,
            fontVariantNumeric: "tabular-nums",
            marginTop: 8,
          }}
        >
          {target.digits.map((char, index) => (
            <FlipDigit
              key={index}
              oldChar={oldDigits[index] ?? " "}
              newChar={char}
              delay={(target.digits.length - 1 - index) * 2}
              size={fontSize}
            />
          ))}
        </div>
        {target.suffix && (
          <div
            style={{
              fontFamily: FONTS.display,
              fontWeight: 800,
              fontSize: fontSize * 0.28,
              letterSpacing: 1,
              color: COLORS.ink,
              paddingBottom: 8,
            }}
          >
            {target.suffix}
          </div>
        )}
      </div>
    </div>
  );
};
