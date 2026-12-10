import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { auditDraft, auditScript, resolveYearStamp, suggest, type Issue } from "../src/schema.ts";
import { POSE_NAMES } from "../src/catalog.ts";
import { validateFolder } from "../scripts/validate.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fixture = (name: string) =>
  JSON.parse(fs.readFileSync(path.join(ROOT, "tests", "fixtures", "drafts", `${name}.json`), "utf8"));
const errors = (issues: Issue[]) => issues.filter((i) => i.level === "error");
const has = (issues: Issue[], re: RegExp) => errors(issues).some((i) => re.test(`${i.path}: ${i.message}`));

/* Real ChatGPT drafts from the 2026-12-10 batch (unaltered). */

test("rejects a placeholder id in a real draft", () => {
  const issues = auditDraft(fixture("d11-v01-payung"));
  assert.ok(has(issues, /^id: "dXX-vYY-payung" is not a real episode id/));
});

test("rejects id that differs from the folder", () => {
  const draft = { ...fixture("d11-v01-payung"), id: "d11-v01-payung" };
  assert.ok(!has(auditDraft(draft, { folderId: "d11-v01-payung" }), /^id:/));
  assert.ok(has(auditDraft(draft, { folderId: "d11-v02-garpu" }), /must equal the folder name "d11-v02-garpu"/));
});

test('rejects invalid pose "open" naming scene and character', () => {
  const issues = auditDraft(fixture("d11-v01-payung"));
  assert.ok(has(issues, /scenes\[s11\]\.characters\[host\]\.pose: invalid value "open"/));
});

test('rejects invalid pose "determined" (a face name, not a pose)', () => {
  const issues = auditDraft(fixture("d12-v02-pesawatterbang"));
  assert.ok(has(issues, /scenes\[s7\]\.characters\[orville\]\.pose: invalid value "determined"/));
});

test("rejects exact year stamps when the facts only give a decade", () => {
  const issues = auditDraft(fixture("d12-v01-sepeda"));
  assert.ok(has(issues, /scenes\[s7\]\.yearStamp: exact year 1860 .*\{"decade": 1860\}/));
  assert.ok(has(issues, /scenes\[s11\]\.yearStamp: year 1885 does not appear/));
});

/* Synthetic cases */

const minimalDraft = () => ({
  id: "d99-v01-test",
  title: "Uji",
  lang: "id",
  facts: ["Alat ini dibuat tahun 1893.", "Model lain muncul pada 1850-an."],
  scenes: [
    {
      id: "s1",
      narration: "Tahun 1893 alat ini akhirnya dibuat orang.",
      background: "workshop",
      characters: [{ type: "stickman", id: "host", pose: "think", face: "thinking", accessories: ["glasses"] }],
      props: [{ name: "zipper", enter: "popIn" }],
      yearStamp: 1893,
    },
  ],
});

test("a minimal valid draft passes", () => {
  assert.deepEqual(errors(auditDraft(minimalDraft(), { folderId: "d99-v01-test" })), []);
});

test("rejects an unknown prop with a suggestion, accepts a declared newAsset", () => {
  const draft = minimalDraft();
  draft.scenes[0].props = [{ name: "zippr", enter: "popIn" }];
  assert.ok(has(auditDraft(draft), /unknown prop "zippr"; did you mean "zipper"\?/));
  const declared = { ...draft, newAssets: [{ name: "zippr", description: "a zipper" }] };
  assert.deepEqual(errors(auditDraft(declared)), []);
});

test("rejects unknown fields and suggests close enum values", () => {
  const draft = minimalDraft() as Record<string, unknown> & ReturnType<typeof minimalDraft>;
  (draft.scenes[0] as Record<string, unknown>).backgroud = "lab";
  draft.scenes[0].background = "workshp";
  const issues = auditDraft(draft);
  assert.ok(has(issues, /unknown field\(s\): backgroud/));
  assert.ok(has(issues, /background: invalid value "workshp"; did you mean "workshop"\?/));
});

test("year stamp forms: decade and circa", () => {
  const draft = minimalDraft();
  (draft.scenes[0] as Record<string, unknown>).yearStamp = { decade: 1850 };
  assert.deepEqual(errors(auditDraft(draft)), []);
  (draft.scenes[0] as Record<string, unknown>).yearStamp = { circa: 1700 };
  assert.ok(has(auditDraft(draft), /year 1700 does not appear/));
  assert.deepEqual(resolveYearStamp({ circa: -2000 }), { year: -2000, kind: "circa" });
  assert.equal(resolveYearStamp(null), null);
});

test("narration must match narration.txt (title line allowed)", () => {
  const draft = minimalDraft();
  const ok = auditDraft(draft, { narrationText: "Uji\nTahun 1893 alat ini akhirnya dibuat orang." });
  assert.deepEqual(errors(ok), []);
  assert.ok(has(auditDraft(draft, { narrationText: "Sesuatu yang lain." }), /differs from narration.txt/));
});

test("script.json: unknown prop, bad pose and mismatched id are errors", () => {
  const script = JSON.parse(fs.readFileSync(path.join(ROOT, "public/videos/d12-v01-sepeda/script.json"), "utf8"));
  script.scenes[0].props[0].name = "bicylce";
  script.scenes[0].characters[0].pose = "open";
  const issues = auditScript(script, { folderId: "d12-v02-pesawatterbang" }).issues;
  assert.ok(has(issues, /props\[bicylce\]\.name: invalid value "bicylce"; did you mean "bicycle"\?/));
  assert.ok(has(issues, /characters\[host\]\.pose: invalid value "open"/));
  const idOnly = JSON.parse(fs.readFileSync(path.join(ROOT, "public/videos/d12-v01-sepeda/script.json"), "utf8"));
  assert.ok(has(auditScript(idOnly, { folderId: "d12-v02-pesawatterbang" }).issues, /^id: .*must equal the folder/));
});

test("every committed episode folder validates with 0 errors", () => {
  const dir = path.join(ROOT, "public", "videos");
  for (const id of fs.readdirSync(dir)) {
    if (!fs.statSync(path.join(dir, id)).isDirectory()) continue;
    const issues = Object.values(validateFolder(path.join(dir, id))).flat();
    assert.deepEqual(errors(issues), [], id);
  }
});

test("suggest() only offers plausible matches", () => {
  assert.equal(suggest("celebrat", POSE_NAMES), "celebrate");
  assert.equal(suggest("xyzzyqwerty", POSE_NAMES), null);
});

test("npm run validate exits 1 on a bad draft folder", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "validate-"));
  const folder = path.join(tmp, "d11-v01-payung");
  fs.mkdirSync(folder);
  fs.copyFileSync(path.join(ROOT, "tests/fixtures/drafts/d11-v01-payung.json"), path.join(folder, "draft.json"));
  const r = spawnSync(process.execPath, [path.join(ROOT, "scripts/validate.ts"), folder], { encoding: "utf8" });
  fs.rmSync(tmp, { recursive: true, force: true });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /invalid value "open"/);
});
