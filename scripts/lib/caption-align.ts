/**
 * Caption ↔ narration sequence alignment (REFACTOR_NOTES W8).
 *
 * Policy (also in PRODUCTION_GUIDE.md): captions show what is SPOKEN. Spelling is normalised to
 * the script for proper nouns, foreign terms and obvious ASR errors; genuine wording differences
 * (synonyms, numbers read aloud, reordered phrases) keep the spoken words and are only reported.
 *
 * Alignment is difflib-style opcodes over the whole narration (equal / replace / insert / delete),
 * so one caption token can become several script words and vice versa. Timing is carried over:
 * merged words take the first token's start and DTW onset and the last token's end; split words
 * share the token's span evenly.
 */
import { matchingBlocks } from "./difflib.ts";

export type CaptionToken = { text: string; startMs: number; endMs: number; timestampMs?: number | null; confidence?: number | null };
export type AlignChange = {
  kind: "fixed" | "kept";
  reason: string;
  spoken: string;
  script: string;
  atMs: number;
  sceneId?: string;
};

const norm = (w: string) =>
  w
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");

const NUMBER_WORDS = new Set(
  "nol satu dua tiga empat lima enam tujuh delapan sembilan sepuluh sebelas belas puluh seratus ratus seribu ribu juta miliar sm masehi".split(" "),
);
const isNumeric = (words: string[]) => words.some((w) => /\d/.test(w) || NUMBER_WORDS.has(norm(w)));
const isProper = (raw: string) => /^[^\p{L}]*\p{Lu}/u.test(raw);
/** Spellings that rarely occur in Indonesian: a strong hint the word is a foreign term. */
const looksForeign = (w: string) => /[vqxz]|sh|ph|th|ck|ee|oo/.test(norm(w));

/** difflib ratio over characters: 2·matches / total length. */
export const charRatio = (a: string, b: string): number => {
  const x = [...a];
  const y = [...b];
  if (x.length + y.length === 0) return 1;
  const m = matchingBlocks(x, y).reduce((s, blk) => s + blk.size, 0);
  return (2 * m) / (x.length + y.length);
};

type Op = { tag: "equal" | "replace" | "insert" | "delete"; i1: number; i2: number; j1: number; j2: number };

/** difflib get_opcodes() over two word lists. */
export const opcodes = (a: readonly string[], b: readonly string[]): Op[] => {
  const ops: Op[] = [];
  let i = 0;
  let j = 0;
  for (const blk of [...matchingBlocks(a, b), { a: a.length, b: b.length, size: 0 }]) {
    const tag = i < blk.a && j < blk.b ? "replace" : i < blk.a ? "delete" : j < blk.b ? "insert" : null;
    if (tag) ops.push({ tag, i1: i, i2: blk.a, j1: j, j2: blk.b });
    if (blk.size) ops.push({ tag: "equal", i1: blk.a, i2: blk.a + blk.size, j1: blk.b, j2: blk.b + blk.size });
    i = blk.a + blk.size;
    j = blk.b + blk.size;
  }
  return ops;
};

/** Decide whether a replaced span is a spelling problem (fix) or a real wording difference (keep). */
export const classify = (scriptWords: string[], spokenWords: string[]): { fix: boolean; reason: string } => {
  const a = scriptWords.map(norm).join("").replace(/\s+/g, "");
  const b = spokenWords.map(norm).join("").replace(/\s+/g, "");
  if (a === b) return { fix: true, reason: "spacing / punctuation" };
  if (scriptWords.length > 4 || spokenWords.length > 4) return { fix: false, reason: "long divergence" };
  if (isNumeric(scriptWords) || isNumeric(spokenWords)) return { fix: false, reason: "number read aloud" };
  const ratio = charRatio(a, b);
  if (ratio >= 0.6) return { fix: true, reason: `spelling (${ratio.toFixed(2)})` };
  if (scriptWords.some(isProper)) return { fix: true, reason: "proper noun" };
  if (scriptWords.some(looksForeign) && ratio >= 0.3) return { fix: true, reason: "foreign term" };
  return { fix: false, reason: "different wording" };
};

/** Replace caption tokens [j1, j2) by `words`, carrying the timing over (merge or split). */
export const retime = (tokens: CaptionToken[], words: string[]): CaptionToken[] => {
  const m = tokens.length;
  const n = words.length;
  const lead = tokens[0]?.text.match(/^\s*/)?.[0] ?? "";
  if (n === 0) return [];
  if (n <= m) {
    return words.map((w, k) => {
      const from = Math.floor((k * m) / n);
      const to = Math.max(from + 1, Math.floor(((k + 1) * m) / n));
      const first = tokens[from];
      const last = tokens[to - 1];
      return { ...first, text: `${k === 0 ? lead : ""}${w}`, endMs: last.endMs };
    });
  }
  return words.map((w, k) => {
    const t = Math.floor((k * m) / n);
    const tok = tokens[t];
    const share = words.filter((_, q) => Math.floor((q * m) / n) === t).length;
    const idx = k - words.findIndex((_, q) => Math.floor((q * m) / n) === t);
    const span = (tok.endMs - tok.startMs) / share;
    const startMs = Math.round(tok.startMs + idx * span);
    const onset = typeof tok.timestampMs === "number" ? Math.round(tok.timestampMs + idx * span) : tok.timestampMs;
    return { ...tok, text: `${k === 0 ? lead : ""}${w}`, startMs, endMs: Math.round(startMs + span), timestampMs: onset };
  });
};

