import { test } from "node:test";
import assert from "node:assert/strict";
import { layoutScene } from "../scripts/lib/layout.ts";
import { lintScene } from "../src/layout/lint.ts";
import {
  calloutLabelCenter,
  cameraAt,
  captionSlot,
  characterBox,
  H,
  HUD,
  keyTextBoxes,
  projectPoint,
  W,
} from "../src/layout/stage.ts";

type Scene = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const scene = (over: Scene): Scene => ({
  id: "s1",
  background: "workshop",
  camera: "pushIn",
  shot: "wide",
  characters: [{ type: "stickman", id: "host", pose: "point", face: "happy", accessories: [] }],
  props: [],
  callouts: [],
  ...over,
});

test("HUD slots stack without overlap: year stamp, two-line headline, caption, stage", () => {
  const lines = keyTextBoxes(["Dua Baris Judul", "Tahun Yang Sama"], false, true);
  const slot = captionSlot();
  assert.ok(lines[1].y1 < slot.y0, "headline ends above the caption slot");
  assert.ok(slot.y1 < HUD.stageTop * H, "caption slot ends above the stage");
});

test("camera projection matches the CSS transform (translate then scale about the origin)", () => {
  const cam = cameraAt("pan", "medium", 1, 0.4);
  const p = projectPoint(cam, { x: cam.originX + 100, y: cam.originY + 50 });
  assert.equal(p.x, cam.originX + cam.translateX + 100 * cam.scale);
  assert.equal(p.y, cam.originY + 50 * cam.scale);
});

test("zoomed shots keep a standing character's feet above the bottom safe zone", () => {
  for (const shot of ["wide", "medium", "closeup"] as const) {
    const cam = cameraAt("pushIn", shot, 1, 0.3);
    const box = characterBox({ x: 0.3, pose: "idle" });
    assert.ok(projectPoint(cam, { x: box.x0, y: box.y1 }).y <= H * 0.8, shot);
  }
});

test("callout labels are clamped below the caption band even for legacy coordinates", () => {
  const c = calloutLabelCenter("HIASAN", { x: 500, y: 900 }, 0.4, 0.2);
  assert.ok(c.y >= HUD.stageTop * H);
});

test("lint flags a floating prop in the caption band and a label covering a head", () => {
  const sc = scene({
    props: [{ name: "gear", x: 0.6, y: 0.36, size: 185 }],
    characters: [{ type: "stickman", id: "host", pose: "idle", x: 0.3, accessories: [] }],
    callouts: [{ text: "GIGI", targetX: 0.6, targetY: 0.36, labelX: 0.3, labelY: 0.5 }],
  });
  const issues = lintScene(sc as never);
  assert.ok(issues.some((i) => i.a === "prop gear" && i.b === "HUD band"));
  assert.ok(issues.some((i) => i.a === 'callout "GIGI"' && i.b === "host"));
});

test("engine resolves a crowded scene: three characters, a wide prop, two callouts", () => {
  const sc = scene({
    shot: "closeup",
    characters: ["host", "a", "b"].map((id) => ({ type: "stickman", id, pose: "point", face: "happy", accessories: [] })),
    props: [{ name: "wrightFlyer", enter: "popIn" }],
    callouts: [{ text: "SAYAP GANDA" }, { text: "BALING-BALING" }],
  });
  layoutScene(sc);
  assert.deepEqual(lintScene(sc as never), []);
  for (const c of sc.callouts) assert.ok(c.labelY >= HUD.stageTop);
});

test("engine keeps the preferred spot when nothing collides, and is deterministic", () => {
  const make = () => scene({ props: [{ name: "zipper", enter: "popIn" }] });
  const a = make();
  const b = make();
  layoutScene(a);
  layoutScene(b);
  assert.deepEqual(a, b);
  assert.equal(a.characters[0].x, 0.3);
  assert.ok(a.props[0].x * W > characterBox(a.characters[0]).x1);
});
