#!/usr/bin/env node
/**
 * Whisper transcription CLI (REFACTOR_NOTES W8, W9).
 *
 *   npm run transcribe -- <id...> | --all-pending [--jobs N] [--lang id] [--model large-v3-turbo]
 *                        [--no-prompt] [--no-align] [--setup-only]
 *
 * - Indonesian by default, `large-v3-turbo` with DTW token timestamps.
 * - Whisper gets an initial prompt of the episode's proper nouns and foreign terms (title, facts,
 *   narration), which prevents most proper-noun errors at the source.
 * - Captions are then sequence-aligned to the narration (scripts/lib/caption-align.ts): spelling of
 *   proper nouns / foreign terms / obvious ASR errors follows the script, genuine wording
 *   differences keep what was spoken. Every fixed or kept difference goes to captions.log.json and
 *   into convert-report.md.
 * - Each transcription runs in its own worker process and temp dir; --jobs runs several at once
 *   and splits the CPU threads between them.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { ensureVoiceWav, hasAnyAudioFile } from "./audio-utils.mjs";
import { alignCaptions, vocabularyPrompt } from "./lib/caption-align.ts";
import { appendCaptionLog } from "./lib/caption-log.mjs";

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
  const args = { targets: [], allPending: false, jobs: 1, lang: null, model: DEFAULT_MODEL, setupOnly: false, prompt: true, align: true };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--lang" && argv[i + 1]) args.lang = argv[++i];
    else if (a === "--model" && argv[i + 1]) args.model = argv[++i];
    else if (a === "--jobs" && argv[i + 1]) args.jobs = Math.max(1, parseInt(argv[++i], 10));
    else if (a === "--all-pending") args.allPending = true;
    else if (a === "--setup-only") args.setupOnly = true;
    else if (a === "--no-prompt") args.prompt = false;
    else if (a === "--no-align") args.align = false;
    else if (a === "--align-script") console.log("[NOTE] --align-script is the default now (disable with --no-align).");
    else if (a === "--help" || a === "-h") {
      console.log("Usage: npm run transcribe -- <id...> | --all-pending [--jobs N] [--lang id|en] [--model large-v3-turbo] [--no-prompt] [--no-align] [--setup-only]");
      process.exit(0);
    } else if (!a.startsWith("-")) args.targets.push(a);
    else throw new Error(`Unknown option ${a}`);
  }
  return args;
}

function resolveVideoDir(target) {
  const candidates = [path.resolve(REPO_ROOT, target), path.join(PUBLIC_DIR, "videos", target)];
  for (const dir of candidates) {
    if (hasAnyAudioFile(dir) || fs.existsSync(path.join(dir, "script.json"))) return dir;
  }
  throw new Error(`Could not locate video folder for "${target}". Checked:\n  - ${candidates.join("\n  - ")}`);
}

/** Episodes with a voice recording but no captions.json yet. */
function pendingDirs() {
  const root = path.join(PUBLIC_DIR, "videos");
  return fs
    .readdirSync(root)
    .map((d) => path.join(root, d))
    .filter((d) => fs.statSync(d).isDirectory() && hasAnyAudioFile(d) && !fs.existsSync(path.join(d, "captions.json")))
    .sort();
}

/** Narration, title and facts from script.json, or draft.json before the first convert. */
function episodeText(dir) {
  for (const name of ["script.json", "draft.json"]) {
    const p = path.join(dir, name);
    if (!fs.existsSync(p)) continue;
    const data = JSON.parse(fs.readFileSync(p, "utf8"));
    return {
      lang: data.lang,
      title: data.title ?? "",
      facts: data.facts ?? [],
      voiceFile: data.voiceFile,
      captionsFile: data.captionsFile,
      scenes: (data.scenes ?? []).map((s) => ({ id: s.id, narration: String(s.narration ?? "") })),
    };
  }
  return { title: "", facts: [], scenes: [] };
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

function runWorker(job, cwd) {
  const jobFile = path.join(cwd, "job.json");
  fs.writeFileSync(jobFile, JSON.stringify(job));
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(__dirname, "lib", "whisper-worker.mjs"), jobFile], { cwd, stdio: ["ignore", "ignore", "pipe"] });
    let err = "";
    child.stderr.on("data", (d) => (err += d));
    child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`whisper worker exited ${code}: ${err.slice(-800)}`))));
  });
}

