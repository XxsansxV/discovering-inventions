/**
 * Chapter card (REFACTOR_NOTES V8): the headline and the year stamp as one card, shown where a
 * chapter starts and gone after CHAPTER_CARD_MS so captions and callouts are never joined by a
 * third text layer. The year's split-flap tiles sit in an accent tab on the card's top edge.
 */
import React from "react";
import { evolvePath } from "@remotion/paths";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { CHAPTER_CARD_MS, HUD, keyLineFontSize } from "../../layout/stage";
import type { ScriptLang } from "../../script";
import { CARD_SHADOW, COLORS, FONTS, LAYOUT, SPRINGS, TONES, type ColorName } from "../../theme";
import { YearStamp, type YearStampKind } from "../YearStamp/YearStamp";

const UNDERLINE = "M 6 10 Q 110 4 210 9 T 394 8";

export const ChapterCard: React.FC<{
  lines: readonly string[];
  accent: ColorName;
  year?: { year: number; kind: YearStampKind; from?: number };
  lang?: ScriptLang;
  onNight?: boolean;
  /** Frames the scene lasts: a short scene keeps the card a little less long. */
  sceneFrames: number;
}> = ({ lines, accent, year, lang, onNight = false, sceneFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const exitAt = Math.min(Math.round((CHAPTER_CARD_MS / 1000) * fps), sceneFrames - 4);
  const enter = Math.min(1.06, Math.max(0, spring({ frame: frame - 1, fps, config: SPRINGS.bouncy, durationInFrames: 11 })));
  const exit = Math.max(0, Math.min(1, spring({ frame: frame - exitAt, fps, config: SPRINGS.snappy, durationInFrames: 9 })));
  if (frame >= exitAt + 10) return null;
  const underline = Math.max(0, Math.min(1, spring({ frame: frame - 6, fps, config: SPRINGS.snappy, durationInFrames: 14 })));
  const ink = onNight ? COLORS.paper : COLORS.ink;
  const padLeft = Math.round(width * LAYOUT.safe.left) + 18;
  const padRight = Math.round(width * LAYOUT.safe.right) + 16;
  const tab = year ? 30 : 0;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: height * HUD.keyTextTop + tab,
          left: padLeft,
          right: padRight,
          display: "flex",
          justifyContent: "center",
          transform: `translateY(${(-70 * exit).toFixed(1)}px) scale(${(0.86 + 0.14 * enter).toFixed(4)}) rotate(-0.6deg)`,
          opacity: Math.min(1, enter * 3) * (1 - exit),
        }}
      >
        <div
          style={{
            position: "relative",
            backgroundColor: onNight ? COLORS.night : TONES.paperLight,
            border: `4px solid ${ink}`,
            borderRadius: 20,
            boxShadow: onNight ? `5px 5px 0px ${COLORS.amber}` : CARD_SHADOW,
            padding: year ? "34px 26px 10px" : "10px 26px 10px",
            maxWidth: "100%",
          }}
        >
          {year && (
            <div
              style={{
                position: "absolute",
                left: 22,
                top: -tab - 14,
                backgroundColor: COLORS[accent],
                border: `4px solid ${ink}`,
                borderRadius: 14,
                padding: "6px 10px",
                boxShadow: CARD_SHADOW,
              }}
            >
              <YearStamp inline year={year.year} kind={year.kind} from={year.from} lang={lang} fontSize={46} />
            </div>
          )}
          {lines.map((line, i) => (
            <div
              key={`${line}-${i}`}
              style={{
                fontFamily: FONTS.display,
                fontWeight: 800,
                fontSize: keyLineFontSize(line, false),
                lineHeight: 1.12,
                letterSpacing: -1,
                color: ink,
                textAlign: "center",
                textWrap: "balance",
              }}
            >
              {line}
            </div>
          ))}
          <svg viewBox="0 0 400 16" width="100%" height={12} preserveAspectRatio="none" style={{ display: "block", marginTop: 6, overflow: "visible" }}>
            <path d={UNDERLINE} {...evolvePath(underline, UNDERLINE)} fill="none" stroke={COLORS[accent]} strokeWidth={7} strokeLinecap="round" />
          </svg>
        </div>
      </div>
    </AbsoluteFill>
  );
};
