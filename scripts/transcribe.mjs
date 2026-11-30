#!/usr/bin/env node
/**
 * Whisper transcription CLI for Discovering Inventions.
 *
 * Defaults to Indonesian (`id`) and `large-v3-turbo` with DTW token timestamps
 * (`timestampMs`), then compares the resulting captions.json against the script
 * narration and flags any mismatches without silently editing either file.
 *
 * Usage:
 *   node scripts/transcribe.mjs <video-id-or-dir> [--lang id|en] [--model large-v3-turbo] [--out <path>]
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import {
  compareCaptionsToScript,
  formatMismatchLines,
  reconcileCloseTypos,
} from "./caption-diff.mjs";
import { ensureVoiceWav, hasAnyAudioFile } from "./audio-utils.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(REPO_ROOT, "public");
const WHISPER_DIR = path.join(REPO_ROOT, ".whisper-cpp");
const WHISPER_VERSION = "1.7.4";
const DEFAULT_MODEL = process.env.WHISPER_MODEL || "large-v3-turbo";
const DEFAULT_LANG = "id";

const require = createRequire(path.join(REPO_ROOT, "package.json"));

function parseArgs(argv) {
  const args = {
    target: null,
    lang: null,
    model: DEFAULT_MODEL,
    out: null,
    setupOnly: false,
    alignScript: false,
    threads: Math.max(1, Math.min(4, os.cpus().length)),
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--lang" && argv[i + 1]) args.lang = argv[++i];
    else if (a === "--model" && argv[i + 1]) args.model = argv[++i];
    else if (a === "--out" && argv[i + 1]) args.out = argv[++i];
    else if (a === "--setup-only") args.setupOnly = true;
    else if (a === "--align-script") args.alignScript = true;
    else if (a === "--threads" && argv[i + 1]) args.threads = parseInt(argv[++i], 10);
    else if (a === "--help" || a === "-h") {
      console.log(
        "Usage: node scripts/transcribe.mjs <video-id-or-dir> [--lang id|en] [--model large-v3-turbo] [--out <captions.json>] [--threads <n>] [--align-script] [--setup-only]",
      );
      process.exit(0);
    } else if (!a.startsWith("-") && !args.target) {
      args.target = a;
    }
  }
  return args;
}

function resolveVideoDir(target) {
  if (!target) {
    throw new Error("Missing <video-id-or-dir>. Example: npm run transcribe -- d01-v02-roda");
  }
  const candidates = [
    path.resolve(REPO_ROOT, target),
    path.join(PUBLIC_DIR, "videos", target),
    path.join(REPO_ROOT, "src", "videos", target),
  ];
  for (const dir of candidates) {
    if (hasAnyAudioFile(dir) || fs.existsSync(path.join(dir, "script.json"))) {
      return dir;
    }
  }
  throw new Error(`Could not locate video folder for "${target}". Checked:\n  - ${candidates.join("\n  - ")}`);
}

/**
 * Convert whisper.cpp token-level output into clean whole-word CaptionToken[].
 * Merges subword BPE pieces (items without a leading space) and punctuation
 * onto the preceding word while keeping DTW `timestampMs` accurate.
 */
