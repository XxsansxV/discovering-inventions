/**
 * captions.log.json: every caption difference the tools fixed or kept (REFACTOR_NOTES W8).
 * Written by `npm run transcribe` (alignment, replaced on each transcription) and
 * `npm run captions:fix` (manual, appended); listed in convert-report.md by `npm run convert`.
 */
import fs from "node:fs";
import path from "node:path";

export const LOG_FILE = "captions.log.json";

export function readCaptionLog(dir) {
  const p = path.join(dir, LOG_FILE);
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : [];
}

/** Append entries; `reset` drops earlier entries from the same source (a new transcription). */
export function appendCaptionLog(dir, entries, { reset = false } = {}) {
  const source = entries[0]?.source;
  const kept = reset && source ? readCaptionLog(dir).filter((e) => e.source !== source) : readCaptionLog(dir);
  const all = [...kept, ...entries].sort((a, b) => a.atMs - b.atMs);
  fs.writeFileSync(path.join(dir, LOG_FILE), JSON.stringify(all, null, 2) + "\n");
}
