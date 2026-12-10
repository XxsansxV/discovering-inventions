/**
 * Scene camera (REFACTOR_NOTES V13), the one function the renderer draws through and the lint
 * projects through, so a camera move can never put something somewhere the lint did not check.
 *
 * Moves:
 * - `pushIn` / `pullOut` / `pan` / `static`: the gentle defaults.
 * - `tiltUp`: starts low and rises over a tall subject (an elevator, a tower).
 * - `trackWith`: follows whoever moves (the first `ride` / `walkTo` / `move` beat), most of the way.
 * - `snapZoom`: holds, then punches in ~18 % on `cameraAtMs` (a key word).
 * - `whipTo`: framed off to the side, then whips onto the subject on `cameraAtMs` (default 0).
 * Hook and breakthrough cuts open with a stronger settle punch.
 */
import type { CameraMove, ShotName } from "../catalog.ts";
import type { Staging, StageScene } from "../scene/staging.ts";
import { cameraFocusX, H, pickLead, SHOT_ORIGIN_Y, SHOT_SCALE, W, type Camera, type PropLike } from "./stage.ts";

export type CameraScene = StageScene & {
  camera?: CameraMove;
  cameraAtMs?: number;
  shot?: ShotName;
  fx?: readonly string[];
  composition?: string;
  beat?: string;
  props?: PropLike[];
};

const clamp01 = (u: number) => Math.max(0, Math.min(1, u));
const easeInOutQuad = (u: number) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);
const easeOutCubic = (u: number) => 1 - (1 - u) ** 3;
/** Overshoots a little, then settles: the "snap" in snapZoom and whipTo. */
const easeOutBack = (u: number) => 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2;

/** How long the opening settle punch lasts, and how strong it is per kind of cut. */
export const PUNCH_MS = 320;
export const punchAmount = (scene: CameraScene, isHook: boolean): number => {
  if (isHook || scene.composition === "hook" || scene.beat === "hook") return 0.06;
  if (scene.fx?.includes("eureka") || scene.beat === "breakthrough") return 0.05;
  if (scene.fx?.includes("impactBurst")) return 0.03;
  return 0;
};

/** Snap zoom / whip timing. */
export const SNAP_MS = 180;
export const WHIP_MS = 260;
const SNAP_ZOOM = 0.18;
const WHIP_OFFSET = 0.16;
const TILT = { from: -0.05, to: 0.03, scale: 1.1 };
const TRACK_FOLLOW = 0.7;

/** The character or prop the first moving beat moves, as a function of time (fraction of width). */
const trackSubject = (scene: CameraScene, staging: Staging): ((ms: number) => number) | undefined => {
  const chars = scene.characters ?? [];
  const props = scene.props ?? [];
  for (const a of scene.actions ?? []) {
    if ((a.do === "walkTo" || a.do === "ride") && a.who) {
      const i = chars.findIndex((c) => c.id === a.who);
      if (i >= 0) return (ms) => staging.characterAt(i, ms).x;
    }
    if (a.do === "move" && a.prop !== undefined) {
      const i = typeof a.prop === "number" ? a.prop : props.findIndex((p) => p.name === String(a.prop).split("#")[0]);
      if (i >= 0) return (ms) => staging.propAt(i, ms).x;
    }
  }
  return undefined;
};

/**
 * Camera at `ms` into the scene. `staging` is the scene's staging (needed by trackWith);
 * `isHook` marks the episode's first scene.
 */
