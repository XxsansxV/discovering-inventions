#!/usr/bin/env node
/**
 * Generate script.json from draft.json (+ overrides.json, captions.json, voice.wav duration).
 *
 * Usage:
 *   npm run convert -- <video-id> [...]     # write script.json + convert-report.md
 *   npm run convert -- --all                # every folder that has a draft.json
 *   npm run convert -- --all --check        # exit 1 if any script.json is stale (CI)
 *   npm run convert -- <id> --duration-ms 45330   # when voice.wav is not available
 *
 * Voice duration comes from voice.wav (ffprobe). Without it (e.g. in CI, voice.wav is gitignored)
 * the end of the existing script.json is reused. Music: overrides.json script.music.track, else the
 * track logged for this episode in EPISODES.md, else the next one in rotation.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { auditDraft, auditScript, DraftSchema, OverridesSchema, zodIssues, type Overrides } from "../src/schema.ts";
import { convertDraft, renderReport, type CaptionToken } from "./lib/convert.ts";
import { effectiveDraft } from "./lib/overrides.ts";
import { layoutIssues } from "../src/layout/lint.ts";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const VIDEOS_DIR = path.join(REPO_ROOT, "public", "videos");
const MUSIC_DIR = path.join(REPO_ROOT, "public", "music");

const readJson = (file: string): unknown => JSON.parse(fs.readFileSync(file, "utf8"));

/** Episode → track rows from the EPISODES.md ledger, in table order. */
export const readMusicLedger = (markdown: string): Array<{ id: string; track: string }> => {
  const rows: Array<{ id: string; track: string }> = [];
  for (const line of markdown.split("\n")) {
    const m = line.match(/^\|\s*`([^`]+)`\s*\|.*?`([a-z]+-\d{2})\.mp3`/);
    if (m) rows.push({ id: m[1], track: m[2] });
  }
  return rows;
};

/** Next track for a mood: cycles through that mood's tracks and never repeats the previous episode's. */
export const pickTrack = (
  mood: string,
  ledger: Array<{ id: string; track: string }>,
  available: string[],
): string => {
  const tracks = available.filter((t) => t.startsWith(`${mood}-`)).sort();
  if (tracks.length === 0) throw new Error(`no public/music/${mood}-NN.mp3 tracks`);
  const previous = ledger[ledger.length - 1]?.track;
  const lastOfMood = [...ledger].reverse().find((r) => r.track.startsWith(`${mood}-`))?.track;
  let i = lastOfMood ? (tracks.indexOf(lastOfMood) + 1) % tracks.length : 0;
  if (tracks[i] === previous && tracks.length > 1) i = (i + 1) % tracks.length;
  return tracks[i];
};

const voiceDurationMs = (dir: string): number | null => {
  const voice = path.join(dir, "voice.wav");
  if (!fs.existsSync(voice)) return null;
  const out = execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", voice]);
  return Math.round(parseFloat(out.toString().trim()) * 1000);
};

type Result = { ok: boolean; changed: boolean; lines: string[] };

export const convertFolder = (dir: string, opts: { check: boolean; durationMs?: number }): Result => {
  const folderId = path.basename(dir);
  const lines: string[] = [];
  const fail = (msg: string): Result => ({ ok: false, changed: false, lines: [...lines, `[ERROR] ${msg}`] });

  const draftPath = path.join(dir, "draft.json");
  if (!fs.existsSync(draftPath)) return fail("no draft.json (legacy episode: script.json is the source)");
  const captionsPath = path.join(dir, "captions.json");
  if (!fs.existsSync(captionsPath)) return fail(`no captions.json (run: npm run transcribe -- ${folderId})`);

  let overrides: Overrides | undefined;
  const overridesPath = path.join(dir, "overrides.json");
  if (fs.existsSync(overridesPath)) {
    const raw = readJson(overridesPath);
    const parsed = OverridesSchema.safeParse(raw);
    if (!parsed.success) {
      return fail(`overrides.json invalid:\n${zodIssues(parsed.error, raw).map((i) => `    ${i.path}: ${i.message}`).join("\n")}`);
    }
    overrides = parsed.data;
  }

  const { draft: effective, issues: overrideIssues } = effectiveDraft(readJson(draftPath), overrides);
  const narrationPath = path.join(dir, "narration.txt");
  const narrationText = fs.existsSync(narrationPath) ? fs.readFileSync(narrationPath, "utf8") : undefined;
  const draftIssues = [...overrideIssues, ...auditDraft(effective, { folderId, narrationText })];
  const draftErrors = draftIssues.filter((i) => i.level === "error");
  if (draftErrors.length > 0) {
    return fail(`draft.json (with overrides) has errors; run npm run validate -- ${folderId}\n` +
      draftErrors.map((i) => `    ${i.path}: ${i.message}`).join("\n"));
  }
  const draft = DraftSchema.parse(effective);

  const capRaw = readJson(captionsPath) as CaptionToken[] | { tokens: CaptionToken[] };
  const captions = Array.isArray(capRaw) ? capRaw : capRaw.tokens;

  const scriptPath = path.join(dir, "script.json");
  const existing = fs.existsSync(scriptPath) ? (readJson(scriptPath) as { scenes?: Array<{ endMs: number }> }) : null;
  let durationMs = opts.durationMs ?? voiceDurationMs(dir);
  let durationNote = "voice.wav";
  if (durationMs === null) {
    const last = existing?.scenes?.[existing.scenes.length - 1]?.endMs;
    if (last === undefined) return fail("no voice.wav and no existing script.json to take the duration from (pass --duration-ms)");
    durationMs = last;
    durationNote = "existing script.json (voice.wav missing)";
  }

  let track = overrides?.script?.music?.track;
  let musicNote = `${track} (overrides.json)`;
  if (!track) {
    const ledgerPath = path.join(REPO_ROOT, "EPISODES.md");
    const ledger = fs.existsSync(ledgerPath) ? readMusicLedger(fs.readFileSync(ledgerPath, "utf8")) : [];
    const row = ledger.find((r) => r.id === folderId);
    if (row) {
      track = row.track;
      musicNote = `${track} (logged in EPISODES.md)`;
    } else {
      const available = fs.readdirSync(MUSIC_DIR).filter((f) => /^[a-z]+-\d{2}\.mp3$/.test(f)).map((f) => f.slice(0, -4));
      track = pickTrack(draft.music?.mood ?? "curious", ledger, available);
      musicNote = `${track} (rotation; log it in EPISODES.md)`;
    }
  }

  const { script, report } = convertDraft({ folderId, draft, overrides, captions, durationMs, musicTrack: track });
  const audit = auditScript(script, { folderId });
  audit.issues.push(...layoutIssues(script, "error"));
  const auditLines = audit.issues.map((i) => `${i.level === "error" ? "ERROR" : "warning"}: ${i.path}: ${i.message}`);
  // The report stays environment-independent (no duration source) so --check works without voice.wav.
  const reportText = renderReport(folderId, musicNote, report, auditLines);
  const scriptText = `${JSON.stringify(script, null, 2)}\n`;
  const reportPath = path.join(dir, "convert-report.md");

  const before = [scriptPath, reportPath].map((p) => (fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null));
  const changed = before[0] !== scriptText || before[1] !== reportText;
  if (!opts.check) {
    fs.writeFileSync(scriptPath, scriptText);
    fs.writeFileSync(reportPath, reportText);
  }
  lines.push(
    `${report.scenes.length} scenes, ${(durationMs / 1000).toFixed(2)} s, music ${track}, ` +
      `${report.notes.length} decision(s), ${audit.issues.length} audit issue(s), duration from ${durationNote}` +
      (opts.check ? (changed ? " · STALE" : " · up to date") : changed ? " · written" : " · unchanged"),
  );
  for (const l of auditLines) lines.push(`  ${l}`);
  const ok = !audit.issues.some((i) => i.level === "error") && !(opts.check && changed);
  return { ok, changed, lines };
};

const main = () => {
  const argv = process.argv.slice(2);
  const check = argv.includes("--check");
  const all = argv.includes("--all");
  const di = argv.indexOf("--duration-ms");
  const durationMs = di >= 0 ? Number(argv[di + 1]) : undefined;
  const ids = argv.filter((a, i) => !a.startsWith("--") && argv[i - 1] !== "--duration-ms");
  if (!all && ids.length === 0) {
    console.error("Usage: npm run convert -- <video-id> [...] | --all [--check] [--duration-ms N]");
    process.exit(2);
  }
  const dirs = all
    ? fs
        .readdirSync(VIDEOS_DIR)
        .filter((d) => fs.existsSync(path.join(VIDEOS_DIR, d, "draft.json")))
        .sort()
        .map((d) => path.join(VIDEOS_DIR, d))
    : ids.map((id) => (fs.existsSync(id) ? path.resolve(id) : path.join(VIDEOS_DIR, id)));

  let failed = 0;
  for (const dir of dirs) {
    const r = convertFolder(dir, { check, durationMs });
    if (!r.ok) failed++;
    console.log(`${r.ok ? "✓" : "✗"} ${path.basename(dir)}: ${r.lines.join("\n    ")}`);
  }
  if (check && failed > 0) console.error("\nscript.json is stale or invalid. Run `npm run convert -- <id>` and commit the result.");
  if (failed > 0) process.exit(1);
};

if (import.meta.url === `file://${process.argv[1]}`) main();