function buildWordCaptions(whisperCppOutput) {
  const transcription = whisperCppOutput?.transcription ?? [];
  const words = [];

  for (const item of transcription) {
    const rawText = item.text ?? "";
    if (!rawText || rawText.trim() === "") continue;
    // Skip non-speech Whisper control/annotation markers like [_BEG_], [BLANK_AUDIO], [Musik]
    if (/^\s*\[.*\]\s*$/.test(rawText)) continue;

    const firstToken = item.tokens?.[0];
    const dtwMs =
      firstToken && typeof firstToken.t_dtw === "number" && firstToken.t_dtw >= 0
        ? firstToken.t_dtw * 10
        : null;
    const confidence = firstToken && typeof firstToken.p === "number" ? firstToken.p : null;
    const startMs = item.offsets?.from ?? 0;
    const endMs = item.offsets?.to ?? startMs;

    const startsNewWord = /^\s/.test(rawText) || words.length === 0;
    const piece = rawText.trim();
    if (!piece) continue;

    // Attach standalone trailing punctuation (e.g. ",", ".", "?", "!") to the previous word
    const isStandalonePunct = /^[,.;:?!]+$/.test(piece);

    if (startsNewWord && !isStandalonePunct) {
      words.push({
        text: piece,
        startMs,
        endMs,
        timestampMs: dtwMs,
        confidence,
        _dtwList: dtwMs !== null ? [dtwMs] : [],
        _confList: confidence !== null ? [confidence] : [],
      });
    } else if (words.length > 0) {
      const prev = words[words.length - 1];
      prev.text += piece;
      prev.endMs = Math.max(prev.endMs, endMs);
      if (dtwMs !== null && !isStandalonePunct) {
        prev._dtwList.push(dtwMs);
      }
      if (confidence !== null && !isStandalonePunct) {
        prev._confList.push(confidence);
      }
    }
  }

  return words.map((w) => {
    // Use median/mean DTW across subwords of the word so vowel center stays accurate
    let timestampMs = w.timestampMs;
    if (w._dtwList.length > 0) {
      const sum = w._dtwList.reduce((acc, v) => acc + v, 0);
      timestampMs = Math.round(sum / w._dtwList.length);
    }
    let confidence = w.confidence;
    if (w._confList.length > 0) {
      const sum = w._confList.reduce((acc, v) => acc + v, 0);
      confidence = Number((sum / w._confList.length).toFixed(6));
    }
    return {
      text: w.text,
      startMs: w.startMs,
      endMs: w.endMs,
      timestampMs,
      confidence,
    };
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  const {
    installWhisperCpp,
    downloadWhisperModel,
    transcribe,
  } = require("@remotion/install-whisper-cpp");

  if (args.setupOnly) {
    console.log(`\n=== WHISPER SETUP (v${WHISPER_VERSION}, model=${args.model}) ===`);
    await installWhisperCpp({
      to: WHISPER_DIR,
      version: WHISPER_VERSION,
      printOutput: true,
    });
    await downloadWhisperModel({
      model: args.model,
      folder: WHISPER_DIR,
      printOutput: true,
    });
    console.log("Whisper setup complete.\n");
    return;
  }

  const videoDir = resolveVideoDir(args.target);
  const scriptPath = path.join(videoDir, "script.json");

  let scriptData = null;
  if (fs.existsSync(scriptPath)) {
    scriptData = JSON.parse(fs.readFileSync(scriptPath, "utf8"));
  }

  const voiceFile =
    !Array.isArray(scriptData) && scriptData?.voiceFile ? scriptData.voiceFile : "voice.wav";
  const voiceResult = ensureVoiceWav(videoDir, voiceFile);
  if (voiceResult.convertedFrom) {
    console.log(
      `[AUDIO] Auto-converted "${voiceResult.convertedFrom}" -> voice.wav (48 kHz 16-bit PCM, original preserved)`,
    );
  }
  const voicePath = voiceResult.voicePath;
  if (voiceResult.missing || !fs.existsSync(voicePath)) {
    throw new Error(`Missing voice file: ${voicePath}`);
  }

  const lang =
    args.lang ||
    (!Array.isArray(scriptData) && scriptData?.lang ? scriptData.lang : DEFAULT_LANG);

  const captionsFile =
    args.out ||
    path.join(
      videoDir,
      !Array.isArray(scriptData) && scriptData?.captionsFile ? scriptData.captionsFile : "captions.json",
    );

  console.log(`\n=== TRANSCRIBE: ${path.relative(REPO_ROOT, videoDir)} ===`);
  console.log(`Language: ${lang} | Model: ${args.model} | Threads: ${args.threads} | DTW: enabled`);

  await installWhisperCpp({
    to: WHISPER_DIR,
    version: WHISPER_VERSION,
    printOutput: true,
  });

  await downloadWhisperModel({
    model: args.model,
    folder: WHISPER_DIR,
    printOutput: true,
  });

  // Convert voice.wav -> 16 kHz mono PCM WAV required by whisper.cpp
  const tmp16k = path.join(os.tmpdir(), `whisper-16k-${process.pid}-${Date.now()}.wav`);
  execFileSync(
    "ffmpeg",
    ["-y", "-i", voicePath, "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", tmp16k],
    { stdio: "pipe" },
  );

  const t0 = Date.now();
  let whisperOut;
  try {
    whisperOut = await transcribe({
      inputPath: tmp16k,
      whisperPath: WHISPER_DIR,
      whisperCppVersion: WHISPER_VERSION,
      model: args.model,
      language: lang,
      tokenLevelTimestamps: true,
      printOutput: true,
      additionalArgs: ["--split-on-word", "-t", String(args.threads)],
    });
  } finally {
    if (fs.existsSync(tmp16k)) {
      fs.unlinkSync(tmp16k);
    }
  }

  const elapsedSec = ((Date.now() - t0) / 1000).toFixed(1);
  let captions = buildWordCaptions(whisperOut);
  const dtwCount = captions.filter((c) => typeof c.timestampMs === "number").length;

  if (args.alignScript && scriptData) {
    const aligned = reconcileCloseTypos(captions, scriptData);
    captions = aligned.tokens;
    if (aligned.changes.length > 0) {
      console.log(`\nReconciled ${aligned.changes.length} close ASR typo(s) against script.json:`);
      for (const ch of aligned.changes) {
        console.log(
          `  [ALIGNED] [${ch.sceneId}] @ ${(ch.timeMs / 1000).toFixed(2)}s: "${ch.from}" -> "${ch.to}" (editDist=${ch.charDist})`,
        );
      }
    }
  }

  fs.mkdirSync(path.dirname(captionsFile), { recursive: true });
  fs.writeFileSync(captionsFile, JSON.stringify(captions, null, 2) + "\n", "utf8");

  console.log(
    `\nWrote ${path.relative(REPO_ROOT, captionsFile)} (${captions.length} words, DTW ${dtwCount}/${captions.length}) in ${elapsedSec}s.`,
  );

  if (scriptData) {
    const cmp = compareCaptionsToScript(captions, scriptData);
    const pct = (cmp.matchRatio * 100).toFixed(1);
    console.log(
      `Script comparison: ${cmp.matchedCount}/${cmp.expectedCount} narration words matched (${pct}%).`,
    );
    if (cmp.mismatches.length > 0) {
      console.log(`Flagged ${cmp.mismatches.length} mismatch(es) (NOT auto-fixed; review manually):`);
      for (const line of formatMismatchLines(cmp)) {
        console.log(`  [MISMATCH] ${line}`);
      }
    } else {
      console.log("Exact word-for-word match between captions.json and script narration!");
    }
  }
  console.log("");
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
