#!/usr/bin/env node
/**
 * One whisper.cpp transcription in its own process (REFACTOR_NOTES W9). @remotion/install-whisper-cpp
 * writes `<cwd>/tmp.json`, so the parent starts each worker with a private temp cwd; parallel
 * transcriptions can no longer clobber each other or litter the repo root.
 *
 *   node whisper-worker.mjs <job.json>   job: { input, whisperPath, version, model, lang, threads, prompt?, out }
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const require = createRequire(path.join(repo, "package.json"));
const { transcribe } = require("@remotion/install-whisper-cpp");

const job = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const extra = ["--split-on-word", "-t", String(job.threads)];
if (job.prompt) extra.push("--prompt", job.prompt);
const out = await transcribe({
  inputPath: job.input,
  whisperPath: job.whisperPath,
  whisperCppVersion: job.version,
  model: job.model,
  language: job.lang,
  tokenLevelTimestamps: true,
  printOutput: false,
  additionalArgs: extra,
});
fs.writeFileSync(job.out, JSON.stringify(out));
