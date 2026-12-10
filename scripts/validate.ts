#!/usr/bin/env node
/**
 * Validate episode files against the runtime schemas in src/schema.ts.
 *
 * Usage:
 *   npm run validate -- <video-id> [<video-id> ...]
 *   npm run validate -- --all          # every folder in public/videos/ (kit-demo included)
 *   npm run validate -- --strict ...   # treat warnings as errors
 *
 * Per folder it checks whichever of these exist:
 *   overrides.json -> OverridesSchema
 *   draft.json     -> DraftSchema + draft rules (enums, real id = folder, newAssets, year evidence,
 *                     narration.txt match), checked with the content patches of overrides.json applied
 *   script.json    -> ScriptSchema + script rules (timings, word limits, id = folder, year evidence)
 * Exit code 1 on any error.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { auditDraft, auditScript, OverridesSchema, zodIssues, type Issue, type Overrides } from "../src/schema.ts";
import { effectiveDraft } from "./lib/overrides.ts";
import { layoutIssues } from "../src/layout/lint.ts";
import { creditIssues } from "./lib/episodes.ts";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const VIDEOS_DIR = path.join(REPO_ROOT, "public", "videos");

const readJson = (file: string): { data?: unknown; error?: string } => {
  try {
    return { data: JSON.parse(fs.readFileSync(file, "utf8")) };
  } catch (err) {
    return { error: `could not parse JSON: ${(err as Error).message}` };
  }
};

export const validateFolder = (dir: string): Record<string, Issue[]> => {
  const folderId = path.basename(dir);
  const results: Record<string, Issue[]> = {};

  let overrides: Overrides | undefined;
  const overridesPath = path.join(dir, "overrides.json");
  if (fs.existsSync(overridesPath)) {
    const { data, error } = readJson(overridesPath);
    if (error) results["overrides.json"] = [{ level: "error", path: "(file)", message: error }];
    else {
      const parsed = OverridesSchema.safeParse(data);
      results["overrides.json"] = parsed.success ? [] : zodIssues(parsed.error, data);
      if (parsed.success) overrides = parsed.data;
    }
  }

  // The draft is checked together with the content fixes in overrides.json.
  const draftPath = path.join(dir, "draft.json");
  if (fs.existsSync(draftPath)) {
    const { data, error } = readJson(draftPath);
    const narrationPath = path.join(dir, "narration.txt");
    const narrationText = fs.existsSync(narrationPath) ? fs.readFileSync(narrationPath, "utf8") : undefined;
    if (error) results["draft.json"] = [{ level: "error", path: "(file)", message: error }];
    else {
      const { draft, issues } = effectiveDraft(data, overrides);
      results["draft.json"] = [...issues, ...auditDraft(draft, { folderId, narrationText })];
    }
  }

  const scriptPath = path.join(dir, "script.json");
  if (fs.existsSync(scriptPath)) {
    const { data, error } = readJson(scriptPath);
    if (error) results["script.json"] = [{ level: "error", path: "(file)", message: error }];
    else {
      const audit = auditScript(data, { folderId }).issues;
      // Layout collisions: errors for generated scripts (the engine guarantees none), warnings for legacy ones.
      const generated = fs.existsSync(path.join(dir, "draft.json"));
      const layout = audit.some((i) => i.level === "error") ? [] : layoutIssues(data, generated ? "error" : "warning");
      results["script.json"] = [...audit, ...layout];
    }
    const credits = creditIssues(folderId).map((c) => ({ ...c, path: "credits" }));
    if (credits.length) results["credits.json"] = credits;
  }

  if (Object.keys(results).length === 0) {
    results["(folder)"] = [{ level: "warning", path: "(folder)", message: "no draft.json or script.json" }];
  }
  return results;
};

/**
 * Paste-ready reply for ChatGPT when its draft fails (W14). Built from the raw draft (overrides
 * are our own fixes, not ChatGPT's) and written in the prompt's language.
 */
export const draftFixMessage = (id: string, issues: Issue[]): string | undefined => {
  const errors = issues.filter((i) => i.level === "error");
  if (errors.length === 0) return undefined;
  const warnings = issues.filter((i) => i.level === "warning");
  const line = (i: Issue) => `- ${i.path === "(root)" ? "" : `${i.path}: `}${i.message}`;
  return [
    `Draft "${id}" ditolak validator. Perbaiki hanya bagian ini, jangan ubah narasi yang sudah`,
    `benar, lalu kirim ulang DRAFT SCRIPT lengkap (satu blok JSON). Pakai hanya nilai dari KATALOG;`,
    `prop di luar katalog wajib didaftarkan di "newAssets".`,
    "",
    "WAJIB DIPERBAIKI:",
    ...errors.map(line),
    ...(warnings.length ? ["", "SEBAIKNYA DIPERBAIKI:", ...warnings.map(line)] : []),
  ].join("\n");
};

const main = () => {
  const argv = process.argv.slice(2);
  const strict = argv.includes("--strict");
  const wantMessage = argv.includes("--message");
  const ids = argv.filter((a) => !a.startsWith("--"));
  const all = argv.includes("--all");
  if (!all && ids.length === 0) {
    console.error("Usage: npm run validate -- <video-id> [...] | --all [--strict] [--message]");
    process.exit(2);
  }
  const dirs = all
    ? fs
        .readdirSync(VIDEOS_DIR, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => path.join(VIDEOS_DIR, d.name))
        .sort()
    : ids.map((id) => (fs.existsSync(id) ? path.resolve(id) : path.join(VIDEOS_DIR, id)));

  let errorCount = 0;
  let warningCount = 0;
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) {
      console.error(`✗ ${path.basename(dir)}: folder not found (${path.relative(REPO_ROOT, dir)})`);
      errorCount++;
      continue;
    }
    const results = validateFolder(dir);
    const issues = Object.values(results).flat();
    const errs = issues.filter((i) => i.level === "error" || (strict && i.level === "warning")).length;
    const warns = issues.length - errs;
    errorCount += errs;
    warningCount += warns;
    console.log(`${errs > 0 ? "✗" : "✓"} ${path.basename(dir)}  (${Object.keys(results).join(", ")})`);
    for (const [file, list] of Object.entries(results)) {
      for (const i of list) {
        const level = i.level === "error" || strict ? "ERROR" : "WARN ";
        console.log(`    [${level}] ${file} ${i.path}: ${i.message}`);
      }
    }
    const draftPath = path.join(dir, "draft.json");
    if (wantMessage && fs.existsSync(draftPath)) {
      const { data, error } = readJson(draftPath);
      const raw: Issue[] = error ? [{ level: "error", path: "(file)", message: error }] : auditDraft(data, { folderId: path.basename(dir) });
      const msg = draftFixMessage(path.basename(dir), raw);
      if (msg) console.log(`\n----- message for ChatGPT (paste as-is) -----\n${msg}\n---------------------------------------------\n`);
    }
  }
  console.log(`\n${dirs.length} folder(s) · ${errorCount} error(s) · ${warningCount} warning(s)`);
  if (errorCount > 0) process.exit(1);
};

if (import.meta.url === `file://${process.argv[1]}`) main();
