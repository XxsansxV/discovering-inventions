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

/** Extract ordered word list from captions.json tokens (preserving timestamps). */
export function extractCaptionWords(captionTokens) {
  const words = [];
  for (const tok of captionTokens ?? []) {
    const pieces = tokenizeText(tok.text);
    for (const p of pieces) {
      words.push({
        raw: p.raw,
        norm: p.norm,
        startMs: tok.timestampMs ?? tok.startMs ?? 0,
      });
    }
  }
  return words;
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

  // DP edit distance table (m+1) x (n+1)
  const dp = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (expected[i - 1].norm === actual[j - 1].norm) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        const sub = dp[i - 1][j - 1] + 1;
        const del = dp[i - 1][j] + 1;
        const ins = dp[i][j - 1] + 1;
        dp[i][j] = Math.min(sub, del, ins);
      }
    }
  }

  // Backtrack alignment operations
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
