import { test } from "node:test";
import { propSizeForExtent, propTargetExtent } from "../src/props/sizing.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DraftSchema, OverridesSchema, ScriptSchema, type Draft, type Overrides } from "../src/schema.ts";
import { matchingBlocks } from "../scripts/lib/difflib.ts";
import { alignWords, applyColorRegistry, convertDraft, wordOnsets, type CaptionToken } from "../scripts/lib/convert.ts";
import { lintScene } from "../src/layout/lint.ts";
import { HUD } from "../src/layout/stage.ts";
import { effectiveDraft } from "../scripts/lib/overrides.ts";
import { pickTrack } from "../scripts/convert.ts";
import { musicLedger, renderEpisodesMd, creditsText, creditIssues, episodeIds } from "../scripts/lib/episodes.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));

/* ---------------- alignment ---------------- */

test("difflib port matches Python's get_matching_blocks on 40 random cases", () => {
  const cases: Array<{ a: string; b: string; blocks: number[][] }> = read("tests/fixtures/difflib-cases.json");
  for (const c of cases) {
    const got = matchingBlocks(c.a.split(""), c.b.split("")).map((m) => [m.a, m.b, m.size]);
    assert.deepEqual(got, c.blocks, `${c.a} / ${c.b}`);
  }
});

test("unmatched script words follow the previous match", () => {
  const { map, matched } = alignWords(["a", "x", "b", "c"], ["a", "b", "c"]);
  assert.equal(matched, 3);
  assert.deepEqual(map, [0, 1, 1, 2]);
});

test("word onsets lead the DTW timestamp and never run backwards past 35%", () => {
  const [w0, w1] = wordOnsets([
    { text: "satu", startMs: 0, endMs: 300, timestampMs: 400 },
    { text: "panjang", startMs: 300, endMs: 400, timestampMs: 500 }, // raw onset 321.8 < clamp
  ]);
  assert.equal(w0, 400 - 270 * 0.44); // baseDur("satu") = 90 + 4 * 45
  assert.equal(w1, 400 + 100 * 0.35); // clamped after the previous word
});

/* ---------------- synthetic conversion ---------------- */

const tokens = (words: string[], stepMs: number): CaptionToken[] =>
  words.map((text, i) => ({ text, startMs: i * stepMs, endMs: i * stepMs + stepMs, timestampMs: i * stepMs + stepMs / 2 }));

const draftFor = (scenes: Array<{ id: string; narration: string }>): Draft =>
  DraftSchema.parse({
    id: "d99-v01-test",
    title: "Uji",
    lang: "id",
    music: { mood: "curious" },
    facts: ["fakta"],
    scenes: scenes.map((s, i) => ({
      ...s,
      background: "workshop",
      characters: [{ type: "stickman", id: "host", pose: i === 0 ? "think" : "point", face: "happy" }],
      props: [{ name: "gear", enter: "popIn" }],
      callouts: i === 0 ? [{ text: "GIGI", color: "teal" }] : [],
      camera: "pushIn",
      shot: "closeup",
      transitionOut: "slide",
      gag: i === 0 ? "mesin macet" : null,
    })),
  });

const convert = (draft: Draft, captions: CaptionToken[], overrides?: Overrides, durationMs = 0) =>
  convertDraft({
    folderId: "d99-v01-test",
    draft,
    overrides,
    captions,
    durationMs: durationMs || captions[captions.length - 1].endMs,
    musicTrack: "curious-02",
  });

