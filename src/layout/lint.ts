/**
 * Collision + safe-zone lint for one scene, using the renderer's own geometry (stage.ts).
 *
 * World elements (characters, props, images) are projected through the camera at the start,
 * middle and end of the scene; HUD elements (callout labels) stay in screen space.
 * Reports the worst overlap per pair in px. Used by `npm run validate`, `produce`,
 * the converter report, and as the cost function of the layout engine.
 */
import type { PoseName } from "../catalog.ts";
import {
  calloutLabelBox,
  calloutLabelCenter,
  cameraAt,
  cameraFocusX,
  characterBox,
  H,
  HUD,
  imageBox,
  overlapDepth,
  pickLead,
  projectPoint,
  projectRect,
  propBox,
  propPlacement,
  SAFE,
  W,
  type Rect,
} from "./stage.ts";

export type LayoutIssue = { sceneId: string; a: string; b: string; px: number; message: string };

type SceneLike = {
  id: string;
  camera?: "pushIn" | "pullOut" | "pan" | "static";
  shot?: "wide" | "medium" | "closeup";
  characters?: Array<{ id: string; x: number; y?: number; scale?: number; flip?: boolean; pose?: PoseName; accessories?: string[]; faceless?: boolean }>;
  props?: Array<{ name: string; x: number; y: number; size?: number; placement?: "grounded" | "floating" | "held" }>;
  images?: Array<{ file: string; x: number; y: number; width?: number; caption?: string }>;
  callouts?: Array<{ text: string; targetX: number; targetY: number; labelX?: number; labelY?: number }>;
};

/** Ignore overlaps smaller than this (anti-aliasing, strokes, rough estimates). */
export const LINT_TOLERANCE_PX = 8;
const SAMPLES = [0, 0.5, 1];
/** Lead character + prop poses where touching the prop is the point. */
const INTERACTING_POSES = new Set<PoseName>(["carry", "pull", "build"]);

type Item = { label: string; box: Rect; kind: "character" | "prop" | "image" | "label"; owner?: string };

export const lintScene = (scene: SceneLike): LayoutIssue[] => {
  const worst = new Map<string, LayoutIssue>();
  const report = (a: string, b: string, px: number, message: string) => {
    if (px <= LINT_TOLERANCE_PX) return;
    const key = `${a}|${b}`;
    const prev = worst.get(key);
    if (!prev || prev.px < px) worst.set(key, { sceneId: scene.id, a, b, px: Math.round(px), message });
  };

  const chars = scene.characters ?? [];
  const props = (scene.props ?? []).filter((p) => p.name !== "rope");
  const lead = pickLead(chars);
  const leadInteracts = lead ? INTERACTING_POSES.has(lead.pose ?? "idle") : false;
  const focus = cameraFocusX(lead, scene.props?.[0]);
  const shot = scene.shot ?? "wide";

  for (const progress of SAMPLES) {
    const cam = cameraAt(scene.camera ?? "pushIn", shot, progress, focus);
    const world: Item[] = [
      ...chars.map((c) => ({ label: c.id, box: projectRect(cam, characterBox(c)), kind: "character" as const })),
      ...props
        .filter((p) => !(propPlacement(p) === "held" && lead?.pose === "carry"))
        .map((p) => ({ label: `prop ${p.name}`, box: projectRect(cam, propBox(p)), kind: "prop" as const })),
      ...(scene.images ?? []).map((img) => ({ label: `image ${img.file}`, box: projectRect(cam, imageBox(img)), kind: "image" as const })),
    ];
    const labels: Item[] = (scene.callouts ?? []).map((c) => {
      const target = projectPoint(cam, { x: c.targetX * W, y: c.targetY * H });
      return { label: `callout "${c.text}"`, box: calloutLabelBox(c.text, calloutLabelCenter(c.text, target, c.labelX, c.labelY)), kind: "label" as const };
    });

    // Stage bounds: nothing may rise into the HUD band or leave the safe area.
    for (const it of world) {
      const at = ` (${shot}, ${Math.round(progress * 100)}% through)`;
      report(it.label, "HUD band", HUD.stageTop * H - it.box.y0, `${it.label} rises into the caption/headline band${at}`);
      report(it.label, "bottom safe zone", it.box.y1 - SAFE.bottom, `${it.label} enters the bottom 20% platform UI${at}`);
      report(it.label, "right safe zone", it.box.x1 - SAFE.right, `${it.label} enters the right 15% platform UI${at}`);
      report(it.label, "left edge", SAFE.left - it.box.x0, `${it.label} leaves the frame on the left${at}`);
    }

    // World-world overlaps.
    for (let i = 0; i < world.length; i++) {
      for (let j = i + 1; j < world.length; j++) {
        const a = world[i];
        const b = world[j];
        if (a.kind === "character" && b.kind === "character") continue; // reported below with a looser rule
        if (leadInteracts && lead && ((a.label === lead.id && b.kind === "prop") || (b.label === lead.id && a.kind === "prop"))) continue;
        const d = overlapDepth(a.box, b.box);
        const allowance = a.kind === "character" || b.kind === "character" ? 24 : 0; // arms brushing a prop is fine
        report(a.label, b.label, d - allowance, `${a.label} overlaps ${b.label}`);
      }
    }
    const charItems = world.filter((w) => w.kind === "character");
    for (let i = 0; i < charItems.length; i++) {
      for (let j = i + 1; j < charItems.length; j++) {
        report(charItems[i].label, charItems[j].label, overlapDepth(charItems[i].box, charItems[j].box) - 40, `${charItems[i].label} overlaps ${charItems[j].label}`);
      }
    }

    // HUD labels vs everything.
    labels.forEach((l, i) => {
      for (const w of world) report(l.label, w.label, overlapDepth(l.box, w.box), `${l.label} label covers ${w.label}`);
      for (const other of labels.slice(i + 1)) report(l.label, other.label, overlapDepth(l.box, other.box), `${l.label} label overlaps ${other.label}`);
      report(l.label, "right safe zone", l.box.x1 - SAFE.right, `${l.label} label enters the right 15% platform UI`);
    });
  }
  return [...worst.values()].sort((x, y) => y.px - x.px);
};

/** Total overlap in px (the layout engine's cost). */
export const sceneConflictPx = (scene: SceneLike): number => lintScene(scene).reduce((sum, i) => sum + i.px, 0);

/** Lint every scene of a script as schema-style issues. */
export const layoutIssues = (
  script: unknown,
  level: "error" | "warning",
): Array<{ level: "error" | "warning"; path: string; message: string }> => {
  const scenes = (script as { scenes?: SceneLike[] })?.scenes ?? [];
  return scenes.flatMap((sc) =>
    lintScene(sc).map((i) => ({ level, path: `scenes[${sc.id}].layout`, message: `${i.message} by ${i.px} px` })),
  );
};