export type NarrationWord = { raw: string; sceneId?: string };

/**
 * Align captions to the narration and apply the spelling policy.
 * Returns new tokens plus every fixed or kept difference (for the report).
 */
export const alignCaptions = (tokens: CaptionToken[], narration: NarrationWord[]): { tokens: CaptionToken[]; changes: AlignChange[] } => {
  const a = narration.map((w) => norm(w.raw));
  const b = tokens.map((t) => t.text.split(/\s+/).map(norm).filter(Boolean).join(" "));
  const out: CaptionToken[] = [];
  const changes: AlignChange[] = [];
  for (const op of opcodes(a, b)) {
    const span = tokens.slice(op.j1, op.j2);
    if (op.tag !== "replace") {
      out.push(...span);
      if (op.tag === "insert") {
        changes.push({ kind: "kept", reason: "spoken, not in script", spoken: span.map((t) => t.text.trim()).join(" "), script: "", atMs: span[0].startMs, sceneId: narration[op.i1]?.sceneId ?? narration[op.i1 - 1]?.sceneId });
      } else if (op.tag === "delete") {
        changes.push({ kind: "kept", reason: "in script, not spoken", spoken: "", script: narration.slice(op.i1, op.i2).map((w) => w.raw).join(" "), atMs: tokens[op.j1]?.startMs ?? tokens[op.j1 - 1]?.endMs ?? 0, sceneId: narration[op.i1].sceneId });
      }
      continue;
    }
    const scriptWords = narration.slice(op.i1, op.i2).map((w) => w.raw);
    const spokenWords = span.map((t) => t.text.trim());
    const { fix, reason } = classify(scriptWords, spokenWords);
    changes.push({ kind: fix ? "fixed" : "kept", reason, spoken: spokenWords.join(" "), script: scriptWords.join(" "), atMs: span[0].startMs, sceneId: narration[op.i1].sceneId });
    out.push(...(fix ? retime(span, scriptWords) : span));
  }
  return { tokens: out, changes };
};

/**
 * Manual correction (`npm run captions:fix`): replace the first (or `nth`) occurrence of the
 * phrase `from` with `to`, with the same timing rules. Throws when the phrase is not found.
 */
export const fixPhrase = (tokens: CaptionToken[], from: string, to: string, nth = 1): { tokens: CaptionToken[]; atMs: number } => {
  const want = from.split(/\s+/).map(norm).filter(Boolean);
  const words = tokens.map((t) => norm(t.text));
  let seen = 0;
  for (let i = 0; i + want.length <= words.length; i++) {
    if (want.every((w, k) => words[i + k] === w) && ++seen === nth) {
      const span = tokens.slice(i, i + want.length);
      const replaced = retime(span, to.split(/\s+/).filter(Boolean));
      return { tokens: [...tokens.slice(0, i), ...replaced, ...tokens.slice(i + want.length)], atMs: span[0].startMs };
    }
  }
  throw new Error(`"${from}" not found in captions${nth > 1 ? ` (occurrence ${nth})` : ""}`);
};

/** Whisper initial prompt: proper nouns and foreign terms from the title, facts and narration. */
export const vocabularyPrompt = (title: string, facts: readonly string[], narration: readonly string[]): string => {
  const terms = new Set<string>();
  const take = (text: string, sentenceAware: boolean) => {
    const words = text.split(/\s+/);
    words.forEach((raw, i) => {
      const w = raw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
      if (w.length < 3) return;
      const sentenceStart = i === 0 || /[.!?:]$/.test(words[i - 1] ?? "");
      if ((isProper(w) && !(sentenceAware && sentenceStart)) || looksForeign(w)) terms.add(w);
    });
  };
  // The title is Title Case, so it only feeds the lower-case filter below, not the term list.
  for (const f of facts) take(f, true);
  for (const n of narration) take(n, true);
  // A capitalised word that also occurs in lower case is an ordinary word (Title Case titles).
  const lower = new Set([title, ...facts, ...narration].join(" ").split(/\s+/).filter((w) => /^\p{Ll}/u.test(w)).map(norm));
  return [...terms].filter((w) => !lower.has(norm(w)) || looksForeign(w)).slice(0, 40).join(", ");
};