test("scene boundaries come from the first word's onset; long scenes split near the middle", () => {
  // 14 words at 500 ms each: scene s1 has 12 words (6 s) so it must split; s2 has 2 words.
  const words = "a b c d e f g h i j k l m n".split(" ");
  const draft = draftFor([
    { id: "s1", narration: words.slice(0, 12).join(" ") },
    { id: "s2", narration: words.slice(12).join(" ") },
  ]);
  const { script, report } = convert(draft, tokens(words, 500));
  assert.deepEqual(script.scenes.map((s) => s.id), ["s1", "s1b", "s2"]);
  const [a, b, c] = script.scenes;
  assert.equal(a.startMs, 0);
  assert.equal(a.endMs, b.startMs);
  assert.equal(b.endMs, c.startMs);
  assert.equal(c.endMs, 7000);
  assert.ok(b.endMs - a.startMs > 5000 && a.endMs - a.startMs <= 5000 && b.endMs - b.startMs <= 5000);
  assert.equal(`${a.narration} ${b.narration}`, words.slice(0, 12).join(" "));
  // Second half: new camera beat, no re-entry, no callouts, no gag, same text.
  assert.equal(a.transitionOut, "cut");
  assert.equal(b.camera, "pullOut");
  assert.equal(b.shot, "medium");
  assert.equal(b.props?.[0].enter, "none");
  assert.deepEqual(b.callouts, []);
  assert.equal(b.gag, null);
  assert.equal(c.transitionOut, "cut"); // last scene always cuts
  assert.ok(report.notes.some((n) => n.startsWith("s1: ran")));
  assert.ok(ScriptSchema.safeParse(script).success);
});

test("callouts: arrow targets the hero prop, label sits in the stage band, nothing collides", () => {
  const words = "a b c d".split(" ");
  const { script } = convert(draftFor([{ id: "s1", narration: words.join(" ") }]), tokens(words, 500));
  const s = script.scenes[0];
  const c = s.callouts![0];
  assert.ok(Math.abs(c.targetX - s.props![0].x) < 0.01);
  assert.ok(c.labelY! >= HUD.stageTop);
  assert.deepEqual(lintScene(s as never), []);
});

test("overrides: keyed patches change content before layout, coordinates win after it", () => {
  const words = "a b c d".split(" ");
  const draft = draftFor([{ id: "s1", narration: words.join(" ") }]);
  draft.scenes[0].composition = "presenter"; // generic seed (a hook would size the gear as a hero)
  const overrides = OverridesSchema.parse({
    scenes: {
      s1: {
        characters: { host: { pose: "celebrate", x: 0.4 } },
        props: { gear: { placement: "grounded" } },
        fx: ["sparkle"],
      },
    },
  });
  const s = convert(draft, tokens(words, 500), overrides).script.scenes[0];
  assert.equal(s.characters?.[0].pose, "celebrate");
  assert.equal(s.characters?.[0].x, 0.4); // explicit coordinate beats the 0.30 default
  // Grounded layout applied because placement changed first: true-scale grounded seed (W18).
  assert.equal(s.props?.[0].size, propSizeForExtent("gear", propTargetExtent("gear", "grounded")));
  assert.deepEqual(s.fx, ["sparkle"]);
});

test("draft images need a file from overrides, otherwise they are dropped with a TODO", () => {
  const words = "a b c d".split(" ");
  const raw = draftFor([{ id: "s1", narration: words.join(" ") }]);
  raw.scenes[0].images = [{ search: "old photo", caption: "Foto lama" }];
  const dropped = convert(raw, tokens(words, 500));
  assert.equal(dropped.script.scenes[0].images, undefined);
  assert.ok(dropped.report.notes.some((n) => n.includes("TODO image not resolved")));
  const resolved = convert(raw, tokens(words, 500), OverridesSchema.parse({ scenes: { s1: { images: [{ file: "assets/a.jpg" }] } } }));
  const img = resolved.script.scenes[0].images![0];
  assert.equal(img.file, "assets/a.jpg");
  assert.equal(img.caption, "Foto lama");
  assert.equal(img.treatment, "duotone-torn");
  assert.ok(typeof img.x === "number" && typeof img.y === "number" && typeof img.width === "number");
  assert.deepEqual(lintScene(resolved.script.scenes[0] as never), []);
});

test("effectiveDraft lets overrides fix a draft (id, invalid pose) without editing draft.json", () => {
  const raw = read("tests/fixtures/drafts/d11-v01-payung.json");
  const { draft } = effectiveDraft(raw, OverridesSchema.parse({
    script: { id: "d11-v01-payung" },
    scenes: { s11: { characters: { host: { pose: "point" } } } },
  }));
  assert.ok(DraftSchema.safeParse(draft).success);
  assert.equal(raw.id, "dXX-vYY-payung"); // input untouched
  const bad = effectiveDraft(raw, OverridesSchema.parse({ scenes: { s99: { fx: [] } } }));
  assert.match(bad.issues[0].message, /not in draft.json/);
});

