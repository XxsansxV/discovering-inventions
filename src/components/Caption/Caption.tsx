import React, { useMemo } from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { CARD_SHADOW, COLORS, FONTS, LAYOUT, SPRINGS, TONES } from "../../theme";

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
  maxGapMs = 380,
  maxChars = 20,
): CaptionPage[] => {
  const pages: CaptionPage[] = [];
  let current: CaptionToken[] = [];
  let charCount = 0;

  const flush = () => {
    if (current.length === 0) return;
    pages.push({
      tokens: current,
      startMs: current[0].startMs,
      endMs: current[current.length - 1].endMs,
    });
    current = [];
    charCount = 0;
  };

  for (const token of tokens) {
    const last = current[current.length - 1];
    const wordLen = token.text.trim().length;
    const endedSentence = last ? /[.?!]$/.test(last.text.trim()) : false;
    const wouldOverflow = current.length > 0 && charCount + wordLen + 1 > maxChars;
    if (
      last &&
      (endedSentence ||
        token.startMs - last.endMs > maxGapMs ||
        current.length >= maxWords ||
        wouldOverflow)
    ) {
      flush();
    }
    current.push(token);
    charCount += wordLen + 1;
  }
  flush();
  return pages;
};

export type CaptionProps = {
  captions: CaptionToken[];
  /** Optional explicit top position as a fraction of frame height. Defaults to bottom-anchored above 20% safe zone. */
  y?: number;
  maxWordsPerPage?: number;
  /** Shift the caption clock, in ms. */
  offsetMs?: number;
  fontSize?: number;
};

/**
 * Word-by-word tactile editorial captions (v2).
 * Anchored cleanly above the 20% bottom UI safe zone so captions never cover
 * character torsos, faces, or gestures. Spoken word pops in an amber badge
 * with crisp charcoal ink text (AAA phone-screen contrast).
 */
export const Caption: React.FC<CaptionProps> = ({
  captions,
  y,
  maxWordsPerPage = 3,
  offsetMs = 0,
  fontSize = 52,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const timeMs = (frame / fps) * 1000 - offsetMs;

  const pages = useMemo(
    () => groupCaptionTokens(captions, maxWordsPerPage),
    [captions, maxWordsPerPage],
  );

  let pageIndex = -1;
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i];
    const nextStart = pages[i + 1]?.startMs ?? Infinity;
    const hardEnd = Math.min(p.endMs + 45, nextStart - 10);
    if (timeMs >= p.startMs - 55 && timeMs <= hardEnd) {
      pageIndex = i;
      break;
    }
  }

  if (pageIndex < 0) return null;
  const page = pages[pageIndex];

  const pageStartFrame = Math.round(((page.startMs + offsetMs) / 1000) * fps);
  const pageEnter = spring({
    frame: Math.max(0, frame - pageStartFrame + 1),
    fps,
    config: SPRINGS.bouncy,
    durationInFrames: 8,
  });
  const pageScale = 0.9 + 0.1 * Math.min(1.06, Math.max(0, pageEnter));

  let activeIndex = page.tokens.findIndex(
    (token) => timeMs >= token.startMs - 25 && timeMs < token.endMs + 35,
  );
  if (activeIndex < 0) {
    // Hold highlight on the last started token within this page
    for (let i = page.tokens.length - 1; i >= 0; i--) {
      if (timeMs >= page.tokens[i].startMs - 25) {
        activeIndex = i;
        break;
      }
    }
  }

  const padLeft = Math.round(width * LAYOUT.safe.left) + 18;
  const padRight = Math.round(width * LAYOUT.safe.right) + 16;

  const verticalStyle: React.CSSProperties =
    y !== undefined
      ? { top: y * height }
      : { bottom: Math.round(height * (LAYOUT.safe.bottom + 0.012)) };

  return (
    <div
      style={{
        position: "absolute",
        ...verticalStyle,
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
          backgroundColor: TONES.paperLight,
          borderRadius: 24,
          padding: "13px 22px 15px",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "center",
          columnGap: 10,
          rowGap: 6,
          boxShadow: CARD_SHADOW,
          border: `4px solid ${COLORS.ink}`,
          transform: `scale(${pageScale})`,
          transformOrigin: "center bottom",
        }}
      >
        {page.tokens.map((token, index) => {
          const active = index === activeIndex;
          const tokenStartFrame = Math.round(((token.startMs + offsetMs) / 1000) * fps);
          const wordPop = active
            ? spring({
                frame: Math.max(0, frame - tokenStartFrame),
                fps,
                config: SPRINGS.bouncy,
                durationInFrames: 7,
              })
            : 0;
          const popClamped = Math.min(1.08, Math.max(0, wordPop));
          const tilt = active ? (index % 2 === 0 ? -1.4 : 1.4) * Math.min(1, popClamped) : 0;

          return (
            <span
              key={`${page.startMs}-${index}`}
              style={{
                fontFamily: FONTS.display,
                fontWeight: 800,
                fontSize,
                lineHeight: 1.08,
                letterSpacing: -0.7,
                color: COLORS.ink,
                backgroundColor: active ? COLORS.amber : "transparent",
                borderRadius: 13,
                padding: active ? "4px 12px 5px" : "4px 4px 5px",
                display: "inline-block",
                transform: active
                  ? `translateY(${-3 * popClamped}px) scale(${0.96 + 0.08 * popClamped}) rotate(${tilt}deg)`
                  : "scale(1)",
                boxShadow: active ? `0 0 0 2.5px ${COLORS.ink}` : undefined,
              }}
            >
              {token.text.trim()}
            </span>
          );
        })}
      </div>
    </div>
  );
};
