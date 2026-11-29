import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS, LAYOUT, SHADOW } from "../../theme";

/** One word, in the shape Whisper / @remotion/captions produces. */
export type CaptionToken = {
  text: string;
  startMs: number;
  endMs: number;
  timestampMs?: number | null;
  confidence?: number | null;
};

export type CaptionPage = {
  tokens: CaptionToken[];
  startMs: number;
  endMs: number;
};

export const groupCaptionTokens = (
  tokens: CaptionToken[],
  maxWords = 3,
  maxGapMs = 420,
): CaptionPage[] => {
  const pages: CaptionPage[] = [];
  let current: CaptionToken[] = [];

  const flush = () => {
    if (current.length === 0) return;
    pages.push({
      tokens: current,
      startMs: current[0].startMs,
      endMs: current[current.length - 1].endMs,
    });
    current = [];
  };

  for (const token of tokens) {
    const last = current[current.length - 1];
    const endedSentence = last ? /[.?!]$/.test(last.text.trim()) : false;
    if (
      last &&
      (endedSentence || token.startMs - last.endMs > maxGapMs || current.length >= maxWords)
    ) {
      flush();
    }
    current.push(token);
  }
  flush();
  return pages;
};

export type CaptionProps = {
  captions: CaptionToken[];
  /** Top of the caption block, as a fraction of frame height. */
  y?: number;
  maxWordsPerPage?: number;
  /** Shift the caption clock, in ms. */
  offsetMs?: number;
  fontSize?: number;
};

/**
 * Word-by-word captions on a paper pill. The spoken word is amber with an ink
 * outline so it stays readable at phone size.
 */
export const Caption: React.FC<CaptionProps> = ({
  captions,
  y = LAYOUT.captionY,
  maxWordsPerPage = 3,
  offsetMs = 0,
  fontSize = 56,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const timeMs = (frame / fps) * 1000 - offsetMs;

  const pages = useMemo(
    () => groupCaptionTokens(captions, maxWordsPerPage),
    [captions, maxWordsPerPage],
  );

  const page = pages.find(
    (candidate) => timeMs >= candidate.startMs - 100 && timeMs <= candidate.endMs + 180,
  );

  if (!page) return null;

  const activeIndex = page.tokens.findIndex(
    (token) => timeMs >= token.startMs - 20 && timeMs < token.endMs + 40,
  );

  const padLeft = Math.round(width * LAYOUT.safe.left) + 20;
  const padRight = Math.round(width * LAYOUT.safe.right) + 16;

  return (
    <div
      style={{
        position: "absolute",
        top: y * height,
        left: 0,
        width,
        boxSizing: "border-box",
        display: "flex",
        justifyContent: "center",
        paddingLeft: padLeft,
        paddingRight: padRight,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          maxWidth: "100%",
          backgroundColor: COLORS.paper,
          borderRadius: 30,
          padding: "16px 28px 18px",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "baseline",
          columnGap: 14,
          rowGap: 2,
          boxShadow: SHADOW,
          border: `3px solid rgba(43,43,51,0.08)`,
        }}
      >
        {page.tokens.map((token, index) => {
          const active = index === activeIndex;
          return (
            <span
              key={`${page.startMs}-${index}`}
              style={{
                fontFamily: FONTS.display,
                fontWeight: 800,
                fontSize,
                lineHeight: 1.12,
                letterSpacing: -0.8,
                color: active ? COLORS.amber : COLORS.ink,
                WebkitTextStroke: active ? `1.5px ${COLORS.ink}` : undefined,
                display: "inline-block",
                transform: active ? "scale(1.04)" : "scale(1)",
              }}
            >
              {token.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};
