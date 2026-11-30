/**
 * Word-level alignment & mismatch reporter between Whisper captions.json
 * and the narration lines in script.json.
 *
 * Strictly read-only: flags mismatches for human review, never silently fixes text.
 */

const normalizeWord = (raw) =>
  raw
    .toLowerCase()
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")
    .replace(/[’‘`]/g, "'");

/** Split text into comparable word entries (keeping original display form). */
export function tokenizeText(text) {
  const result = [];
  for (const part of String(text || "").trim().split(/\s+/)) {
    if (!part) continue;
    const norm = normalizeWord(part);
    if (!norm) continue;
    result.push({ raw: part, norm });
  }
  return result;
}

/** Extract ordered narration word list from either full Script object or raw scene array. */
export function extractScriptWords(scriptOrScenes) {
  const scenes = Array.isArray(scriptOrScenes)
    ? scriptOrScenes
    : Array.isArray(scriptOrScenes?.scenes)
      ? scriptOrScenes.scenes
      : [];

  const words = [];
  for (const scene of scenes) {
    if (!scene?.narration) continue;
    for (const w of tokenizeText(scene.narration)) {
      words.push({
        raw: w.raw,
        norm: w.norm,
        sceneId: scene.id ?? "?",
      });
    }
  }
  return words;
}

/** Extract ordered word list from captions.json tokens (preserving timestamps & token indices). */
export function extractCaptionWords(captionTokens) {
  const words = [];
  (captionTokens ?? []).forEach((tok, tokenIndex) => {
    const pieces = tokenizeText(tok.text);
    for (const p of pieces) {
      words.push({
        raw: p.raw,
        norm: p.norm,
        startMs: tok.timestampMs ?? tok.startMs ?? 0,
        tokenIndex,
        singleWordToken: pieces.length === 1,
      });
    }
  });
  return words;
}

/** Character-level Levenshtein distance between two normalized words. */
function charEditDistance(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]);
    }
  }
  return dp[m][n];
}

/** Internal helper returning word-level DP ops between script and captions. */
function alignWords(expected, actual) {
  const m = expected.length;
  const n = actual.length;
  const dp = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (expected[i - 1].norm === actual[j - 1].norm) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  const ops = [];
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && expected[i - 1].norm === actual[j - 1].norm) {
      ops.push({ type: "eq", exp: expected[i - 1], act: actual[j - 1] });
      i--;
      j--;
    } else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + 1) {
      ops.push({ type: "sub", exp: expected[i - 1], act: actual[j - 1] });
      i--;
      j--;
    } else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
      ops.push({ type: "del", exp: expected[i - 1], act: null });
      i--;
    } else {
      ops.push({ type: "ins", exp: null, act: actual[j - 1] });
      j--;
    }
  }
  ops.reverse();
  return ops;
}

/**
 * Align script words vs caption words via Levenshtein DP (small N ~80-250 words)
 * and group adjacent edits into readable mismatch spans.
 */
export function compareCaptionsToScript(captionTokens, scriptOrScenes) {
  const expected = extractScriptWords(scriptOrScenes);
  const actual = extractCaptionWords(captionTokens);

  const m = expected.length;
  const n = actual.length;

  if (m === 0) {
    return {
      expectedCount: 0,
      actualCount: n,
      matchedCount: 0,
      matchRatio: 1,
      mismatches: [],
    };
  }

  const ops = alignWords(expected, actual);

  let matchedCount = 0;
  const mismatches = [];
  let span = null;

  const flushSpan = () => {
    if (!span) return;
    mismatches.push({
      sceneId: span.sceneId,
      timeMs: span.timeMs,
      scriptText: span.expWords.join(" "),
      captionText: span.actWords.join(" "),
    });
    span = null;
  };

  for (const op of ops) {
    if (op.type === "eq") {
      matchedCount++;
      flushSpan();
    } else {
      if (!span) {
        span = {
          sceneId: op.exp?.sceneId ?? "?",
          timeMs: op.act?.startMs ?? null,
          expWords: [],
          actWords: [],
        };
      }
      if (span.sceneId === "?" && op.exp?.sceneId) {
        span.sceneId = op.exp.sceneId;
      }
      if (span.timeMs === null && op.act?.startMs !== undefined) {
        span.timeMs = op.act.startMs;
      }
      if (op.exp) span.expWords.push(op.exp.raw);
      if (op.act) span.actWords.push(op.act.raw);
    }
  }
  flushSpan();

  return {
    expectedCount: m,
    actualCount: n,
    matchedCount,
    matchRatio: m > 0 ? matchedCount / m : 1,
    mismatches,
  };
}

export function formatMismatchLines(comparison) {
  return comparison.mismatches.map((mm) => {
    const at = mm.timeMs !== null ? ` @ ${(mm.timeMs / 1000).toFixed(2)}s` : "";
    const sc = mm.sceneId && mm.sceneId !== "?" ? `[${mm.sceneId}] ` : "";
    if (!mm.captionText) {
      return `${sc}Missing in captions${at}: script has "${mm.scriptText}"`;
    }
    if (!mm.scriptText) {
      return `${sc}Extra in captions${at}: captions has "${mm.captionText}"`;
    }
    return `${sc}Word mismatch${at}: captions "${mm.captionText}" vs script "${mm.scriptText}"`;
  });
}

/**
 * Opt-in ASR typo reconciliation: maps isolated 1-to-1 Whisper misspellings
 * (e.g. Indonesian "serdehana." -> "sederhana.") to the exact verified script
 * spelling while preserving DTW `timestampMs`, `startMs`, `endMs`, and punctuation.
 *
 * Strict safety bounds:
 *  - Only isolated 1-to-1 substitutions (surrounded by exact matches or boundaries)
 *  - Character Levenshtein distance <= maxEditDistance (default 2)
 *  - Distance <= floor(maxLen * 0.34) so short distinct words (e.g. "ini" vs "itu") are NEVER touched
 *  - Never edits script.json; logs every substitution for human review.
 */
export function reconcileCloseTypos(captionTokens, scriptOrScenes, { maxEditDistance = 2 } = {}) {
  const expected = extractScriptWords(scriptOrScenes);
  const actual = extractCaptionWords(captionTokens);
  if (expected.length === 0 || actual.length === 0) {
    return { tokens: captionTokens, changes: [] };
  }

  const ops = alignWords(expected, actual);
  const updated = captionTokens.map((t) => ({ ...t }));
  const changes = [];

  for (let idx = 0; idx < ops.length; idx++) {
    const op = ops[idx];
    if (op.type !== "sub" || !op.exp || !op.act || !op.act.singleWordToken) continue;

    // Require isolated 1-to-1 substitution (avoid mutating real multi-word divergences)
    const prevOk = idx === 0 || ops[idx - 1].type === "eq";
    const nextOk = idx === ops.length - 1 || ops[idx + 1].type === "eq";
    if (!prevOk || !nextOk) continue;

    const dist = charEditDistance(op.exp.norm, op.act.norm);
    const maxLen = Math.max(op.exp.norm.length, op.act.norm.length);
    const ratioBound = Math.max(1, Math.floor(maxLen * 0.34));
    if (dist === 0 || dist > maxEditDistance || dist > ratioBound) continue;

    const tok = updated[op.act.tokenIndex];
    const origText = String(tok.text ?? "");
    const leadWs = origText.match(/^\s*/)?.[0] ?? "";
    const trailWs = origText.match(/\s*$/)?.[0] ?? "";
    const trimmed = origText.trim();
    const leadPunct = trimmed.match(/^[^\p{L}\p{N}]+/u)?.[0] ?? "";
    const trailPunct = trimmed.match(/[^\p{L}\p{N}]+$/u)?.[0] ?? "";
    const scriptCore = op.exp.raw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
    const replacement = `${leadWs}${leadPunct}${scriptCore}${trailPunct}${trailWs}`;

    if (replacement !== origText) {
      tok.text = replacement;
      changes.push({
        tokenIndex: op.act.tokenIndex,
        sceneId: op.exp.sceneId,
        timeMs: op.act.startMs,
        from: trimmed,
        to: replacement.trim(),
        charDist: dist,
      });
    }
  }

  return { tokens: updated, changes };
}

// Standalone CLI: `node scripts/caption-diff.mjs <video-id> [--align-script]`
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const args = process.argv.slice(2);
  const alignScript = args.includes("--align-script");
  const target = args.find((a) => !a.startsWith("-"));
  if (!target) {
    console.log("Usage: node scripts/caption-diff.mjs <video-id-or-dir> [--align-script]");
    process.exit(0);
  }
  const repoRoot = path.resolve(path.dirname(__filename), "..");
  const candidates = [
    path.resolve(repoRoot, target),
    path.join(repoRoot, "public", "videos", target),
  ];
  const dir = candidates.find((d) => fs.existsSync(path.join(d, "script.json")));
  if (!dir) {
    console.error(`Could not find script.json for "${target}".`);
    process.exit(1);
  }
  const script = JSON.parse(fs.readFileSync(path.join(dir, "script.json"), "utf8"));
  const capPath = path.join(dir, script.captionsFile || "captions.json");
  if (!fs.existsSync(capPath)) {
    console.error(`Missing captions file: ${capPath}`);
    process.exit(1);
  }
  let tokens = JSON.parse(fs.readFileSync(capPath, "utf8"));

  if (alignScript) {
    const res = reconcileCloseTypos(tokens, script);
    tokens = res.tokens;
    if (res.changes.length > 0) {
      fs.writeFileSync(capPath, JSON.stringify(tokens, null, 2) + "\n", "utf8");
      console.log(`Reconciled ${res.changes.length} close ASR typo(s) in ${path.relative(repoRoot, capPath)}:`);
      for (const ch of res.changes) {
        console.log(
          `  [ALIGNED] [${ch.sceneId}] @ ${(ch.timeMs / 1000).toFixed(2)}s: "${ch.from}" -> "${ch.to}" (editDist=${ch.charDist})`,
        );
      }
    } else {
      console.log("No close ASR typos eligible for safe alignment.");
    }
  }

  const cmp = compareCaptionsToScript(tokens, script);
  console.log(
    `Match: ${cmp.matchedCount}/${cmp.expectedCount} words (${(cmp.matchRatio * 100).toFixed(1)}%) — ${cmp.mismatches.length} mismatch(es).`,
  );
  for (const line of formatMismatchLines(cmp)) {
    console.log(`  [MISMATCH] ${line}`);
  }
}
