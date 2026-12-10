/**
 * Manual caption correction (REFACTOR_NOTES W8):
 *
 *   npm run captions:fix -- <id> "<from>" "<to>" [--nth N]
 *
 * Replaces the spoken phrase `from` with `to` in captions.json (timing carried over: merges take
 * the first onset and last end, splits share the span) and logs it in captions.log.json, which
 * `npm run convert` lists in convert-report.md. Captions show what was spoken: use this for
 * spelling and ASR errors, not to make the captions say something the voice did not.
 */
import fs from "node:fs";
import path from "node:path";
import { fixPhrase, type CaptionToken } from "./lib/caption-align.ts";
// @ts-expect-error plain ESM helper without types
import { appendCaptionLog } from "./lib/caption-log.mjs";

const argv = process.argv.slice(2);
const nthIdx = argv.indexOf("--nth");
const nth = nthIdx >= 0 ? Number(argv[nthIdx + 1]) : 1;
const [id, from, to] = nthIdx >= 0 ? argv.filter((_, i) => i !== nthIdx && i !== nthIdx + 1) : argv;
if (!id || !from || to === undefined) {
  console.error('Usage: npm run captions:fix -- <id> "<from>" "<to>" [--nth N]');
  process.exit(1);
}
const dir = path.join(import.meta.dirname, "..", "public", "videos", id);
const file = path.join(dir, "captions.json");
if (!fs.existsSync(file)) {
  console.error(`No captions.json in ${path.relative(process.cwd(), dir)}`);
  process.exit(1);
}
const raw = JSON.parse(fs.readFileSync(file, "utf8"));
const tokens: CaptionToken[] = Array.isArray(raw) ? raw : raw.tokens;
try {
  const { tokens: fixed, atMs } = fixPhrase(tokens, from, to, nth);
  fs.writeFileSync(file, JSON.stringify(Array.isArray(raw) ? fixed : { ...raw, tokens: fixed }, null, 2) + "\n");
  appendCaptionLog(dir, [{ kind: "fixed", reason: "manual", spoken: from, script: to, atMs, source: "manual" }]);
  console.log(`✓ ${id} @${(atMs / 1000).toFixed(2)}s: "${from}" → "${to}" (logged in captions.log.json; run npm run convert -- ${id})`);
} catch (err) {
  console.error(`✗ ${(err as Error).message}`);
  process.exit(1);
}