/* ---------------- music ---------------- */

test("music rotation cycles per mood and never repeats the previous episode", () => {
  const ledger = [
    { id: "d01", track: "curious-01" },
    { id: "d02", track: "curious-02" },
    { id: "d03", track: "tension-01" },
  ];
  const all = ["curious-01", "curious-02", "curious-03", "tension-01", "tension-02"];
  assert.equal(pickTrack("curious", ledger, all), "curious-03");
  assert.equal(pickTrack("tension", ledger, all), "tension-02");
  assert.equal(pickTrack("warm", [], ["warm-01"]), "warm-01");
});

test("bookkeeping is derived: ledger in id order, EPISODES.md current, credits complete", () => {
  const ledger = musicLedger("d12-v03-rempengamanlift");
  assert.ok(ledger.every((r, i) => i === 0 || ledger[i - 1].id < r.id), "id order");
  assert.equal(ledger[ledger.length - 1].id, "d12-v02-pesawatterbang");
  assert.equal(fs.readFileSync("EPISODES.md", "utf8"), renderEpisodesMd(), "run npm run episodes");
  for (const id of episodeIds()) {
    assert.deepEqual(creditIssues(id).filter((i) => i.level === "error"), [], id);
  }
  const text = creditsText("d12-v02-pesawatterbang");
  assert.match(text, /Gambar: .*Daniels/);
  assert.match(text, /Musik: "Sneaky Snitch.*Kevin MacLeod.*CC BY 3\.0/);
});

/* ---------------- golden: the 2026-12-10 batch ---------------- */

const BATCH = [
  "d05-v01-kancing",
  "d11-v01-payung",
  "d11-v02-garpu",
  "d12-v01-sepeda",
  "d12-v02-pesawatterbang",
  "d12-v03-rempengamanlift",
];

for (const id of BATCH) {
  test(`golden: ${id} draft + overrides + captions reproduce the committed script.json`, () => {
    const dir = `public/videos/${id}`;
    const committed = read(`${dir}/script.json`);
    const overrides = OverridesSchema.parse(read(`${dir}/overrides.json`));
    const { draft } = effectiveDraft(read(`${dir}/draft.json`), overrides);
    const input = {
      folderId: id,
      draft: DraftSchema.parse(draft),
      overrides,
      captions: read(`${dir}/captions.json`),
      durationMs: committed.scenes[committed.scenes.length - 1].endMs,
      musicTrack: committed.music.track,
    };
    const first = convertDraft(input).script;
    assert.deepEqual(first, committed);
    assert.deepEqual(convertDraft(structuredClone(input)).script, first); // deterministic
  });
}

test("object colour registry: one colour per prop per episode (W14)", () => {
  const src = {
    colors: { fork: "teal" },
    scenes: [
      { props: [{ name: "umbrella", color: "coral" }, { name: "fork", color: "amber" }] },
      { props: [{ name: "umbrella", color: "amber" }, { name: "gear" }] },
      { props: [{ name: "umbrella" }, { name: "fork" }] },
    ],
  };
  const notes = applyColorRegistry(src);
  const colors = src.scenes.flatMap((s) => s.props.map((p) => `${p.name}:${p.color}`));
  assert.deepEqual(colors, ["umbrella:coral", "fork:teal", "umbrella:coral", "gear:amber", "umbrella:coral", "fork:teal"]);
  assert.equal("colors" in src, false, "registry is not copied into script.json");
  assert.equal(notes.length, 2);
  for (const id of episodeIds().filter((i) => fs.existsSync(`public/videos/${i}/draft.json`))) {
    const script = JSON.parse(fs.readFileSync(`public/videos/${id}/script.json`, "utf8"));
    const seen = new Map<string, string>();
    for (const sc of script.scenes) for (const p of sc.props ?? []) {
      assert.equal(seen.get(p.name) ?? p.color, p.color, `${id} ${sc.id} ${p.name}`);
      seen.set(p.name, p.color);
    }
  }
});
