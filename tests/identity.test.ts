import { test } from "node:test";
import assert from "node:assert/strict";
import { applyIdentity, BEAT_STYLE, inferBeats } from "../scripts/lib/identity.ts";
import { sceneCamera, type CameraScene } from "../src/layout/camera.ts";
import { stageScene } from "../src/scene/staging.ts";
import { lintScene } from "../src/layout/lint.ts";
import { CHAPTER_CARD_MS } from "../src/layout/stage.ts";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Obj = Record<string, any>;
const scene = (id: string, i: number, extra: Obj = {}): Obj => ({
  id,
  startMs: i * 3000,
  endMs: (i + 1) * 3000,
  background: "workshop",
  composition: "presenter",
  camera: "pushIn",
  accent: "amber",
  characters: [{ type: "stickman", id: "host", pose: "explain", face: "neutral" }],
  props: [],
  text: [`Judul ${id}`],
  ...extra,
});

const episode = (): Obj[] => [
  scene("s1", 0),
  scene("s2", 1),
  scene("s3", 2, { characters: [{ type: "stickman", id: "host", pose: "explain", face: "worried" }] }),
  scene("s4", 3, { yearStamp: 1850 }),
  scene("s5", 4, { fx: ["eureka", "sparkle"], callouts: [{ text: "REM", targetX: 0.5, targetY: 0.6, atMs: 0 }] }),
  scene("s6", 5),
  scene("s7", 6, { characters: [{ type: "stickman", id: "host", pose: "celebrate", face: "happy" }] }),
  scene("s8", 7),
];

test("story beats: hook, cues before the eureka scene, breakthrough, impact, loop", () => {
  assert.deepEqual(inferBeats(episode()), ["hook", "setup", "problem", "attempt", "breakthrough", "breakthrough", "impact", "loop"]);
  // An authored beat wins and the inference continues from it.
  const eps = episode();
  eps[1].beat = "problem";
  assert.equal(inferBeats(eps)[1], "problem");
});

test("identity: one accent and mood per chapter, headlines only on chapter starts, no sparkle", () => {
  const scenes = episode();
  const notes = applyIdentity({ scenes, patches: {}, words: [] });
  assert.ok(notes.some((n) => n.startsWith("chapters: s1 hook")));
  for (const sc of scenes) {
    assert.equal(sc.accent, BEAT_STYLE[sc.beat as keyof typeof BEAT_STYLE].accent);
    assert.equal(sc.mood, BEAT_STYLE[sc.beat as keyof typeof BEAT_STYLE].mood);
  }
  assert.ok(scenes[4].text, "breakthrough start keeps its headline");
  assert.equal(scenes[5].text, undefined, "the chapter's second scene loses it");
  assert.equal(scenes[7].text, undefined, "the loop has no headline");
  assert.deepEqual(scenes[4].fx, ["eureka"]);
  assert.ok(scenes[4].callouts[0].atMs >= CHAPTER_CARD_MS, "the callout waits for the card");
  assert.equal(scenes[4].camera, "snapZoom");
  assert.equal(scenes[0].camera, "pushIn", "the hook keeps its camera for the loop");
});

test("identity: overrides win over identity decisions", () => {
  const scenes = episode();
  const patch = { text: ["Tetap"], accent: "coral", camera: "pan" };
  Object.assign(scenes[5], patch); // the converter applies overrides before the identity pass
  applyIdentity({ scenes, patches: { s6: patch }, words: [] });
  assert.equal(scenes[5].camera, "pan");
  assert.deepEqual(scenes[5].text, ["Tetap"]);
  assert.equal(scenes[5].accent, "coral");
});

test("lint: a callout under a chapter card is a readability error", () => {
  const sc = { ...scene("s2", 1), characters: [], beat: "setup", callouts: [{ text: "X", targetX: 0.5, targetY: 0.6, atMs: 200 }] };
  const issues = lintScene(sc as never);
  assert.ok(issues.some((i) => i.a === "chapter card"));
});

test("camera: snapZoom jumps at cameraAtMs, whipTo settles on the focus", () => {
  const base = { ...scene("s1", 0), startMs: 0, endMs: 3000 } as Obj;
  const snap = { ...base, camera: "snapZoom", cameraAtMs: 1000 } as CameraScene;
  const staging = stageScene(snap);
  const before = sceneCamera(snap, 900, staging, false).scale;
  const after = sceneCamera(snap, 1500, staging, false).scale;
  assert.ok(after > before * 1.12, `${before} → ${after}`);
  const whip = { ...base, camera: "whipTo", cameraAtMs: 0 } as CameraScene;
  const w0 = sceneCamera(whip, 0, stageScene(whip), false);
  const w1 = sceneCamera(whip, 1500, stageScene(whip), false);
  assert.ok(Math.abs(w0.translateX) > Math.abs(w1.translateX));
});

test("audit: a headline inside a chapter is a warning", async () => {
  const fs = await import("node:fs");
  const { auditScript } = await import("../src/schema.ts");
  const script = JSON.parse(fs.readFileSync("public/videos/d12-v03-rempengamanlift/script.json", "utf8"));
  const clean = auditScript(script, { folderId: "d12-v03-rempengamanlift" });
  assert.ok(!clean.issues.some((i) => i.message.startsWith("headline inside")));
  script.scenes.find((s: Obj) => s.id === "s3").text = ["Kabel Putus"];
  const flagged = auditScript(script, { folderId: "d12-v03-rempengamanlift" });
  assert.ok(flagged.issues.some((i) => i.path === "scenes[s3].text" && i.level === "warning"));
});
