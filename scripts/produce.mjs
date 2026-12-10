#!/usr/bin/env node
/**
 * One-command production & QA CLI for Discovering Inventions.
 *
 * Usage: see HELP below (`npm run produce -- --help`).
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import {
  compareCaptionsToScript,
  formatMismatchLines,
} from "./caption-diff.mjs";
import { ensureVoiceWav } from "./audio-utils.mjs";
import { ensureVoiceMix, measureVoice, mixPublicPath } from "./lib/voice.mjs";
import { creditIssues, creditsText, markRendered } from "./lib/episodes.ts";
import { auditScript as schemaAuditScript } from "../src/schema.ts";
import { layoutIssues } from "../src/layout/lint.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(REPO_ROOT, "public");

const require = createRequire(path.join(REPO_ROOT, "package.json"));

const HELP = `Usage: npm run produce -- <id...> | --all | --all-pending [options]

  <id...>          One or more episode ids (folders under public/videos/)
  --all            Every episode with a script.json
  --all-pending    Episodes whose outputs are missing or older than script.json / voice.wav
  --validate-only  Audits only (script, layout lint, captions, credits, voice)
  --qa             QA storyboard PNG (default when nothing else is asked)
  --boxes          QA storyboard with the layout engine's bounding boxes drawn on
  --render         Final 1080x1920 30 fps H.264 MP4
  --preview        Fast 540x960 MP4 for motion review
  --concurrency N  Browser tabs per render (default: Remotion's choice)
  --no-safe-zones  Hide the dashed safe-zone overlay on the QA storyboard
  --out / --qa-out Custom output path (single id only)

Outputs go to out/<id>/<id>.mp4, <id>-preview.mp4 and <id>-qa.png. The voice is always mixed
through the loudness chain (80 Hz HPF, -14 LUFS, -1.5 dBTP; scripts/lib/voice.mjs) at render time.`;

function parseArgs(argv) {
  const args = {
    targets: [],
    all: false,
    allPending: false,
    validateOnly: false,
    qa: false,
    boxes: false,
    render: false,
    preview: false,
    concurrency: null,
    showSafeZones: true,
    out: null,
    qaOut: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--validate-only") args.validateOnly = true;
    else if (a === "--qa") args.qa = true;
    else if (a === "--boxes") args.qa = args.boxes = true;
    else if (a === "--render") args.render = true;
    else if (a === "--preview") args.preview = true;
    else if (a === "--all") args.all = true;
    else if (a === "--all-pending") args.allPending = true;
    else if (a === "--normalize") {
      console.log(
        "[NOTE] --normalize is no longer needed: every render applies the loudness chain (W17).",
      );
    } else if (a === "--no-safe-zones") args.showSafeZones = false;
    else if (a === "--concurrency" && argv[i + 1])
      args.concurrency = Number(argv[++i]);
    else if (a === "--out" && argv[i + 1]) args.out = argv[++i];
    else if (a === "--qa-out" && argv[i + 1]) args.qaOut = argv[++i];
    else if (a === "--help" || a === "-h") {
      console.log(HELP);
      process.exit(0);
    } else if (!a.startsWith("-")) args.targets.push(a);
    else throw new Error(`Unknown option ${a}\n\n${HELP}`);
  }
  if (!args.validateOnly && !args.qa && !args.render && !args.preview)
    args.qa = true;
  return args;
}

function resolveVideoDir(target) {
  const candidates = [
    path.resolve(REPO_ROOT, target),
    path.join(PUBLIC_DIR, "videos", target),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, "script.json"))) return dir;
  }
  throw new Error(
    `Could not find script.json for "${target}". Checked:\n  - ${candidates.join("\n  - ")}`,
  );
}

/** out/<id>/<id><suffix> — one folder per episode, named by the episode id (W11). */
export const outputPath = (id, suffix) =>
  path.join(REPO_ROOT, "out", id, `${id}${suffix}`);

const mtime = (p) => (fs.existsSync(p) ? fs.statSync(p).mtimeMs : 0);

