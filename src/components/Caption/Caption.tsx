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

/**
 * Reconstruct acoustically accurate [startMs, endMs] from Whisper DTW `timestampMs`
 * when available. `whisper.cpp`'s raw `offsets.from/to` linearly smear words across
 * trailing inter-sentence silences (drifting +300-560ms late), whereas `timestampMs`
 * (`t_dtw`) tracks the real spoken vowel center within ~±40ms.
 * Falls back transparently to raw `startMs`/`endMs` when `timestampMs` is absent.
 */
export const normalizeCaptionTimings = (tokens: CaptionToken[]): CaptionToken[] => {
  if (!tokens || tokens.length === 0) return tokens;
  const dtwCount = tokens.filter(
    (t) => typeof t.timestampMs === "number" && Number.isFinite(t.timestampMs),
  ).length;
  if (dtwCount < tokens.length * 0.5) return tokens;

  const cleanLetters = (s: string) => s.trim().replace(/[^\p{L}\p{N}]/gu, "").length;
  const baseDur = (s: string) => Math.max(130, Math.min(760, 90 + cleanLetters(s) * 45));

  const rawStarts = tokens.map((t, i) => {
    const center =
      typeof t.timestampMs === "number" && Number.isFinite(t.timestampMs)
        ? t.timestampMs
        : (t.startMs + t.endMs) * 0.5;
    const prevCenter =
      i > 0 && typeof tokens[i - 1].timestampMs === "number" && Number.isFinite(tokens[i - 1].timestampMs!)
        ? (tokens[i - 1].timestampMs as number)
        : null;
    const lead = baseDur(t.text) * 0.44;
    let start = Math.round(center - lead);
    if (prevCenter !== null) {
      const midBoundary = Math.round(prevCenter + (center - prevCenter) * 0.35);
      start = Math.max(start, midBoundary);
    }
    return Math.max(0, start);
  });

  for (let i = 1; i < rawStarts.length; i++) {
    if (rawStarts[i] < rawStarts[i - 1] + 40) {
      rawStarts[i] = rawStarts[i - 1] + 40;
    }
  }

  return tokens.map((t, i) => {
    const startMs = rawStarts[i];
    const nextStart = i + 1 < tokens.length ? rawStarts[i + 1] : Infinity;
    const trimmed = t.text.trim();
    const isSentenceEnd = /[.?!]$/.test(trimmed);
    const isClauseEnd = /[,;:]$/.test(trimmed);
    const estEnd = startMs + baseDur(t.text) + (isSentenceEnd ? 110 : isClauseEnd ? 60 : 20);
    const endMs = Math.max(startMs + 60, Math.round(Math.min(nextStart, estEnd)));
    return { ...t, startMs, endMs };
  });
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
    const lastTrim = last ? last.text.trim() : "";
    const endedSentence = last ? /[.?!]$/.test(lastTrim) : false;
    const endedClause = last ? /[,;:]$/.test(lastTrim) && (current.length >= 2 || charCount >= 11) : false;
    const nextCharCount = current.length === 0 ? wordLen : charCount + 1 + wordLen;
    const wouldOverflow = current.length > 0 && nextCharCount > maxChars;
    if (
      last &&
      (endedSentence ||
        endedClause ||
        token.startMs - last.endMs > maxGapMs ||
        current.length >= maxWords ||
        wouldOverflow)
    ) {
      flush();
    }
    charCount = current.length === 0 ? wordLen : charCount + 1 + wordLen;
    current.push(token);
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
    () => groupCaptionTokens(normalizeCaptionTimings(captions), maxWordsPerPage),
    [captions, maxWordsPerPage],
  );

  const LEAD_MS = 40;
  let pageIndex = -1;
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i];
    const nextStart = pages[i + 1]?.startMs ?? Infinity;
    const hardEnd = Math.min(p.endMs + 140, nextStart - LEAD_MS - 1);
    if (timeMs >= p.startMs - LEAD_MS && timeMs <= hardEnd) {
      pageIndex = i;
      break;
    }
  }

  if (pageIndex < 0) return null;
  const page = pages[pageIndex];

  const pageStartFrame = Math.round(((page.startMs + offsetMs) / 1000) * fps);
  const pageEnter = spring({
    frame: Math.max(0, frame - pageStartFrame + 2),
    fps,
    config: SPRINGS.bouncy,
    durationInFrames: 6,
  });
  const pageScale = 0.92 + 0.08 * Math.min(1.06, Math.max(0, pageEnter));

  // Always pick the latest started token (zero tail-overlap lag across consecutive words)
  let activeIndex = -1;
  for (let i = page.tokens.length - 1; i >= 0; i--) {
    if (timeMs >= page.tokens[i].startMs - LEAD_MS) {
      activeIndex = i;
      break;
    }
  }
  if (activeIndex < 0) {
    activeIndex = 0;
  }

  const padLeft = Math.round(width * LAYOUT.safe.left) + 18;
  const padRight = Math.round(width * LAYOUT.safe.right) + 16;

  // Gently adapt font size only for long pages/words (common in Indonesian affixes)
  // so captions stay on one clean horizontal card and never crowd the right safe zone.
  const pageTextLen = page.tokens.map((t) => t.text.trim()).join(" ").length;
  const maxWordLen = page.tokens.reduce((m, t) => Math.max(m, t.text.trim().length), 0);
  const byTotal = pageTextLen > 17 ? Math.round((fontSize * 17.5) / pageTextLen) : fontSize;
  const byWord = maxWordLen > 13 ? Math.round((fontSize * 13.5) / maxWordLen) : fontSize;
  const effectiveFontSize = Math.max(40, Math.min(fontSize, byTotal, byWord));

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
          transformOrigin: y !== undefined ? "center top" : "center bottom",
        }}
      >
        {page.tokens.map((token, index) => {
          const active = index === activeIndex;
          const tokenStartFrame = Math.round(((token.startMs + offsetMs) / 1000) * fps);
          const wordPop = active
            ? spring({
                frame: Math.max(0, frame - tokenStartFrame + 1),
                fps,
                config: SPRINGS.bouncy,
                durationInFrames: 5,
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
                fontSize: effectiveFontSize,
                lineHeight: 1.08,
                letterSpacing: -0.7,
                color: COLORS.ink,
                backgroundColor: active ? COLORS.amber : "transparent",
                borderRadius: 13,
                padding: active ? "4px 12px 5px" : "4px 4px 5px",
                display: "inline-block",
                maxWidth: "100%",
                overflowWrap: "anywhere",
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
