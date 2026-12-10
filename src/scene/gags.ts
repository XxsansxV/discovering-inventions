/**
 * Gag catalog (REFACTOR_NOTES V6). A scene's `gag: { type, who?, prop?, atMs? }` expands into
 * ordinary staging beats (src/scene/staging.ts) plus timed SFX, so gags are linted and rendered
 * like any other action. Free-text gags (legacy scripts) expand to nothing.
 *
 * Pure: shared by the renderer, the lint and the SFX layer.
 */
import type { GagName } from "../catalog.ts";
import { PROP_META } from "../props/meta.ts";
import type { StageAction, StageScene } from "./staging.ts";

export type GagSpec = { type: GagName; who?: string; prop?: string | number; atMs?: number };
export type GagSfx = { atMs: number; file: string; volume: number };

export const GAG_LABELS: Record<GagName, string> = {
  doubleTake: "looks, looks away, snaps back surprised",
  slowTurnToCamera: "slowly turns to the camera and holds",
  propMalfunction: "the prop shudders and fails",
  squintSuspicious: "squints and leans in at the prop",
  bumpyRide: "rider and vehicle rattle (the one allowed vibration)",
  wrongTool: "works with the prop, it fails, slump",
  faceplantRecover: "falls flat, gets back up",
};

const SFX = {
  pop: "music/sfx-pop.wav",
  popSoft: "music/sfx-pop-soft.wav",
  thud: "music/sfx-thud.wav",
  tick: "music/sfx-tick.wav",
  scrape: "music/sfx-scrape.wav",
  whoosh: "music/sfx-whoosh.wav",
} as const;

type SceneWithGag = StageScene & { gag?: unknown };

export const catalogGag = (gag: unknown): GagSpec | undefined =>
  gag && typeof gag === "object" && "type" in gag ? (gag as GagSpec) : undefined;

/** Beats + SFX for a scene's catalog gag (empty when there is none). */
export const expandGag = (scene: SceneWithGag): { actions: StageAction[]; sfx: GagSfx[] } => {
  const gag = catalogGag(scene.gag);
  if (!gag) return { actions: [], sfx: [] };
  const chars = scene.characters ?? [];
  const props = scene.props ?? [];
  const dur = Math.max(1000, (scene.endMs ?? 4000) - (scene.startMs ?? 0));
  const t = Math.round(gag.atMs ?? dur * 0.35);
  const who =
    gag.who ??
    chars.find((c) => c.rides !== undefined)?.id ??
    (scene.speaker && chars.some((c) => c.id === scene.speaker) ? scene.speaker : undefined) ??
    chars.find((c) => c.id === "host")?.id ??
    chars[0]?.id;
  const propIdx =
    gag.prop !== undefined
      ? typeof gag.prop === "number"
        ? gag.prop
        : props.findIndex((p) => p.name === String(gag.prop).split("#")[0])
      : props.findIndex((p) => !PROP_META[p.name as keyof typeof PROP_META]?.tether);
  const prop = propIdx >= 0 ? propIdx : undefined;
  const a: StageAction[] = [];
  const s: GagSfx[] = [];
  const at = (ms: number) => Math.min(dur - 100, Math.max(0, ms));

  switch (gag.type) {
    case "doubleTake":
      if (prop !== undefined) a.push({ atMs: at(t), do: "lookAt", who, target: `prop:${prop}` });
      a.push({ atMs: at(t + 450), do: "lookAt", who, target: "camera" });
      a.push({ atMs: at(t + 850), do: "lookAt", who, target: prop !== undefined ? `prop:${prop}` : "camera" });
      a.push({ atMs: at(t + 850), do: "pose", who, pose: "surprised", face: "surprised" });
      s.push({ atMs: at(t + 850), file: SFX.pop, volume: 0.16 });
      break;
    case "slowTurnToCamera":
      a.push({ atMs: at(t), do: "lookAt", who, target: "camera" });
      a.push({ atMs: at(t + 300), do: "pose", who, face: "worried" });
      s.push({ atMs: at(t + 300), file: SFX.tick, volume: 0.13 });
      break;
    case "propMalfunction": {
      if (prop === undefined) break;
      a.push({ atMs: at(t), do: "shake", prop, durMs: 700, amp: 7 });
      const states = PROP_META[props[prop].name as keyof typeof PROP_META]?.states;
      if (states && states.length > 1) {
        const current = (props[prop] as { state?: string }).state ?? states[0];
        const next = states.find((x) => x !== current);
        if (next) a.push({ atMs: at(t + 250), do: "state", prop, state: next });
      }
      a.push({ atMs: at(t + 400), do: "pose", who, face: "worried" });
      s.push({ atMs: at(t), file: SFX.thud, volume: 0.17 }, { atMs: at(t + 250), file: SFX.popSoft, volume: 0.12 });
      break;
    }
    case "squintSuspicious": {
      if (prop !== undefined) a.push({ atMs: at(t), do: "lookAt", who, target: `prop:${prop}` });
      a.push({ atMs: at(t), do: "pose", who, pose: "think", face: "smug" });
      const c = chars.find((x) => x.id === who);
      const p = prop !== undefined ? props[prop] : undefined;
      if (c && p) a.push({ atMs: at(t + 300), do: "walkTo", who, x: c.x + Math.sign(p.x - c.x) * 0.04, durMs: 600, pose: "think" });
      s.push({ atMs: at(t), file: SFX.tick, volume: 0.13 });
      break;
    }
    case "bumpyRide": {
      const vehicle =
        prop !== undefined && PROP_META[props[prop].name as keyof typeof PROP_META]?.rideable
          ? prop
          : props.findIndex((p) => PROP_META[p.name as keyof typeof PROP_META]?.rideable);
      const len = Math.max(400, dur - t - 150);
      a.push({ atMs: at(t), do: "shake", who, durMs: len, amp: 5 });
      if (vehicle >= 0) a.push({ atMs: at(t), do: "shake", prop: vehicle, durMs: len, amp: 4 });
      a.push({ atMs: at(t), do: "pose", who, face: "worried" });
      s.push({ atMs: at(t), file: SFX.scrape, volume: 0.13 });
      break;
    }
    case "wrongTool":
      a.push({ atMs: at(t), do: "pose", who, pose: "build" });
      a.push({ atMs: at(t + 800), do: "pose", who, pose: "fail", face: "worried" });
      if (prop !== undefined) a.push({ atMs: at(t + 800), do: "shake", prop, durMs: 320, amp: 6 });
      s.push({ atMs: at(t + 800), file: SFX.thud, volume: 0.17 });
      break;
    case "faceplantRecover":
      a.push({ atMs: at(t), do: "pose", who, pose: "fail", face: "worried" });
      a.push({ atMs: at(t + 950), do: "pose", who, pose: "idle", face: "determined" });
      s.push({ atMs: at(t), file: SFX.thud, volume: 0.18 }, { atMs: at(t + 950), file: SFX.popSoft, volume: 0.11 });
      break;
  }
  return { actions: a.filter((x) => x.who !== undefined || x.prop !== undefined), sfx: s };
};