/** Is any requested output missing or older than its inputs? */
function isPending(dir, args) {
  const id = path.basename(dir);
  const newest = Math.max(
    mtime(path.join(dir, "script.json")),
    mtime(path.join(dir, "voice.wav")),
    mtime(path.join(dir, "captions.json")),
  );
  const wanted = [];
  if (args.qa) wanted.push("-qa.png");
  if (args.render) wanted.push(".mp4");
  if (args.preview) wanted.push("-preview.mp4");
  if (wanted.length === 0) return true;
  return wanted.some((s) => mtime(outputPath(id, s)) < newest);
}

function listTargets(args) {
  const all = fs
    .readdirSync(path.join(PUBLIC_DIR, "videos"))
    .filter(
      (d) =>
        d !== "kit-demo" &&
        fs.existsSync(path.join(PUBLIC_DIR, "videos", d, "script.json")),
    )
    .sort();
  if (args.all) return all.map((d) => path.join(PUBLIC_DIR, "videos", d));
  if (args.allPending)
    return all
      .map((d) => path.join(PUBLIC_DIR, "videos", d))
      .filter((d) => isPending(d, args));
  if (args.targets.length === 0)
    throw new Error(`Missing episode id.\n\n${HELP}`);
  return args.targets.map(resolveVideoDir);
}

function resolveAssetPublicPath(scriptId, file) {
  if (!file) return null;
  if (/^(https?:|data:|blob:)/.test(file)) return null;
  if (file.startsWith("/")) return path.join(PUBLIC_DIR, file.slice(1));
  if (file.startsWith("assets/"))
    return path.join(PUBLIC_DIR, "videos", scriptId, file);
  if (file.includes("/")) return path.join(PUBLIC_DIR, file);
  return path.join(PUBLIC_DIR, "videos", scriptId, file);
}

function auditScript(script, { requireVoice = false, folderId } = {}) {
  const errors = [];
  const warnings = [];

  // Schema + rule audit lives in src/schema.ts (shared with `npm run validate`).
  const audit = schemaAuditScript(script, { folderId });
  for (const issue of audit.issues) {
    (issue.level === "error" ? errors : warnings).push(
      `${issue.path}: ${issue.message}`,
    );
  }
  const { totalMs, charPct } = audit;
  // Collision / safe-zone lint (src/layout/lint.ts): errors when script.json is generated from a draft.
  if (errors.length === 0 && folderId) {
    const generated = fs.existsSync(
      path.join(PUBLIC_DIR, "videos", folderId, "draft.json"),
    );
    for (const issue of layoutIssues(script, generated ? "error" : "warning")) {
      (issue.level === "error" ? errors : warnings).push(
        `${issue.path}: ${issue.message}`,
      );
    }
  }
  if (errors.length > 0 || !Array.isArray(script.scenes)) {
    return { errors, warnings, totalMs, charPct };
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
        const tokens = Array.isArray(capData)
          ? capData
          : (capData?.tokens ?? []);
        if (tokens.length > 0) {
          const withDtw = tokens.filter(
            (t) =>
              typeof t.timestampMs === "number" &&
              Number.isFinite(t.timestampMs),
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
        warnings.push(
          `Could not parse captions file: ${path.relative(REPO_ROOT, capPath)}`,
        );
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
        errors.push(
          `Scene ${scene.id}: missing image ${path.relative(REPO_ROOT, imgPath)}`,
        );
      }
    }
  }

  return { errors, warnings, totalMs, charPct };
}

/** Credits (shared with validate): images need credits.json entries, music comes from licenses.md. */
function auditCredits(script) {
  const errors = [];
  const warnings = [];
  for (const i of creditIssues(script.id)) (i.level === "error" ? errors : warnings).push(`credits: ${i.message}`);
  return { errors, warnings };
}

