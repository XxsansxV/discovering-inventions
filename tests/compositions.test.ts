import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stageScene, type StageScene } from "../src/scene/staging.ts";
import { expandGag } from "../src/scene/gags.ts";
import { lintScene } from "../src/layout/lint.ts";
import { GAG_NAMES } from "../src/catalog.ts";
import { ScriptSchema, DraftSchema } from "../src/schema.ts";
import { pickCompositions } from "../scripts/lib/convert.ts";
import { layoutScene } from "../scripts/lib/layout.ts";
import { propCenter, W } from "../src/layout/stage.ts";

const scene = (extra: Record<string, unknown> = {}): StageScene & { id: string; gag?: unknown } => ({
  id: "s1",
  startMs: 0,
  endMs: 4000,
  characters: [{ id: "host", x: 0.3, pose: "idle" }],
  props: [{ name: "lightbulb", x: 0.6, y: 0.5 }],
  ...extra,
});

/* ---------------- gag catalog ---------------- */

test("every catalog gag expands into beats and at least one SFX, inside the scene", () => {
  for (const type of GAG_NAMES) {
    const sc = scene({
      gag: { type },
      characters: [{ id: "host", x: 0.3, pose: type === "bumpyRide" ? "ride" : "idle", rides: type === "bumpyRide" ? "bicycle" : undefined }],
      props: type === "bumpyRide" ? [{ name: "bicycle", x: 0.3, y: 0.6 }] : [{ name: "lightbulb", x: 0.6, y: 0.5 }],
    });
    const { actions, sfx } = expandGag(sc);
    assert.ok(actions.length > 0, `${type}: no beats`);
    assert.ok(sfx.length > 0, `${type}: no sfx`);
    for (const a of [...actions, ...sfx]) assert.ok(a.atMs >= 0 && a.atMs < 4000, `${type}: beat outside the scene`);
  }
  assert.deepEqual(expandGag(scene({ gag: "free-text note" })), { actions: [], sfx: [] });
});

test("doubleTake: looks at the prop, at the camera, then back, surprised", () => {
  const st = stageScene(scene({ gag: { type: "doubleTake", atMs: 1000 } }));
  assert.equal(st.characterAt(0, 900).lookAt, undefined);
  assert.equal(typeof st.characterAt(0, 1100).lookAt, "object");
  assert.equal(st.characterAt(0, 1500).lookAt, "camera");
  const late = st.characterAt(0, 2000);
  assert.equal(typeof late.lookAt, "object");
  assert.equal(late.pose, "surprised");
});

test("propMalfunction shakes the prop and flips its state; shakes settle to zero", () => {
  const st = stageScene(scene({ gag: { type: "propMalfunction", atMs: 1000 }, props: [{ name: "lightbulb", x: 0.6, y: 0.5, state: "on" }] }));
  assert.equal(st.propAt(0, 900).shake, undefined);
  assert.ok(st.propAt(0, 1300).shake, "shaking mid-gag");
  assert.equal(st.propAt(0, 1400).state, "off");
  assert.equal(st.propAt(0, 1800).shake, undefined);
});

test("gags validate in drafts (word anchor) and scripts (atMs); unknown types are rejected", () => {
  const sc = { id: "s1", narration: "a b", background: "lab", gag: { type: "doubleTake", at: "word:b" } };
  const draft = { id: "d01-v01-x", lang: "id", title: "t", mood: "curious", scenes: [sc] };
  assert.ok(!DraftSchema.safeParse({ ...draft, scenes: [{ ...sc, gag: { type: "explode" } }] }).success);
  const s = ScriptSchema.shape.scenes.element.shape.gag;
  assert.ok(s.safeParse({ type: "bumpyRide", atMs: 400 }).success);
  assert.ok(s.safeParse("legacy note").success);
  assert.ok(!s.safeParse({ type: "bumpyRide", at: "word:b" }).success);
});

/* ---------------- compositions ---------------- */

const sc = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  background: "lab",
  characters: [{ id: "host", x: 0.3, pose: "point", face: "neutral" }],
  props: [{ name: "gear", x: 0.6, y: 0.5 }],
  ...extra,
});

test("picker: hook first, loopEnd last with the hook's hero, never the same named composition twice in a row", () => {
  const scenes: Record<string, unknown>[] = [
    sc("s1", { props: [{ name: "umbrella", x: 0.6, y: 0.5, state: "open" }] }),
    sc("s2"),
    sc("s3"),
    sc("s4", { characters: [{ id: "host", x: 0.3 }, { id: "fleming", x: 0.7 }] }),
    sc("s5"),
    sc("s6", { props: [] }),
  ];
  const notes = pickCompositions(scenes);
  const comps = scenes.map((s) => s.composition);
  assert.equal(comps[0], "hook");
  assert.equal(comps[5], "loopEnd");
  const last = scenes[5].props as { name: string; state?: string }[];
  assert.equal(last[0].name, "umbrella");
  assert.equal(last[0].state, "open");
  assert.ok(notes.some((n) => n.includes("loopEnd brings back")));
  for (let i = 1; i < comps.length; i++) {
    if (comps[i] !== "presenter" && comps[i] !== "twoShot") assert.notEqual(comps[i], comps[i - 1]);
  }
});

test("picker: authored compositions win; split continuations keep the generic framing", () => {
  const scenes: Record<string, unknown>[] = [sc("s1"), sc("s2", { composition: "timelineStrip" }), sc("s2b")];
  pickCompositions(scenes);
  assert.equal(scenes[1].composition, "timelineStrip");
  assert.equal(scenes[2].composition, undefined);
});

test("heroObjectCloseup: hero prop fills at least 35 % of the frame width, no collisions", () => {
  const s: Record<string, unknown> = { ...sc("s1", { composition: "heroObjectCloseup" }), startMs: 0, endMs: 3000 };
  layoutScene(s);
  const hero = (s.props as { name: string; x: number; y: number; size: number; hero?: boolean }[])[0];
  assert.equal(hero.hero, true);
  assert.ok(propCenter(hero).displaySize >= 0.35 * W, `hero is ${propCenter(hero).displaySize}px`);
  assert.deepEqual(lintScene(s as never), []);
});

test("characterCloseup: the speaker is big and cropped by the frame, which the lint allows", () => {
  const s: Record<string, unknown> = { ...sc("s1", { composition: "characterCloseup", props: [] }), startMs: 0, endMs: 3000 };
  layoutScene(s);
  const c = (s.characters as { scale: number }[])[0];
  assert.ok(c.scale >= 1.5);
  assert.deepEqual(lintScene(s as never), []);
});

test("every committed batch script names a composition for its hook and its last scene", () => {
  for (const id of ["d05-v01-kancing", "d11-v01-payung", "d12-v03-rempengamanlift"]) {
    const s = JSON.parse(readFileSync(`public/videos/${id}/script.json`, "utf8"));
    assert.equal(s.scenes[0].composition, "hook", id);
    assert.equal(s.scenes[s.scenes.length - 1].composition, "loopEnd", id);
  }
});
