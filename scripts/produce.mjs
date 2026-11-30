#!/usr/bin/env node
/**
 * One-command production & QA CLI for Discovering Inventions.
 *
 * Usage:
 *   node scripts/produce.mjs <video-id-or-dir> [options]
 *
 * Options:
 *   --validate-only   Run script, credits, and voice audits without rendering
 *   --qa              Render single-image QA storyboard (default unless --validate-only)
 *   --render          Render final 1080x1920 30fps H.264 MP4 via generic `Video` composition
 *   --normalize       Apply 80Hz high-pass + -14 LUFS loudness normalization to voice.wav (backs up voice.raw.wav)
 *   --no-safe-zones   Hide dashed UI safe-zone overlay on QA storyboard
 *   --out <path>      Custom output path for MP4
 *   --qa-out <path>   Custom output path for QA storyboard PNG
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { compareCaptionsToScript, formatMismatchLines } from "./caption-diff.mjs";
import { ensureVoiceWav } from "./audio-utils.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(REPO_ROOT, "public");

const require = createRequire(path.join(REPO_ROOT, "package.json"));

function parseArgs(argv) {
  const args = {
    target: null,
    validateOnly: false,
    qa: false,
    render: false,
    normalize: false,
    showSafeZones: true,
    out: null,
    qaOut: null,
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--validate-only") args.validateOnly = true;
    else if (a === "--qa") args.qa = true;
    else if (a === "--render") args.render = true;
    else if (a === "--normalize") args.normalize = true;
    else if (a === "--no-safe-zones") args.showSafeZones = false;
    else if (a === "--out" && argv[i + 1]) args.out = argv[++i];
    else if (a === "--qa-out" && argv[i + 1]) args.qaOut = argv[++i];
    else if (a === "--help" || a === "-h") {
      console.log(
        "Usage: node scripts/produce.mjs <video-id-or-dir> [--validate-only] [--qa] [--render] [--normalize] [--no-safe-zones] [--out <mp4>] [--qa-out <png>]",
      );
      process.exit(0);
    } else if (!a.startsWith("-") && !args.target) {
      args.target = a;
    }
  }

  if (!args.validateOnly && !args.qa && !args.render) {
    args.qa = true;
  }
  return args;
}

function resolveVideoDir(target) {
  if (!target) {
    throw new Error("Missing <video-id-or-dir>. Example: node scripts/produce.mjs d01-v01-wheel --qa");
  }
  const candidates = [
    path.resolve(REPO_ROOT, target),
    path.join(PUBLIC_DIR, "videos", target),
    path.join(REPO_ROOT, "src", "videos", target),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, "script.json"))) {
      return dir;
    }
  }
  throw new Error(
    `Could not find script.json for "${target}". Checked:\n  - ${candidates.join("\n  - ")}`,
  );
}

function resolveAssetPublicPath(scriptId, file) {
  if (!file) return null;
  if (/^(https?:|data:|blob:)/.test(file)) return null;
  if (file.startsWith("/")) return path.join(PUBLIC_DIR, file.slice(1));
  if (file.startsWith("assets/")) return path.join(PUBLIC_DIR, "videos", scriptId, file);
  if (file.includes("/")) return path.join(PUBLIC_DIR, file);
  return path.join(PUBLIC_DIR, "videos", scriptId, file);
}

function deriveSlug(scriptId) {
  // e.g. d01-v01-wheel -> 01-wheel
  const m = scriptId.match(/^d\d+-v(\d+-.+)$/);
  return m ? m[1] : scriptId;
}

function todayStr() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function auditScript(script, { requireVoice = false } = {}) {
  const errors = [];
  const warnings = [];

  if (!script.id || !script.title) {
    errors.push("Missing required `id` or `title`.");
  }
  if (script.lang !== undefined && script.lang !== "id" && script.lang !== "en") {
    warnings.push(`Unsupported \`lang\` value "${script.lang}" (expected "id" or "en").`);
  }
  if (!Array.isArray(script.facts) || script.facts.length === 0) {
    warnings.push("`facts` array is empty.");
  }
  if (!Array.isArray(script.scenes) || script.scenes.length === 0) {
    errors.push("`scenes` array is empty.");
    return { errors, warnings, totalMs: 0, charPct: 0 };
  }

  let prevEnd = -1;
  let prevTransition = "cut";
  let gagCount = 0;
  let charMs = 0;
  let totalMs = 0;

  script.scenes.forEach((scene, idx) => {
    const dur = (scene.endMs ?? 0) - (scene.startMs ?? 0);
    totalMs += Math.max(0, dur);
    if (scene.startMs < 0 || dur <= 0) {
      errors.push(`Scene ${scene.id}: invalid startMs/endMs (${scene.startMs}..${scene.endMs}).`);
    }
    if (dur > 5000) {
      errors.push(`Scene ${scene.id}: exceeds 5000ms limit (${dur}ms).`);
    }
    if (idx === 0 && scene.startMs > 1) {
      warnings.push(`First scene ${scene.id} starts at ${scene.startMs}ms (expected 0ms).`);
    }
    if (prevEnd >= 0 && scene.startMs < prevEnd - 1) {
      errors.push(`Scene ${scene.id}: overlaps previous scene.`);
    }
    if (prevEnd >= 0 && scene.startMs > prevEnd + 1) {
      warnings.push(`Scene ${scene.id}: gap of ${scene.startMs - prevEnd}ms before it.`);
    }
    if (scene.text?.some((line) => line.trim().split(/\s+/).length > 7)) {
      errors.push(`Scene ${scene.id}: on-screen text exceeds 7 words.`);
    }
    if (scene.characters && scene.characters.length > 0) {
      charMs += Math.max(0, dur);
    }
    const tr = scene.transitionOut ?? "cut";
    if (idx > 0 && tr !== "cut" && tr === prevTransition) {
      warnings.push(`Scene ${scene.id}: repeats transition "${tr}" twice in a row.`);
    }
    if (scene.gag) gagCount++;

    prevEnd = scene.endMs;
    prevTransition = tr;
  });

  const charPct = totalMs > 0 ? (charMs / totalMs) * 100 : 0;
  if (charPct < 80) {
    errors.push(`Character screen time is ${charPct.toFixed(1)}% (minimum 80%).`);
  }
  if (gagCount > 1) {
    warnings.push(`Found ${gagCount} gags (AGENTS.md recommends at most 1 visual gag per video).`);
  }

  // Asset existence checks
  const voicePath = resolveAssetPublicPath(script.id, script.voiceFile);
  if (voicePath && !fs.existsSync(voicePath)) {
    const msg = `Missing voice file: ${path.relative(REPO_ROOT, voicePath)} (voice.wav is local-only / gitignored; required before --render)`;
    if (requireVoice) errors.push(msg);
    else warnings.push(msg);
  }
  if (script.captionsFile) {
    const capPath = resolveAssetPublicPath(script.id, script.captionsFile);
    if (capPath && !fs.existsSync(capPath)) {
      warnings.push(
        `Missing captions file: ${path.relative(REPO_ROOT, capPath)} (run: npm run transcribe -- ${script.id})`,
      );
    } else if (capPath) {
      try {
        const capData = JSON.parse(fs.readFileSync(capPath, "utf8"));
        const tokens = Array.isArray(capData) ? capData : capData?.tokens ?? [];
        if (tokens.length > 0) {
          const withDtw = tokens.filter(
            (t) => typeof t.timestampMs === "number" && Number.isFinite(t.timestampMs),
          ).length;
          if (withDtw < tokens.length * 0.5) {
            warnings.push(
              `captions.json lacks Whisper DTW timestampMs (${withDtw}/${tokens.length}); subtitle sync may lag at sentence ends.`,
            );
          }
          const cmp = compareCaptionsToScript(tokens, script);
          if (cmp.expectedCount > 0 && cmp.mismatches.length > 0) {
            const pct = (cmp.matchRatio * 100).toFixed(1);
            warnings.push(
              `captions.json vs script narration: ${cmp.matchedCount}/${cmp.expectedCount} words match (${pct}%) — ${cmp.mismatches.length} mismatch(es) flagged below (not auto-fixed):`,
            );
            for (const line of formatMismatchLines(cmp)) {
              warnings.push(`  caption-diff: ${line}`);
            }
          }
        }
      } catch {
        warnings.push(`Could not parse captions file: ${path.relative(REPO_ROOT, capPath)}`);
      }
    }
  }
  if (script.music?.file) {
    const musicPath = resolveAssetPublicPath(script.id, script.music.file);
    if (musicPath && !fs.existsSync(musicPath)) {
      errors.push(`Missing music file: ${path.relative(REPO_ROOT, musicPath)}`);
    }
  }
  for (const scene of script.scenes) {
    for (const img of scene.images ?? []) {
      const imgPath = resolveAssetPublicPath(script.id, img.file);
      if (imgPath && !fs.existsSync(imgPath)) {
        errors.push(`Scene ${scene.id}: missing image ${path.relative(REPO_ROOT, imgPath)}`);
      }
    }
  }

  return { errors, warnings, totalMs, charPct };
}

function auditCredits(script, videoDir) {
  const warnings = [];
  const errors = [];

  const requiredImages = new Set();
  for (const scene of script.scenes ?? []) {
    for (const img of scene.images ?? []) {
      requiredImages.add(img.file);
    }
  }

  if (requiredImages.size > 0) {
    const creditCandidates = [
      path.join(videoDir, "credits.json"),
      path.join(PUBLIC_DIR, "videos", script.id, "credits.json"),
      path.join(REPO_ROOT, "src", "videos", script.id, "credits.json"),
    ];
    const creditsPath = creditCandidates.find((p) => fs.existsSync(p));
    if (!creditsPath) {
      errors.push("Missing credits.json for scene images.");
    } else {
      const raw = JSON.parse(fs.readFileSync(creditsPath, "utf8"));
      const entries = Array.isArray(raw) ? raw : raw.images ?? raw.credits ?? [];
      const byFile = new Map(entries.map((e) => [e.file, e]));
      for (const file of requiredImages) {
        const entry = byFile.get(file);
        if (!entry) {
          errors.push(`Image "${file}" is not logged in credits.json.`);
        } else if (!entry.sourceUrl || !entry.author || !entry.license) {
          warnings.push(`Image "${file}" has incomplete fields in credits.json.`);
        }
      }
    }
  }

  if (script.music?.file) {
    const licensesPath = path.join(PUBLIC_DIR, "music", "licenses.md");
    const baseName = path.basename(script.music.file);
    if (!fs.existsSync(licensesPath)) {
      warnings.push("Missing public/music/licenses.md.");
    } else {
      const text = fs.readFileSync(licensesPath, "utf8");
      if (!text.includes(baseName)) {
        warnings.push(`Music track "${baseName}" not found in public/music/licenses.md.`);
      }
    }
  }

  return { errors, warnings };
}

function auditVoice(voicePath, normalize) {
  const result = {
    durationSec: null,
    lufs: null,
    truePeak: null,
    longSilences: 0,
    normalized: false,
    warnings: [],
  };
  if (!voicePath || !fs.existsSync(voicePath)) return result;

  try {
    const probe = execFileSync(
      "ffprobe",
      ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", voicePath],
      { encoding: "utf8" },
    ).trim();
    result.durationSec = parseFloat(probe);
  } catch {
    result.warnings.push("ffprobe unavailable; skipped audio duration check.");
    return result;
  }

  if (normalize) {
    const rawBackup = voicePath.replace(/\.wav$/i, ".raw.wav");
    if (!fs.existsSync(rawBackup)) {
      fs.copyFileSync(voicePath, rawBackup);
    }
    const tmpOut = `${voicePath}.norm.wav`;
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-i",
        rawBackup,
        "-af",
        "highpass=f=80,loudnorm=I=-14:TP=-1.5:LRA=9,alimiter=limit=0.84:attack=5:release=50:level=disabled",
        "-ar",
        "44100",
        tmpOut,
      ],
      { stdio: "pipe" },
    );
    fs.renameSync(tmpOut, voicePath);
    result.normalized = true;
  }

  try {
    const run = spawnSync(
      "ffmpeg",
      [
        "-i",
        voicePath,
        "-af",
        "ebur128=peak=true,silencedetect=noise=-40dB:d=1.5",
        "-f",
        "null",
        "-",
      ],
      { encoding: "utf8" },
    );
    parseAudioLog(run.stderr || "", result);
  } catch {
    result.warnings.push("ffmpeg unavailable; skipped loudness/silence audit.");
  }

  return result;
}

function parseAudioLog(log, result) {
  const iMatches = [...log.matchAll(/I:\s*(-?\d+(?:\.\d+)?)\s*LUFS/g)];
  if (iMatches.length > 0) {
    result.lufs = parseFloat(iMatches[iMatches.length - 1][1]);
  }
  const tpMatches = [...log.matchAll(/Peak:\s*(-?\d+(?:\.\d+)?)\s*dBFS/g)];
  if (tpMatches.length > 0) {
    result.truePeak = parseFloat(tpMatches[tpMatches.length - 1][1]);
  }
  const silences = [...log.matchAll(/silence_duration:\s*(\d+(?:\.\d+)?)/g)];
  result.longSilences = silences.length;

  if (result.truePeak !== null && result.truePeak > -0.3) {
    result.warnings.push(`Voice peaks near clipping (${result.truePeak.toFixed(1)} dBFS).`);
  }
  if (result.lufs !== null && (result.lufs < -22 || result.lufs > -10)) {
    result.warnings.push(
      `Voice loudness is ${result.lufs.toFixed(1)} LUFS (target ~-14 LUFS; run with --normalize to level).`,
    );
  }
  if (result.longSilences > 0) {
    result.warnings.push(`Detected ${result.longSilences} silence gap(s) > 1.5s in voice.wav.`);
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const videoDir = resolveVideoDir(args.target);
  const scriptPath = path.join(videoDir, "script.json");
  const script = JSON.parse(fs.readFileSync(scriptPath, "utf8"));

  // Auto-convert any dropped non-WAV voice file (e.g. .m4a, .opus, .ogg, .mp3) to voice.wav
  const voiceEnsure = ensureVoiceWav(videoDir, script.voiceFile || "voice.wav");
  if (voiceEnsure.convertedFrom) {
    console.log(
      `[AUDIO] Auto-converted "${voiceEnsure.convertedFrom}" -> voice.wav (48 kHz 16-bit PCM, original preserved)`,
    );
  }

  const scriptAudit = auditScript(script, { requireVoice: args.render || args.normalize });
  const creditsAudit = auditCredits(script, videoDir);
  const voicePath = voiceEnsure.voicePath ?? resolveAssetPublicPath(script.id, script.voiceFile);
  const voiceAudit = auditVoice(voicePath, args.normalize);

  const allErrors = [...scriptAudit.errors, ...creditsAudit.errors];
  const allWarnings = [...scriptAudit.warnings, ...creditsAudit.warnings, ...voiceAudit.warnings];

  console.log(`\n=== PRODUCE: ${script.id} [lang=${script.lang ?? "id"}] ("${script.title}") ===`);
  console.log(
    `Audit: ${script.scenes.length} scenes | ${(scriptAudit.totalMs / 1000).toFixed(2)}s | chars ${scriptAudit.charPct.toFixed(0)}% | ` +
      `voice ${voiceAudit.lufs !== null ? `${voiceAudit.lufs.toFixed(1)} LUFS` : "n/a"}${voiceAudit.normalized ? " (normalized)" : ""}`,
  );

  if (allWarnings.length > 0) {
    for (const w of allWarnings) console.log(`  [WARN]  ${w}`);
  }
  if (allErrors.length > 0) {
    for (const e of allErrors) console.error(`  [ERROR] ${e}`);
    process.exitCode = 1;
    if (args.validateOnly) return;
    throw new Error(`Aborting render due to ${allErrors.length} audit error(s).`);
  }

  if (args.validateOnly) {
    console.log("Validation passed with 0 errors.\n");
    return;
  }

  const { bundle } = require("@remotion/bundler");
  const { selectComposition, renderStill, renderMedia } = require("@remotion/renderer");

  const t0 = Date.now();
  const serveUrl = await bundle({
    entryPoint: path.join(REPO_ROOT, "src", "index.ts"),
    publicDir: PUBLIC_DIR,
  });

  const slug = deriveSlug(script.id);
  const outDir = path.join(REPO_ROOT, "out", todayStr());
  fs.mkdirSync(outDir, { recursive: true });

  let qaPath = null;
  let mp4Path = null;

  if (args.qa) {
    qaPath = args.qaOut ? path.resolve(REPO_ROOT, args.qaOut) : path.join(outDir, `${slug}-qa.png`);
    fs.mkdirSync(path.dirname(qaPath), { recursive: true });
    const qaComp = await selectComposition({
      serveUrl,
      id: "Video-QASheet",
      inputProps: { script, showSafeZones: args.showSafeZones },
    });
    await renderStill({
      composition: qaComp,
      serveUrl,
      output: qaPath,
      frame: 0,
      inputProps: { script, showSafeZones: args.showSafeZones },
    });
    console.log(`QA Sheet: ${path.relative(REPO_ROOT, qaPath)} (${qaComp.width}x${qaComp.height})`);
  }

  if (args.render) {
    mp4Path = args.out ? path.resolve(REPO_ROOT, args.out) : path.join(outDir, `${slug}.mp4`);
    fs.mkdirSync(path.dirname(mp4Path), { recursive: true });
    const videoComp = await selectComposition({
      serveUrl,
      id: "Video",
      inputProps: { script },
    });
    await renderMedia({
      composition: videoComp,
      serveUrl,
      codec: "h264",
      pixelFormat: "yuv420p",
      outputLocation: mp4Path,
      inputProps: { script },
    });
    const sizeMb = (fs.statSync(mp4Path).size / (1024 * 1024)).toFixed(2);
    console.log(
      `Rendered: ${path.relative(REPO_ROOT, mp4Path)} (${videoComp.durationInFrames}f @ ${videoComp.fps}fps, ${sizeMb} MB)`,
    );
  }

  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(
    `Done in ${elapsed}s · 0 errors · ${allWarnings.length} warning(s)${qaPath ? ` · QA ready` : ""}${mp4Path ? ` · MP4 ready` : ""}.\n`,
  );
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
