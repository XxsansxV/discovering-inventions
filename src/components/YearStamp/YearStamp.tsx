import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { DEFAULT_SCRIPT_LANG, type ScriptLang } from "../../script";
import { CARD_SHADOW, COLORS, FONTS, SPRINGS, TONES } from "../../theme";

export type YearStampKind = "exact" | "decade" | "circa";

const formatYear = (
  year: number,
  lang: ScriptLang = DEFAULT_SCRIPT_LANG,
  kind: YearStampKind = "exact",
) => {
  const digits = String(Math.abs(year)).split("");
  const eraSuffix = lang === "en" ? "BCE" : "SM";
  const parts: string[] = [];
  // Decades read "1850-an" (id) / "1850s" (en); circa reads "± 2000 SM".
  if (kind === "decade") parts.push(lang === "en" ? "s" : "-AN");
  if (year < 0) parts.push(eraSuffix);
  return { digits, prefix: kind === "circa" ? "±" : "", suffix: parts.join(" ") };
};

const FlipTile: React.FC<{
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
  const width = Math.round(size * 0.68);
  const height = Math.round(size * 1.14);
  const changed = oldChar !== newChar;

  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        backgroundColor: COLORS.ink,
        borderRadius: Math.round(size * 0.14),
        overflow: "hidden",
        boxShadow: `inset 0 -3px 0 rgba(0,0,0,0.18)`,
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
              color: COLORS.paper,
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
              color: COLORS.paper,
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
            color: COLORS.paper,
          }}
        >
          {newChar}
        </div>
      )}
      {/* Tactile mechanical split-flap center hinge line */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: "50%",
          height: 3,
          marginTop: -1.5,
          backgroundColor: COLORS.paper,
          opacity: 0.22,
        }}
      />
    </div>
  );
};

export type YearStampProps = {
  year: number;
  /** Exact year, a decade ("1850-an"), or an approximate year ("± 2000 SM"). */
  kind?: YearStampKind;
  /** Starting year. Defaults to one year earlier on the number line. */
  from?: number;
  /** Language for era suffix ("SM" for Indonesian, "BCE" for English). Defaults to "id". */
  lang?: ScriptLang;
  x?: number;
  y?: number;
  fontSize?: number;
  /** Chapter-card mode (V8): just the tiles and era pill, laid out by the parent card. */
  inline?: boolean;
};

/** A tactile split-flap year stamp that ticks into place in the top-safe area. */
export const YearStamp: React.FC<YearStampProps> = ({
  year,
  kind = "exact",
  from,
  lang = DEFAULT_SCRIPT_LANG,
  x = 0.44,
  y = 0.145,
  fontSize = 86,
  inline = false,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const target = formatYear(year, lang, kind);
  const start = formatYear(from ?? year - 1, lang);

  const pop = spring({
    frame,
    fps,
    config: SPRINGS.bouncy,
    durationInFrames: 11,
  });
  const clamped = Math.min(1.06, Math.max(0, pop));

  const oldDigits = start.digits
    .join("")
    .padStart(target.digits.length, " ")
    .split("");

  if (inline) {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {target.prefix && (
          <div style={{ fontFamily: FONTS.display, fontWeight: 800, fontSize: Math.round(fontSize * 0.62), lineHeight: 1, color: COLORS.ink }}>
            {target.prefix}
          </div>
        )}
        <div style={{ display: "flex", gap: 5, fontFamily: FONTS.display, fontWeight: 800, fontSize, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
          {target.digits.map((char, index) => (
            <FlipTile key={index} oldChar={oldDigits[index] ?? " "} newChar={char} delay={2 + (target.digits.length - 1 - index) * 2} size={fontSize} />
          ))}
        </div>
        {target.suffix && (
          <div
            style={{
              backgroundColor: COLORS.amber,
              border: `3px solid ${COLORS.ink}`,
              borderRadius: 9,
              padding: "5px 8px 4px",
              fontFamily: FONTS.display,
              fontWeight: 800,
              fontSize: Math.max(18, Math.round(fontSize * 0.34)),
              letterSpacing: 0.8,
              lineHeight: 1,
              color: COLORS.ink,
            }}
          >
            {target.suffix}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      style={{
        position: "absolute",
        left: x * width,
        top: y * height,
        transform: `translate(-50%, -50%) scale(${0.86 + 0.14 * clamped}) rotate(${-1.2 * Math.min(1, clamped)}deg)`,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          position: "relative",
          backgroundColor: TONES.paperLight,
          border: `4px solid ${COLORS.ink}`,
          borderRadius: 20,
          padding: "10px 14px 12px",
          boxShadow: CARD_SHADOW,
          display: "flex",
          alignItems: "center",
          gap: 10,
        }}
      >
        {target.prefix && (
          <div
            style={{
              fontFamily: FONTS.display,
              fontWeight: 800,
              fontSize: Math.round(fontSize * 0.62),
              lineHeight: 1,
              color: COLORS.ink,
            }}
          >
            {target.prefix}
          </div>
        )}
        <div
          style={{
            display: "flex",
            gap: 6,
            fontFamily: FONTS.display,
            fontWeight: 800,
            fontSize,
            lineHeight: 1,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {target.digits.map((char, index) => (
            <FlipTile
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
              backgroundColor: COLORS.amber,
              border: `3px solid ${COLORS.ink}`,
              borderRadius: 10,
              padding: "6px 10px 5px",
              fontFamily: FONTS.display,
              fontWeight: 800,
              fontSize: Math.max(20, Math.round(fontSize * 0.3)),
              letterSpacing: 0.8,
              lineHeight: 1,
              color: COLORS.ink,
            }}
          >
            {target.suffix}
          </div>
        )}
      </div>
    </div>
  );
};
