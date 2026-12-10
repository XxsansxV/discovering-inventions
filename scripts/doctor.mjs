#!/usr/bin/env node
/**
 * Environment preflight check for new teammates & AI agents.
 * Usage: npm run doctor
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..");

let failures = 0;
let warnings = 0;

function pass(label, detail) {
  console.log(`  [PASS] ${label}${detail ? ` — ${detail}` : ""}`);
}
function warn(label, detail) {
  warnings++;
  console.log(`  [WARN] ${label}${detail ? ` — ${detail}` : ""}`);
}
function fail(label, detail) {
  failures++;
  console.error(`  [FAIL] ${label}${detail ? ` — ${detail}` : ""}`);
}

console.log("\n=== Discovering Inventions — Environment Doctor ===\n");

// 1. Node version
const [major, minor] = process.versions.node.split(".").map(Number);
// >=22.18 runs .ts files natively (type stripping), used by validate.ts / schema.ts.
const nodeOk = (major === 22 && minor >= 18) || major >= 23;
if (nodeOk) pass("Node.js", `v${process.versions.node}`);
else fail("Node.js", `v${process.versions.node} (requires >=22.18 for native TypeScript)`);

// 2. Dependencies installed
if (fs.existsSync(path.join(REPO_ROOT, "node_modules", "remotion", "package.json"))) {
  pass("npm dependencies", "node_modules/remotion present");
} else {
  fail("npm dependencies", "run `npm install` first");
}

// 3. ffmpeg & ffprobe
for (const bin of ["ffmpeg", "ffprobe"]) {
  const res = spawnSync(bin, ["-version"], { encoding: "utf8" });
  if (res.status === 0) {
    const firstLine = (res.stdout || "").split("\n")[0].trim();
    pass(bin, firstLine);
  } else {
    fail(bin, `not found on PATH (required for audio audit, normalization & transcription)`);
  }
}

// 4. Self-hosted fonts
const expectedFonts = ["poppins-700.woff2", "poppins-800.woff2", "inter-latin.woff2"];
const missingFonts = expectedFonts.filter(
  (f) => !fs.existsSync(path.join(REPO_ROOT, "public", "fonts", f)),
);
if (missingFonts.length === 0) {
  pass("Self-hosted fonts", `${expectedFonts.length} .woff2 files ready (offline renders enabled)`);
} else {
  fail("Self-hosted fonts", `missing: ${missingFonts.join(", ")}`);
}

// 5. Shared music & SFX library
const musicDir = path.join(REPO_ROOT, "public", "music");
const musicFiles = fs.existsSync(musicDir) ? fs.readdirSync(musicDir) : [];
const mp3Count = musicFiles.filter((f) => f.endsWith(".mp3")).length;
const sfxCount = musicFiles.filter((f) => f.startsWith("sfx-") && f.endsWith(".wav")).length;
if (mp3Count >= 9 && sfxCount >= 8 && musicFiles.includes("licenses.md")) {
  pass("Shared audio library", `${mp3Count} music tracks + ${sfxCount} CC0 SFX + licenses.md`);
} else {
  fail("Shared audio library", `found ${mp3Count} MP3s and ${sfxCount} SFX in public/music/`);
}

// 6. Whisper.cpp local binary & model (optional until first transcription)
const whisperDir = path.join(REPO_ROOT, ".whisper-cpp");
const whisperModel = path.join(whisperDir, "ggml-large-v3-turbo.bin");
if (fs.existsSync(whisperDir) && fs.existsSync(whisperModel)) {
  pass("Whisper.cpp (Indonesian DTW)", "binary + large-v3-turbo model cached in .whisper-cpp/");
} else {
  warn(
    "Whisper.cpp (Indonesian DTW)",
    "not installed locally yet — run `npm run transcribe -- --setup-only` (~1.6 GB one-time download)",
  );
}

// 7. Canonical folders sanity check
if (fs.existsSync(path.join(REPO_ROOT, "src", "videos"))) {
  warn("No duplicate src/videos/", "found legacy src/videos/ — keep all episodes solely in public/videos/<id>/");
} else {
  pass("Canonical video folder", "public/videos/<id>/ (no src/videos/ duplication)");
}

console.log(
  `\nSummary: ${failures === 0 ? "READY" : "NEEDS ATTENTION"} (${failures} failure(s), ${warnings} warning(s))\n`,
);
if (failures > 0) process.exit(1);