/** Raw voice report: duration, loudness before the render chain, long silences. */
function auditVoice(voicePath) {
  const result = { durationSec: null, raw: null, warnings: [] };
  if (!voicePath || !fs.existsSync(voicePath)) return result;
  try {
    result.durationSec = parseFloat(
      execFileSync(
        "ffprobe",
        [
          "-v",
          "error",
          "-show_entries",
          "format=duration",
          "-of",
          "default=noprint_wrappers=1:nokey=1",
          voicePath,
        ],
        {
          encoding: "utf8",
        },
      ).trim(),
    );
  } catch {
    result.warnings.push("ffprobe unavailable; skipped audio checks.");
    return result;
  }
  result.raw = measureVoice(voicePath);
  if (result.raw?.longSilences)
    result.warnings.push(
      `Detected ${result.raw.longSilences} silence gap(s) > 1.5 s in voice.wav.`,
    );
  return result;
}

const fmtLoud = (m) =>
  m && m.lufs !== null
    ? `${m.lufs.toFixed(1)} LUFS / ${m.truePeak?.toFixed(1)} dBTP`
    : "n/a";

/** Audit one episode; returns { script, ok } and prints the report. */
function auditEpisode(videoDir, args) {
  const script = JSON.parse(
    fs.readFileSync(path.join(videoDir, "script.json"), "utf8"),
  );
  const voiceEnsure = ensureVoiceWav(videoDir, script.voiceFile || "voice.wav");
  if (voiceEnsure.convertedFrom) {
    console.log(
      `[AUDIO] Auto-converted "${voiceEnsure.convertedFrom}" -> voice.wav (48 kHz 16-bit PCM, original preserved)`,
    );
  }
  const needVoice = args.render || args.preview;
  const scriptAudit = auditScript(script, {
    requireVoice: needVoice,
    folderId: path.basename(videoDir),
  });
  const creditsAudit = auditCredits(script);
  const voicePath =
    voiceEnsure.voicePath ??
    resolveAssetPublicPath(script.id, script.voiceFile);
  const voiceAudit = auditVoice(voicePath);
  const errors = [...scriptAudit.errors, ...creditsAudit.errors];
  const warnings = [
    ...scriptAudit.warnings,
    ...creditsAudit.warnings,
    ...voiceAudit.warnings,
  ];
  console.log(
    `\n=== PRODUCE: ${script.id} [lang=${script.lang ?? "id"}] ("${script.title}") ===`,
  );
  console.log(
    `Audit: ${script.scenes.length} scenes | ${(scriptAudit.totalMs / 1000).toFixed(2)}s | chars ${scriptAudit.charPct.toFixed(0)}% | raw voice ${fmtLoud(voiceAudit.raw)}`,
  );
  for (const w of warnings) console.log(`  [WARN]  ${w}`);
  for (const e of errors) console.error(`  [ERROR] ${e}`);
  return { script, voicePath, errors, warnings };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const dirs = listTargets(args);
  if (dirs.length === 0) {
    console.log("Nothing pending.");
    return;
  }
  if (dirs.length > 1 && (args.out || args.qaOut))
    throw new Error("--out / --qa-out work with a single episode only");

  const audited = dirs.map((d) => auditEpisode(d, args));
  const failed = audited.filter((a) => a.errors.length > 0);
  if (failed.length > 0) process.exitCode = 1;
  if (args.validateOnly) {
    console.log(
      `\n${audited.length - failed.length}/${audited.length} episode(s) pass validation.`,
    );
    return;
  }
  const todo = audited.filter((a) => a.errors.length === 0);
  for (const f of failed)
    console.error(
      `Skipping ${f.script.id}: ${f.errors.length} audit error(s).`,
    );
  if (todo.length === 0) throw new Error("Nothing to render.");

  // W17: build the voice mixes first; the bundle snapshots public/ when it is created.
  const mixes = new Map();
  if (args.render || args.preview) {
    for (const { script, voicePath } of todo) {
      if (!voicePath || !fs.existsSync(voicePath)) continue;
      mixes.set(script.id, ensureVoiceMix(voicePath));
    }
  }

  const { bundle } = require("@remotion/bundler");
  const {
    selectComposition,
    renderStill,
    renderMedia,
  } = require("@remotion/renderer");

  // One bundle per invocation, kept on disk under out/ (not the small /tmp tmpfs) and always removed.
  const bundleDir = path.join(REPO_ROOT, "out", `.bundle-${process.pid}`);
  const t0 = Date.now();
  let serveUrl;
  try {
    serveUrl = await bundle({
      entryPoint: path.join(REPO_ROOT, "src", "index.ts"),
      publicDir: PUBLIC_DIR,
      outDir: bundleDir,
    });
    console.log(`\nBundled once in ${((Date.now() - t0) / 1000).toFixed(1)}s.`);

    let broken = 0;
    for (const { script, warnings } of todo) {
      const t1 = Date.now();
      try {
        const done = [];
        fs.mkdirSync(path.join(REPO_ROOT, "out", script.id), {
          recursive: true,
        });

        if (args.qa) {
          const qaPath = args.qaOut
            ? path.resolve(REPO_ROOT, args.qaOut)
            : outputPath(script.id, "-qa.png");
          fs.mkdirSync(path.dirname(qaPath), { recursive: true });
          const inputProps = {
            script,
            showSafeZones: args.showSafeZones,
            showBoxes: args.boxes,
          };
          const comp = await selectComposition({
            serveUrl,
            id: "Video-QASheet",
            inputProps,
          });
          await renderStill({
            composition: comp,
            serveUrl,
            output: qaPath,
            frame: 0,
            inputProps,
          });
          done.push(
            `QA ${path.relative(REPO_ROOT, qaPath)} (${comp.width}x${comp.height})`,
          );
        }

        if (args.render || args.preview) {
          // W17: the voice always goes through the loudness chain; voice.wav itself is untouched.
          let mixed = script;
          const mix = mixes.get(script.id);
          if (mix) {
            mixed = { ...script, voiceFile: mixPublicPath(script.id) };
            done.push(
              `voice mix ${fmtLoud(mix.measured)}${mix.rebuilt ? " (rebuilt)" : " (cached)"}`,
            );
          }
          const comp = await selectComposition({
            serveUrl,
            id: "Video",
            inputProps: { script: mixed },
          });
          const jobs = [];
          if (args.render)
            jobs.push({ suffix: ".mp4", scale: 1, crf: null, out: args.out });
          if (args.preview)
            jobs.push({
              suffix: "-preview.mp4",
              scale: 0.5,
              crf: 28,
              out: null,
            });
          for (const job of jobs) {
            const file = job.out
              ? path.resolve(REPO_ROOT, job.out)
              : outputPath(script.id, job.suffix);
            fs.mkdirSync(path.dirname(file), { recursive: true });
            await renderMedia({
              composition: comp,
              serveUrl,
              codec: "h264",
              pixelFormat: "yuv420p",
              outputLocation: file,
              inputProps: { script: mixed },
              scale: job.scale,
              ...(job.crf ? { crf: job.crf } : {}),
              ...(args.concurrency ? { concurrency: args.concurrency } : {}),
            });
            if (job.suffix === ".mp4" && !job.out) {
            // W16: upload credits (images from credits.json, music from licenses.md) and the ledger.
            fs.writeFileSync(outputPath(script.id, "-credits.txt"), creditsText(script.id));
            markRendered(script.id, new Date().toISOString().slice(0, 10));
          }
          const mb = (fs.statSync(file).size / (1024 * 1024)).toFixed(2);
            done.push(
              `${path.relative(REPO_ROOT, file)} (${comp.durationInFrames}f, ${mb} MB)`,
            );
          }
        }
        console.log(
          `✓ ${script.id} in ${((Date.now() - t1) / 1000).toFixed(1)}s · ${warnings.length} warning(s) · ${done.join(" · ")}`,
        );
      } catch (err) {
        broken++;
        process.exitCode = 1;
        console.error(`✗ ${script.id}: ${err.message || err}`);
      }
    }
    if (broken) console.error(`${broken} episode(s) failed to render.`);
  } finally {
    fs.rmSync(bundleDir, { recursive: true, force: true });
  }
  console.log(
    `\nDone: ${todo.length} episode(s) in ${((Date.now() - t0) / 1000).toFixed(1)}s${failed.length ? `, ${failed.length} skipped` : ""}.`,
  );
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