async function transcribeOne(dir, args, threads) {
  const id = path.basename(dir);
  const text = episodeText(dir);
  const voice = ensureVoiceWav(dir, text.voiceFile || "voice.wav");
  if (voice.convertedFrom) console.log(`[AUDIO] ${id}: converted "${voice.convertedFrom}" -> voice.wav`);
  if (voice.missing || !fs.existsSync(voice.voicePath)) throw new Error(`${id}: missing voice file`);
  const lang = args.lang || text.lang || DEFAULT_LANG;
  const captionsFile = path.join(dir, text.captionsFile || "captions.json");
  const prompt = args.prompt ? vocabularyPrompt(text.title, text.facts, text.scenes.map((s) => s.narration)) : "";

  const work = fs.mkdtempSync(path.join(os.tmpdir(), `whisper-${id}-`));
  const t0 = Date.now();
  try {
    const input = path.join(work, "voice16k.wav");
    execFileSync("ffmpeg", ["-y", "-i", voice.voicePath, "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", input], { stdio: "pipe" });
    const out = path.join(work, "whisper.json");
    await runWorker({ input, whisperPath: WHISPER_DIR, version: WHISPER_VERSION, model: args.model, lang, threads, prompt, out }, work);
    let captions = buildWordCaptions(JSON.parse(fs.readFileSync(out, "utf8")));
    const lines = [];
    if (args.align && text.scenes.length > 0) {
      const narration = text.scenes.flatMap((s) => s.narration.split(/\s+/).filter(Boolean).map((raw) => ({ raw, sceneId: s.id })));
      const aligned = alignCaptions(captions, narration);
      captions = aligned.tokens;
      appendCaptionLog(dir, aligned.changes.map((c) => ({ ...c, source: "transcribe" })), { reset: true });
      for (const c of aligned.changes) {
        lines.push(`  [${c.kind.toUpperCase()}] [${c.sceneId ?? "?"}] @${(c.atMs / 1000).toFixed(2)}s "${c.spoken}" ⇄ "${c.script}" (${c.reason})`);
      }
    }
    fs.writeFileSync(captionsFile, JSON.stringify(captions, null, 2) + "\n", "utf8");
    const dtw = captions.filter((c) => typeof c.timestampMs === "number").length;
    console.log(
      `✓ ${id}: ${captions.length} words (DTW ${dtw}/${captions.length}) in ${((Date.now() - t0) / 1000).toFixed(1)}s` +
        `${prompt ? ` · prompt: ${prompt.slice(0, 80)}${prompt.length > 80 ? "…" : ""}` : ""}`,
    );
    for (const l of lines) console.log(l);
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const { installWhisperCpp, downloadWhisperModel } = require("@remotion/install-whisper-cpp");
  await installWhisperCpp({ to: WHISPER_DIR, version: WHISPER_VERSION, printOutput: false });
  await downloadWhisperModel({ model: args.model, folder: WHISPER_DIR, printOutput: false });
  if (args.setupOnly) {
    console.log(`Whisper ${WHISPER_VERSION} + ${args.model} ready in ${path.relative(REPO_ROOT, WHISPER_DIR)}.`);
    return;
  }
  const dirs = args.allPending ? pendingDirs() : args.targets.map(resolveVideoDir);
  if (dirs.length === 0) {
    console.log(args.allPending ? "Nothing pending: every episode with a voice file has captions.json." : "Missing episode id.");
    return;
  }
  const jobs = Math.min(args.jobs, dirs.length);
  const threads = Math.max(1, Math.floor(os.cpus().length / jobs));
  console.log(`Transcribing ${dirs.length} episode(s) · ${jobs} at a time · ${threads} thread(s) each · model ${args.model}`);
  const queue = [...dirs];
  let failed = 0;
  await Promise.all(
    Array.from({ length: jobs }, async () => {
      for (let dir = queue.shift(); dir; dir = queue.shift()) {
        try {
          await transcribeOne(dir, args, threads);
        } catch (err) {
          failed++;
          console.error(`✗ ${path.basename(dir)}: ${err.message || err}`);
        }
      }
    }),
  );
  if (failed) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
