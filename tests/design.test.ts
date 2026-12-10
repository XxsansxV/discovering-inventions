import { test } from "node:test";
import assert from "node:assert/strict";
import { PROP_DISPLAY_CAP, PROP_META } from "../src/props/meta.ts";
import { PROP_BOUNDS } from "../src/props/bounds.ts";
import { propSizeForExtent, propStrokeWidth, propTargetExtent, propExtentFrac } from "../src/props/sizing.ts";
import { pickCompositions } from "../scripts/lib/convert.ts";
import { gaitFoot, STANCE, STRIDE_UNITS } from "../src/components/Stickman/gait.ts";
import { sceneCamera, type CameraScene } from "../src/layout/camera.ts";
import { stageScene } from "../src/scene/staging.ts";
import { W, H } from "../src/layout/stage.ts";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Obj = Record<string, any>;

/* ---------------- prop sizing (item 2) ---------------- */

test("sizing: every prop has a real-world size and measured bounds", () => {
  for (const [name, m] of Object.entries(PROP_META)) {
    assert.ok(typeof m.worldCm === "number" && m.worldCm >= 0, `${name} worldCm`);
    assert.ok(PROP_BOUNDS[name], `${name} has no measured bounds (run npm run props:measure)`);
  }
});

test("sizing: real size orders the on-screen extent; tiny things still read", () => {
  const ext = (n: string) => propTargetExtent(n, "grounded");
  assert.ok(ext("button") <= ext("book"), "a button is not drawn bigger than a book");
  assert.ok(ext("book") < ext("bicycle"), "a bicycle is drawn bigger than a book");
  assert.ok(ext("button") >= 180, "a button still reads (floor)");
  assert.ok(ext("airplane") <= 520, "an airplane is capped");
  assert.ok(propTargetExtent("book", "grounded", true) < ext("book"), "secondary props are smaller");
});

test("sizing: the seeded size draws the art at the target extent", () => {
  for (const name of ["button", "book", "bicycle", "paperSheet"]) {
    const target = propTargetExtent(name, "grounded");
    const size = propSizeForExtent(name, target);
    const m = PROP_META[name as keyof typeof PROP_META];
    const drawn = Math.min(size * m.heroBoost, PROP_DISPLAY_CAP) * propExtentFrac(name);
    assert.ok(Math.abs(drawn - target) <= 3 || size * m.heroBoost > PROP_DISPLAY_CAP, `${name}: ${drawn} vs ${target}`);
  }
});

test("sizing: outlines keep one on-screen weight whatever the size", () => {
  // viewBox stroke × (display / 200) is the on-screen weight; it stays ~5.2 px until the clamps.
  for (const d of [120, 200, 300]) assert.ok(Math.abs((propStrokeWidth(d) * d) / 200 - 5.2) < 0.01, `display ${d}`);
  assert.equal(propStrokeWidth(20), 10);
  assert.equal(propStrokeWidth(2000), 2);
});

/* ---------------- auto compositions (item 4) ---------------- */

const sc = (id: string, extra: Obj = {}): Obj => ({
  id,
  background: "workshop",
  narration: "Ini adalah sebuah kalimat biasa.",
  characters: [{ id: "host", pose: "explain", face: "neutral" }],
  props: [{ name: "gear" }],
  ...extra,
});

test("compositions: contrast between two objects → splitCompare (not when the cue opens the line)", () => {
  const scenes = [
    sc("s1"),
    sc("s2", { narration: "Kertas ringan dan murah, tetapi bambu berat.", props: [{ name: "paperSheet" }, { name: "bambooSlips" }] }),
    sc("s3", { narration: "Tetapi kertas dan bambu sama-sama berguna.", props: [{ name: "paperSheet" }, { name: "bambooSlips" }] }),
    sc("s4"),
  ];
  pickCompositions(scenes);
  assert.equal(scenes[1].composition, "splitCompare");
  assert.notEqual(scenes[2].composition, "splitCompare");
});

test("compositions: a journey through years → timelineStrip on the jump; the public → crowd", () => {
  const scenes = [
    sc("s1"),
    sc("s2", { yearStamp: 1850 }),
    sc("s3", { yearStamp: 1890 }),
    sc("s4", { narration: "Lalu masyarakat mulai memakainya setiap hari." }),
    sc("s5"),
  ];
  pickCompositions(scenes);
  assert.equal(scenes[2].composition, "timelineStrip");
  assert.equal(scenes[3].composition, "crowd");
});

test("compositions: a single small year step is not a timeline", () => {
  const scenes = [sc("s1"), sc("s2", { yearStamp: 1850 }), sc("s3", { yearStamp: 1852 }), sc("s4")];
  pickCompositions(scenes);
  assert.notEqual(scenes[2].composition, "timelineStrip");
});

/* ---------------- walk foot-lock (item 3) ---------------- */

test("walk: a planted foot does not move in the world; it swings forward in the rest of the cycle", () => {
  // World x of a foot = body travel + local foot x; body travels STRIDE_UNITS per cycle.
  const world = (c: number) => c * STRIDE_UNITS + gaitFoot(c, 0).x;
  for (let c = 0.02; c < STANCE - 0.02; c += 0.05) {
    assert.ok(Math.abs(world(c) - world(0.01)) < 1e-6, `slid at ${c}`);
    assert.equal(gaitFoot(c, 0).y, 0);
  }
  assert.ok(gaitFoot(STANCE + (1 - STANCE) / 2, 0).y < -10, "the swinging foot lifts");
  assert.ok(world(1.01) - world(0.01) > STRIDE_UNITS - 1e-6, "next plant is one stride ahead");
});

/* ---------------- camera never shows the edge of the set ---------------- */

test("camera: trackWith and every move keep the set covering the frame", () => {
  const scene: CameraScene & Obj = {
    id: "s2",
    startMs: 0,
    endMs: 3000,
    shot: "wide",
    camera: "trackWith",
    characters: [{ id: "host", x: 0.2, pose: "idle" }],
    props: [],
    actions: [{ atMs: 200, do: "walkTo", who: "host", x: 0.8 }],
  };
  const staging = stageScene(scene as never);
  for (const camera of ["trackWith", "whipTo", "pan", "pushIn", "pullOut", "tiltUp", "snapZoom"]) {
    for (let ms = 0; ms <= 3000; ms += 250) {
      const cam = sceneCamera({ ...scene, camera } as CameraScene, ms, staging);
      const left = cam.originX + cam.translateX - cam.originX * cam.scale;
      const right = cam.originX + cam.translateX + (W - cam.originX) * cam.scale;
      const top = cam.originY + cam.translateY - cam.originY * cam.scale;
      const bottom = cam.originY + cam.translateY + (H - cam.originY) * cam.scale;
      assert.ok(left <= 0.5 && right >= W - 0.5 && top <= 0.5 && bottom >= H - 0.5, `${camera} @${ms}: ${left},${right},${top},${bottom}`);
    }
  }
});