export const sceneCamera = (scene: CameraScene, ms: number, staging: Staging, isHook = false): Camera => {
  const durMs = Math.max(1, (scene.endMs ?? 0) - (scene.startMs ?? 0));
  const shot = scene.shot ?? "wide";
  const move = scene.camera ?? "pushIn";
  const progress = easeInOutQuad(clamp01(ms / durMs));
  const lead = pickLead(scene.characters);
  const focusX = cameraFocusX(lead, scene.props?.[0]);
  let originXFrac = shot === "wide" ? 0.5 : Math.max(0.34, Math.min(0.66, focusX));
  let scale = SHOT_SCALE[shot];
  let tx = 0;
  let ty = 0;

  const punch = punchAmount(scene, isHook);
  if (punch > 0) scale *= 1 + punch * (1 - clamp01(ms / PUNCH_MS)) ** 2;

  const at = Math.max(0, Math.min(durMs, scene.cameraAtMs ?? (move === "whipTo" ? 0 : durMs * 0.45)));
  switch (move) {
    case "pushIn":
      scale *= 1 + 0.06 * progress;
      break;
    case "pullOut":
      scale *= 1.06 - 0.06 * progress;
      break;
    case "pan": {
      const amp = shot === "wide" ? 0.015 : 0.011;
      scale *= 1.04;
      tx = (-amp + 2 * amp * progress) * W;
      break;
    }
    case "tiltUp":
      scale *= TILT.scale;
      ty = (TILT.from + (TILT.to - TILT.from) * progress) * H;
      break;
    case "trackWith": {
      scale *= 1.08;
      const subject = trackSubject(scene, staging);
      if (subject) {
        // Frame on where the subject starts, then follow it most of the way.
        originXFrac = Math.max(0.3, Math.min(0.7, subject(0)));
        tx = -(subject(ms) - subject(0)) * TRACK_FOLLOW * W * scale;
      }
      break;
    }
    case "snapZoom": {
      originXFrac = Math.max(0.3, Math.min(0.7, focusX));
      scale *= 1 + 0.02 * progress + SNAP_ZOOM * easeOutBack(clamp01((ms - at) / SNAP_MS)) * (ms >= at ? 1 : 0);
      break;
    }
    case "whipTo": {
      // Start looking past the subject (to the side away from it), whip onto it on the beat.
      const side = focusX < 0.5 ? -1 : 1;
      const u = ms < at ? 0 : easeOutBack(clamp01((ms - at) / WHIP_MS));
      scale *= 1.05;
      tx = side * WHIP_OFFSET * W * (1 - u);
      break;
    }
    case "static":
      break;
  }
  // Never show the edge of the set. Moves whose point is travel (trackWith, whipTo) zoom in just
  // enough to cover their translation; every other move is clamped to the overscan it has.
  const ox = originXFrac * W;
  const oy = SHOT_ORIGIN_Y[shot] * H;
  if (move === "trackWith" || move === "whipTo") {
    const room = tx > 0 ? ox : W - ox;
    scale = Math.max(scale, 1 + Math.abs(tx) / Math.max(1, room) + 0.004);
  }
  tx = Math.max(-(W - ox) * (scale - 1), Math.min(ox * (scale - 1), tx));
  ty = Math.max(-(H - oy) * (scale - 1), Math.min(oy * (scale - 1), ty));
  return { scale, originX: ox, originY: oy, translateX: tx, translateY: ty };
};

/** Background parallax (-1..1) that goes with the camera at `ms`. */
export const cameraParallax = (scene: CameraScene, cam: Camera, ms: number): number => {
  const durMs = Math.max(1, (scene.endMs ?? 0) - (scene.startMs ?? 0));
  const p = easeInOutQuad(clamp01(ms / durMs));
  switch (scene.camera ?? "pushIn") {
    case "pan":
      return -1 + 2 * p;
    case "pushIn":
      return -0.35 + 0.7 * p;
    case "pullOut":
      return 0.35 - 0.7 * p;
    case "trackWith":
    case "whipTo":
      return Math.max(-1, Math.min(1, (-cam.translateX / W) * 6));
    default:
      return 0;
  }
};

/** Whip speed (0..1) at `ms`, for the streak overlay and the whoosh. */
export const whipSpeed = (scene: CameraScene, ms: number): number => {
  if (scene.camera !== "whipTo") return 0;
  const at = scene.cameraAtMs ?? 0;
  const u = (ms - at) / WHIP_MS;
  return u < 0 || u > 1 ? 0 : Math.sin(Math.PI * Math.min(1, u * 1.4));
};

export { easeOutCubic };
