/**
 * Collision + safe-zone lint for one scene, using the renderer's own geometry (stage.ts).
 *
 * World elements (characters, props, images) are projected through the camera at the start,
 * middle and end of the scene; HUD elements (callout labels) stay in screen space.
 * Reports the worst overlap per pair in px. Used by `npm run validate`, `produce`,
 * the converter report, and as the cost function of the layout engine.
 */
import { sceneCamera, type CameraScene } from "./camera.ts";
import type { CameraMove, CompositionName, PoseName } from "../catalog.ts";
import { CROP_SCALE, SEQUENTIAL_IMAGES, splitCaptionBoxes, timelineStripBox } from "./compositions.ts";
import { PROP_META, propDisplaySize } from "../props/meta.ts";
import { actionEndMs, stageScene, type StageScene } from "../scene/staging.ts";
import {
  characterPoint,
  poseExtent,
  rect,
  calloutLabelBox,
  calloutLabelCenter,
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
  CHAPTER_CARD_MS,
  SAFE,
  W,
  type Rect,
} from "./stage.ts";

export type LayoutIssue = { sceneId: string; a: string; b: string; px: number; message: string };

type SceneLike = StageScene & {
  id: string;
  camera?: CameraMove;
  shot?: "wide" | "medium" | "closeup";
  characters?: Array<StageScene["characters"] extends Array<infer C> | undefined ? C & { accessories?: readonly string[] } : never>;
  images?: Array<{ file: string; x: number; y: number; width?: number; caption?: string }>;
  callouts?: Array<{ text: string; targetX: number; targetY: number; labelX?: number; labelY?: number; atMs?: number }>;
  composition?: CompositionName;
  beat?: string;
  text?: readonly string[];
  yearStamp?: unknown;
  panels?: readonly [string, string];
};

/** Ignore overlaps smaller than this (anti-aliasing, strokes, rough estimates). */
export const LINT_TOLERANCE_PX = 8;
const SAMPLES = [0, 0.5, 1];
/** Lead character + prop poses where touching the prop is the point. */
const INTERACTING_POSES = new Set<PoseName>(["carry", "pull", "build"]);

export type LintItem = { label: string; box: Rect; kind: "character" | "prop" | "image" | "label"; owner?: string };
type Item = LintItem;

export type LintOptions = {
  /** Sample these scene-relative times instead of the default set. */
  times?: number[];
  /** The episode's first scene (stronger opening punch). */
  isHook?: boolean;
  /** Receives every box the lint checks at each sample (QA `--boxes` overlay). */
  onItems?: (ms: number, items: LintItem[]) => void;
};

const TALL_HAIR = new Set(["bun", "periwig", "curly", "long"]);

export const lintScene = (scene: SceneLike, opts: LintOptions = {}): LayoutIssue[] => {
  const worst = new Map<string, LayoutIssue>();
  const report = (a: string, b: string, px: number, message: string) => {
    if (px <= LINT_TOLERANCE_PX) return;
    const key = `${a}|${b}`;
    const prev = worst.get(key);
    if (!prev || prev.px < px) worst.set(key, { sceneId: scene.id, a, b, px: Math.round(px), message });
  };

  // V8 readability: captions plus at most one more text layer. A chapter card (converted scenes)
  // and a callout must not be on screen together.
  const hasCard = scene.beat !== undefined && scene.beat !== "hook" && (Boolean(scene.text?.length) || Boolean(scene.yearStamp));
  if (hasCard) {
    const early = (scene.callouts ?? []).find((c) => (c.atMs ?? 0) < CHAPTER_CARD_MS);
    if (early) {
      worst.set(`card|${early.text}`, {
        sceneId: scene.id,
        a: "chapter card",
        b: `callout "${early.text}"`,
        px: 0,
        message: `${scene.id}: callout "${early.text}" appears while the chapter card is up (three text layers); start it at ≥ ${CHAPTER_CARD_MS} ms or drop the headline`,
      });
    }
  }

  const chars = scene.characters ?? [];
  const allProps = scene.props ?? [];
  const lead = pickLead(chars);
  const shot = scene.shot ?? "wide";
  const staging = stageScene(scene);
  const durMs = Math.max(1, (scene.endMs ?? 0) - (scene.startMs ?? 0));

  // Start, middle, end, plus the start and end of every beat (where things have moved).
  const times = new Set<number>(SAMPLES.map((p) => p * durMs));
  for (const a of scene.actions ?? []) {
    times.add(Math.min(durMs, a.atMs));
    times.add(Math.min(durMs, actionEndMs(scene, a)));
  }

  for (const ms of opts.times ?? [...times].sort((x, y) => x - y)) {
    const cam = sceneCamera(scene as CameraScene, ms, staging, opts.isHook);
    const cs = chars.map((_, i) => staging.characterAt(i, ms));
    const ps = allProps.map((_, i) => staging.propAt(i, ms));
    const placed = cs.map((st, i) => ({
      x: st.x,
      y: st.y,
      scale: st.scale,
      flip: st.flip,
      pose: st.pose,
      accessories: [...(chars[i].accessories ?? []), ...st.look.accessories, ...(TALL_HAIR.has(st.look.hair) ? ["tallHair"] : [])],
    }));
    const leadIdx = lead ? chars.indexOf(lead) : -1;
    const leadInteracts = leadIdx >= 0 && INTERACTING_POSES.has(cs[leadIdx].pose);

    // Exempt pairs where touching is the point: holder/held, rider/ridden, puller/tethered.
    const exempt = new Set<string>();
    ps.forEach((p, i) => {
      const label = `prop ${allProps[i].name}`;
      for (const who of [p.holder, p.rider, p.handoff?.from]) if (who) exempt.add(`${who}|${label}`);
    });
    if (staging.tether) exempt.add(`${staging.tether.puller}|prop ${allProps[staging.tether.target].name}`);
    const isExempt = (a: Item, b: Item) => exempt.has(`${a.label}|${b.label}`) || exempt.has(`${b.label}|${a.label}`);

    const propItems: Item[] = [];
    allProps.forEach((p, i) => {
      const meta = PROP_META[p.name as keyof typeof PROP_META];
      if (meta?.tether && staging.tether?.rope === i) return; // drawn between the puller's hands
      const st = ps[i];
      const holder = st.holder ? chars.findIndex((c) => c.id === st.holder) : -1;
      if (holder >= 0 && meta?.holdable) {
        const c = placed[holder];
        const e = poseExtent(c.pose, false);
        const handLocal = meta.holdable.hands === 2 ? { x: (e.nearHand.x + e.farHand.x) / 2, y: (e.nearHand.y + e.farHand.y) / 2 } : e.nearHand;
        const hand = characterPoint(c, handLocal);
        const d = propDisplaySize(p.name, p.size ?? 220) * (meta.holdable.scale ?? 1);
        const dir = c.flip ? -1 : 1;
        const cx = hand.x - (meta.holdable.grip.x - 0.5) * d * dir;
        const cy = hand.y - (meta.holdable.grip.y - 0.5) * d;
        propItems.push({ label: `prop ${p.name}`, box: projectRect(cam, rect(cx, cy, d * 0.82, d * meta.bodyHeightFrac)), kind: "prop" });
        return;
      }
      if (holder < 0 && propPlacement(p) === "held" && lead?.pose === "carry") return; // legacy held placement
      propItems.push({ label: `prop ${p.name}`, box: projectRect(cam, propBox({ ...p, x: st.x, y: st.y, placement: st.placement })), kind: "prop" });
    });

    const world: Item[] = [
      ...placed.map((c, i) => ({ label: chars[i].id, box: projectRect(cam, characterBox(c)), kind: "character" as const })),
      ...propItems,
      ...(scene.images ?? []).map((img) => ({ label: `image ${img.file}`, box: projectRect(cam, imageBox(img)), kind: "image" as const })),
    ];
    const labels: Item[] = (scene.callouts ?? []).map((c) => {
      const target = projectPoint(cam, { x: c.targetX * W, y: c.targetY * H });
      return { label: `callout "${c.text}"`, box: calloutLabelBox(c.text, calloutLabelCenter(c.text, target, c.labelX, c.labelY)), kind: "label" as const };
    });
    // Composition furniture that lives in the HUD and must stay clear.
    if (scene.composition === "timelineStrip") labels.push({ label: "timeline strip", box: timelineStripBox(), kind: "label" });
    if (scene.composition === "splitCompare" && scene.panels) {
      splitCaptionBoxes().forEach((box, i) => labels.push({ label: `panel caption ${i + 1}`, box, kind: "label" }));
    }
    opts.onItems?.(ms, [...world, ...labels]);
    const cropped = new Set(cs.filter((st) => st.scale > CROP_SCALE).map((st) => st.id));
    const sequential = scene.composition !== undefined && SEQUENTIAL_IMAGES.has(scene.composition);

    // Stage bounds: nothing may rise into the HUD band or leave the safe area.
    // Characters walking/riding in from off-screen are only checked once they have arrived.
    const entering = new Set(cs.filter((st, i) => st.x !== chars[i].x && (st.x < 0.03 || st.x > 0.85)).map((st) => st.id));
    for (const it of world) {
      const at = ` (${shot}, ${Math.round((ms / durMs) * 100)}% through)`;
      report(it.label, "HUD band", HUD.stageTop * H - it.box.y0, `${it.label} rises into the caption/headline band${at}`);
      // Closeup characters are cropped by the frame edge on purpose (V2); their heads are still checked.
      if (!cropped.has(it.label)) report(it.label, "bottom safe zone", it.box.y1 - SAFE.bottom, `${it.label} enters the bottom 20% platform UI${at}`);
      if (entering.has(it.label)) continue;
      report(it.label, "right safe zone", it.box.x1 - SAFE.right, `${it.label} enters the right 15% platform UI${at}`);
      if (!cropped.has(it.label)) report(it.label, "left edge", SAFE.left - it.box.x0, `${it.label} leaves the frame on the left${at}`);
    }

    // World-world overlaps.
    for (let i = 0; i < world.length; i++) {
      for (let j = i + 1; j < world.length; j++) {
        const a = world[i];
        const b = world[j];
        if (a.kind === "character" && b.kind === "character") continue; // reported below with a looser rule
        if (isExempt(a, b)) continue;
        if (sequential && a.kind === "image" && b.kind === "image") continue; // shown one after another
        // archivalReveal: the photo is the backdrop; the small cast stands in front of its lower edge.
        if (sequential && ((a.kind === "image" && b.kind === "character") || (a.kind === "character" && b.kind === "image"))) continue;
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

/** Boxes the lint checks at one moment of a scene (world px after the camera). */
export const sceneBoxesAt = (scene: SceneLike, ms: number): LintItem[] => {
  let out: LintItem[] = [];
  lintScene(scene, { times: [ms], onItems: (_, items) => (out = items) });
  return out;
};

/** Smallest on-screen size a prop may have before it stops reading on a phone (W12). */
export const MIN_PROP_PX = 90;
export const MIN_SCENE_MS = 1500;
export const MAX_SCENE_MS = 5000;

/**
 * Readability checks for the QA sheet and validate (always warnings): props too small on screen,
 * scenes too short or too long, headline lines long enough to drop to the smallest font.
 */
export const readabilityIssues = (scene: SceneLike & { text?: readonly string[] }): string[] => {
  const out: string[] = [];
  const dur = (scene.endMs ?? 0) - (scene.startMs ?? 0);
  if (dur > 0 && dur < MIN_SCENE_MS) out.push(`scene lasts ${dur} ms (< ${MIN_SCENE_MS} ms; hard to read)`);
  if (dur > MAX_SCENE_MS) out.push(`scene lasts ${dur} ms (> ${MAX_SCENE_MS} ms; split it)`);
  for (const it of sceneBoxesAt(scene, dur / 2)) {
    if (it.kind !== "prop") continue;
    const size = Math.max(it.box.x1 - it.box.x0, it.box.y1 - it.box.y0);
    if (size < MIN_PROP_PX) out.push(`${it.label} is only ${Math.round(size)} px on screen (< ${MIN_PROP_PX})`);
  }
  for (const line of scene.text ?? []) {
    if (line.length > 30) out.push(`headline "${line}" is ${line.length} chars (> 30; drops to the smallest font)`);
  }
  return out;
};
