/**
 * Scene staging: who stands where, in which pose, holding or riding what, and which state each
 * prop is in, at any moment of a scene (REFACTOR_NOTES V3, V5, W6, W7).
 *
 * Inputs are the scene's static fields (character pose/x, `holds`, `rides`, prop `state`) plus the
 * beat timeline `actions` (scene-relative `atMs`, resolved from caption words by the converter).
 * Behaviour comes from prop capabilities in PROP_META, never from prop names.
 *
 * Pure and deterministic: the renderer, the layout lint and the layout engine all call this, so
 * what the lint measures is what gets drawn.
 */
import type { ActionKind, PoseName, PropState } from "../catalog.ts";
import { HEIGHT_FACTOR, resolveFigure, type FigureFields, type FigureLook } from "../figures.ts";
import { PROP_META, type Pt } from "../props/meta.ts";
import { GROUND_PX, H, propCenter, W } from "../layout/stage.ts";
import { expandGag } from "./gags.ts";

/* ------------------------------------------------------------------ */
/* Input shapes (structural, so script.json scenes and engine scratch  */
/* copies both fit)                                                    */
/* ------------------------------------------------------------------ */

/** What each beat does and the fields it reads (REFERENCE.md is generated from this). */
export const ACTION_LABELS: Record<ActionKind, string> = {
  pose: "`who` switches to `pose` (and optional `face`)",
  walkTo: "`who` walks to `x` (gait follows the distance, feet do not slide)",
  pickUp: "`who` takes `prop` into the hand(s) (prop must be holdable)",
  handTo: "`who` passes what it holds to `to`, along an arc",
  putDown: "`who` puts its held prop on the ground",
  ride: "`who` hops onto `prop` (rideable), then travels to `toX` with turning wheels",
  state: "`prop` changes to `state` (one of the prop's states)",
  move: "`prop` moves to `x`/`y` over `durMs` (a plane flies)",
  lookAt: "`who` looks at `target`: \"camera\", a character id or \"prop:<ref>\"",
  shake: "`who` or `prop` shakes for `durMs` at `amp` px",
};

export type StageAction = {
  atMs: number;
  do: "pose" | "walkTo" | "pickUp" | "handTo" | "putDown" | "ride" | "state" | "move" | "lookAt" | "shake";
  /** lookAt: "camera", a character id, or "prop:<ref>". */
  target?: string;
  /** shake amplitude in px. */
  amp?: number;
  who?: string;
  to?: string;
  prop?: string | number;
  pose?: PoseName;
  face?: string;
  state?: PropState;
  x?: number;
  y?: number;
  toX?: number;
  durMs?: number;
};

export type StageCharacter = FigureFields & {
  id: string;
  x: number;
  y?: number;
  scale?: number;
  flip?: boolean;
  pose?: PoseName;
  fromPose?: PoseName;
  face?: string;
  faceless?: boolean;
  holds?: string | number;
  rides?: string | number;
};

export type StageProp = {
  name: string;
  x: number;
  y: number;
  size?: number;
  placement?: "grounded" | "floating" | "held";
  state?: PropState;
  flip?: boolean;
  hero?: boolean;
};

export type StageScene = {
  id?: string;
  startMs?: number;
  endMs?: number;
  speaker?: string;
  characters?: StageCharacter[];
  props?: StageProp[];
  actions?: StageAction[];
  /** Catalog gag (src/scene/gags.ts) expands into extra actions. */
  gag?: unknown;
};

/* ------------------------------------------------------------------ */
/* Output shapes                                                       */
/* ------------------------------------------------------------------ */

export type CharacterStage = {
  id: string;
  look: FigureLook;
  x: number;
  y: number;
  /** Scale including the figure's height variant. */
  scale: number;
  flip: boolean;
  pose: PoseName;
  fromPose: PoseName;
  /** Scene-local ms when the current pose started (0 = scene entry). */
  poseStartMs: number;
  face?: string;
  /** Horizontal distance walked so far (px), drives the gait so feet don't slide. */
  gaitPx?: number;
  /** Props currently held (indices into scene.props). */
  holding: number[];
  riding?: number;
  /** IK targets in world px when riding (hands on the bar, feet on pedals/ground). */
  handTarget?: Pt;
  footTargets?: { near: Pt; far: Pt };
  /** Where the eyes go: the camera, or a world-px point (overrides automatic gaze). */
  lookAt?: "camera" | Pt;
  lookStartMs?: number;
  /** Gag vibration offset in px. */
  shake?: Pt;
};

export type PropStage = {
  index: number;
  x: number;
  y: number;
  placement?: "grounded" | "floating" | "held";
  flip: boolean;
  state?: PropState;
  fromState?: PropState;
  /** Scene-local ms when the current state started (undefined = settled from the start). */
  stateStartMs?: number;
  /** Signed distance travelled (px), drives wheel spin / pedals. */
  travelPx: number;
  holder?: string;
  /** During a hand-over: previous holder and progress 0..1. */
  handoff?: { from: string; t: number };
  rider?: string;
  /** Gag vibration offset in px. */
  shake?: Pt;
};

/* ------------------------------------------------------------------ */
/* Tunables                                                            */
/* ------------------------------------------------------------------ */

const RIG_SCALE = 1.14;
const PELVIS_Y = -188;
/** Rig units per full walk cycle (two steps), matching the walk pose's leg swing. */
export const STRIDE_UNITS = 260;
const WALK_PX_PER_S = 480;
const RIDE_PX_PER_S = 520;
const MOVE_MS = 1200;
export const HANDOFF_MS = 450;
/** Hop from standing onto the saddle; the vehicle starts moving once mounted. */
export const MOUNT_MS = 420;

const smooth = (u: number) => {
  const c = Math.max(0, Math.min(1, u));
  return c * c * (3 - 2 * c);
};

/** Ease for locomotion: gentle start/stop but mostly constant speed (keeps the gait honest). */
const travelEase = (u: number) => {
  const c = Math.max(0, Math.min(1, u));
  const k = 0.18;
  if (c < k) return (c * c) / (2 * k * (1 - k));
  if (c > 1 - k) return 1 - ((1 - c) * (1 - c)) / (2 * k * (1 - k));
  return (c - k / 2) / (1 - k);
};

/* ------------------------------------------------------------------ */
/* Resolution                                                          */
/* ------------------------------------------------------------------ */

export const findProp = (props: readonly StageProp[], ref: string | number | undefined): number => {
  if (ref === undefined) return -1;
  if (typeof ref === "number") return ref >= 0 && ref < props.length ? ref : -1;
  const [name, nth] = ref.split("#");
  let seen = 0;
  const want = nth ? Number(nth) : 1;
  for (let i = 0; i < props.length; i++) {
    if (props[i].name === name && ++seen === want) return i;
  }
  return -1;
};

/** Who gets the mouth pulse: the declared speaker, else the host, else the first face. */
export const pickSpeaker = (scene: StageScene): string | undefined => {
  const chars = scene.characters ?? [];
  if (scene.speaker && chars.some((c) => c.id === scene.speaker)) return scene.speaker;
  return (chars.find((c) => c.id === "host") ?? chars.find((c) => !c.faceless) ?? chars[0])?.id;
};

/** Pose a holder adopts automatically when they would otherwise stand idle. */
const holdPose = (pose: PoseName, propName: string | undefined): PoseName => {
  const h = propName ? PROP_META[propName as keyof typeof PROP_META]?.holdable : undefined;
  if (!h) return pose;
  if (pose === "idle" || pose === "hold" || pose === "carry") return h.hands === 2 ? "carry" : "hold";
  return pose;
};

const walkMs = (fromX: number, toX: number, scale: number) =>
  Math.max(500, (Math.abs(toX - fromX) * W) / (WALK_PX_PER_S * scale) * 1000);

export type Staging = {
  speaker?: string;
  characterAt: (index: number, ms: number) => CharacterStage;
  propAt: (index: number, ms: number) => PropStage;
  /** Indices of tether props and the pullable prop + puller they connect. */
  tether?: { rope: number; target: number; puller: string };
};

export const stageScene = (scene: StageScene): Staging => {
  const chars = scene.characters ?? [];
  const props = scene.props ?? [];
  const actions = [...(scene.actions ?? []), ...expandGag(scene).actions].sort((a, b) => a.atMs - b.atMs);
  const shakeAt = (match: (a: StageAction) => boolean, ms: number): Pt | undefined => {
    let x = 0;
    let y = 0;
    for (const a of actions) {
      if (a.do !== "shake" || !match(a)) continue;
      const dur = a.durMs ?? 600;
      const u = (ms - a.atMs) / dur;
      if (u < 0 || u > 1) continue;
      const env = Math.min(1, u * 6, (1 - u) * 6);
      const amp = a.amp ?? 5;
      const s = ms / 1000;
      x += amp * 0.35 * Math.sin(2 * Math.PI * 6.3 * s) * env;
      y += amp * Math.sin(2 * Math.PI * 9 * s) * env;
    }
    return x || y ? { x, y } : undefined;
  };
  const meta = (i: number) => PROP_META[props[i]?.name as keyof typeof PROP_META];
  const looks = chars.map((c) => resolveFigure(c));
  const scales = chars.map((c, i) => (c.scale ?? 1) * HEIGHT_FACTOR[looks[i].height]);
  const charIndex = (id: string | undefined) => chars.findIndex((c) => c.id === id);

  /* ---- static ownership ---- */
  const initialHolder: Array<string | undefined> = props.map(() => undefined);
  const initialRider: Array<string | undefined> = props.map(() => undefined);
  chars.forEach((c) => {
    const h = findProp(props, c.holds);
    if (h >= 0) initialHolder[h] = c.id;
    const r = findProp(props, c.rides);
    if (r >= 0 && meta(r)?.rideable) initialRider[r] = c.id;
  });

  // Tether: a rope connects the first puller (carry/pull pose, lead first) to the nearest pullable prop.
  const ropeIdx = props.findIndex((_, i) => meta(i)?.tether);
  let tether: Staging["tether"];
  if (ropeIdx >= 0) {
    const speaker = pickSpeaker(scene);
    const pullers = chars
      .filter((c) => c.pose === "carry" || c.pose === "pull")
      .sort((a, b) => Number(b.id === speaker) - Number(a.id === speaker));
    const puller = pullers[0];
    if (puller) {
      let best = -1;
      props.forEach((p, i) => {
        if (meta(i)?.pullable && (best < 0 || Math.abs(p.x - puller.x) < Math.abs(props[best].x - puller.x))) best = i;
      });
      if (best >= 0) tether = { rope: ropeIdx, target: best, puller: puller.id };
    }
  }

  // Legacy auto-carry: a carrying character (no tether) grips a `held` / autoCarry prop.
  if (!tether && !initialHolder.some(Boolean) && !actions.some((a) => a.do === "pickUp")) {
    const speaker = pickSpeaker(scene);
    const carriers = chars
      .filter((c) => c.pose === "carry")
      .sort((a, b) => Number(b.id === speaker) - Number(a.id === speaker));
    if (carriers[0]) {
      const idx = props.findIndex((p, i) => p.placement === "held" || meta(i)?.holdable?.autoCarry);
      if (idx >= 0) initialHolder[idx] = carriers[0].id;
    }
  }

  /* ---- prop timeline ---- */
  const propAt = (index: number, ms: number): PropStage => {
    const p = props[index];
    const m = meta(index);
    const st: PropStage = {
      index,
      x: p.x,
      y: p.y,
      placement: p.placement,
      flip: Boolean(p.flip),
      state: p.state ?? m?.states?.[0],
      travelPx: 0,
      holder: initialHolder[index],
      rider: initialRider[index],
    };
    for (const a of actions) {
      if (a.atMs > ms) break;
      const targets = findProp(props, a.prop) === index;
      if (a.do === "state" && targets && a.state) {
        st.fromState = st.state;
        st.state = a.state;
        st.stateStartMs = a.atMs;
      } else if (a.do === "move" && targets) {
        const dur = a.durMs ?? MOVE_MS;
        const u = travelEase((ms - a.atMs) / dur);
        const x0 = st.x;
        const tx = a.x ?? st.x;
        const ty = a.y ?? st.y;
        st.x = x0 + (tx - x0) * u;
        st.y = st.y + (ty - st.y) * u;
        st.travelPx += (st.x - x0) * W;
      } else if (a.do === "ride" && targets && m?.rideable) {
        st.rider = a.who;
        if (a.toX !== undefined) {
          const ci = charIndex(a.who);
          const dur = a.durMs ?? Math.max(600, (Math.abs(a.toX - st.x) * W) / (RIDE_PX_PER_S * (scales[ci] ?? 1)) * 1000);
          const start = a.atMs + (initialRider[index] === a.who ? 0 : MOUNT_MS);
          const x0 = st.x;
          st.x = x0 + (a.toX - x0) * travelEase((ms - start) / dur);
          st.travelPx += (st.x - x0) * W;
          if (a.toX < x0) st.flip = true;
          else if (a.toX > x0) st.flip = false;
        }
      } else if (a.do === "pickUp" && targets) {
        st.holder = a.who;
        st.handoff = undefined;
      } else if (a.do === "handTo" && st.holder && st.holder === a.who && a.to) {
        st.handoff = { from: st.holder, t: smooth((ms - a.atMs) / HANDOFF_MS) };
        st.holder = a.to;
      } else if (a.do === "putDown" && st.holder && st.holder === a.who) {
        const ci = charIndex(a.who);
        const c = ci >= 0 ? characterAt(ci, a.atMs - 1) : undefined; // just before, so this action is excluded
        st.holder = undefined;
        st.handoff = undefined;
        st.placement = "grounded";
        st.x = a.x ?? (c ? c.x + (c.flip ? -0.13 : 0.13) * c.scale : st.x);
      }
      if (st.handoff && st.handoff.t >= 1) st.handoff = undefined;
    }
    st.shake = shakeAt((a) => a.prop !== undefined && findProp(props, a.prop) === index, ms);
    return st;
  };

  /* ---- character timeline ---- */
  const characterAt = (index: number, ms: number): CharacterStage => {
    const c = chars[index];
    const scale = scales[index];
    let pose: PoseName = c.pose ?? "idle";
    let fromPose: PoseName = c.fromPose ?? "idle";
    let poseStartMs = 0;
    let face = c.face;
    let x = c.x;
    let flip = Boolean(c.flip);
    let gaitPx: number | undefined;
    let lookTarget: string | undefined;
    let lookStartMs = 0;

    for (const a of actions) {
      if (a.atMs > ms) break;
      const isActor = a.who === c.id;
      const isReceiver = a.do === "handTo" && a.to === c.id;
      if (!isActor && !isReceiver) continue;
      if (isReceiver) {
        fromPose = pose;
        poseStartMs = a.atMs;
      } else if (a.do === "pose") {
        fromPose = pose;
        pose = a.pose ?? pose;
        face = a.face ?? face;
        poseStartMs = a.atMs;
      } else if (a.do === "walkTo" && a.x !== undefined) {
        const dur = a.durMs ?? walkMs(x, a.x, scale);
        const u = (ms - a.atMs) / dur;
        const x0 = x;
        if (u < 1) {
          x = x0 + (a.x - x0) * travelEase(u);
          flip = a.x < x0;
          gaitPx = Math.abs(x - x0) * W;
          fromPose = pose;
          pose = "walk";
          poseStartMs = a.atMs;
        } else {
          // `pose` still holds the pre-walk pose here: settle back into it (or the requested one).
          x = a.x;
          flip = Boolean(c.flip);
          fromPose = "walk";
          pose = a.pose ?? pose;
          poseStartMs = a.atMs + dur;
        }
      } else if (a.do === "pickUp") {
        fromPose = pose;
        poseStartMs = a.atMs;
      } else if (a.do === "handTo" || a.do === "putDown") {
        fromPose = pose === "idle" ? "hold" : pose;
        pose = pose === "hold" || pose === "carry" ? "idle" : pose;
        poseStartMs = a.atMs;
      } else if (a.do === "ride") {
        fromPose = pose;
        pose = "ride";
        poseStartMs = a.atMs;
      } else if (a.do === "lookAt") {
        lookTarget = a.target;
        lookStartMs = a.atMs;
      }
    }

    const st: CharacterStage = {
      id: c.id,
      look: looks[index],
      x,
      y: c.y ?? GROUND_PX / H,
      scale,
      flip,
      pose,
      fromPose,
      poseStartMs,
      face,
      gaitPx,
      holding: [],
    };

    // Holding (auto pose upgrade when idle).
    for (let i = 0; i < props.length; i++) {
      const ps = propAt(i, ms);
      if (ps.holder === c.id) st.holding.push(i);
      if (ps.rider === c.id) st.riding = i;
    }
    if (st.holding.length && pose !== "walk") st.pose = holdPose(st.pose, props[st.holding[0]].name);
    if (tether && tether.puller === c.id && st.pose === "carry") st.pose = "pull";

    st.shake = shakeAt((a) => a.who === c.id, ms);
    if (lookTarget) st.lookStartMs = lookStartMs;
    if (lookTarget === "camera") st.lookAt = "camera";
    else if (lookTarget?.startsWith("prop:")) {
      const ref = lookTarget.slice(5);
      const pi = findProp(props, /^\d+$/.test(ref) ? Number(ref) : ref);
      if (pi >= 0) {
        const ps = propAt(pi, ms);
        const box = propCenter({ ...props[pi], x: ps.x, y: ps.y, placement: ps.placement });
        st.lookAt = { x: box.centerX, y: box.centerY };
      }
    } else if (lookTarget) {
      const other = chars.find((o) => o.id === lookTarget);
      if (other) st.lookAt = { x: other.x * W, y: ((other.y ?? GROUND_PX / H) - 0.24 * (other.scale ?? 1)) * H };
    }

    // Riding: pelvis on the saddle, hands on the bar, feet on pedals or kicking the ground.
    if (st.riding !== undefined) {
      const ps = propAt(st.riding, ms);
      const rm = meta(st.riding)?.rideable;
      if (rm) {
        const box = propCenter({ ...props[st.riding], x: ps.x, y: ps.y, placement: ps.placement });
        const size = box.displaySize;
        const dirX = ps.flip ? -1 : 1;
        const toWorld = (pt: Pt) => ({ x: box.centerX + dirX * (pt.x - 0.5) * size, y: box.centerY + (pt.y - 0.5) * size });
        const seat = toWorld(rm.seat);
        const s = RIG_SCALE * scale;
        st.pose = "ride";
        st.flip = ps.flip;
        st.x = seat.x / W;
        st.y = (seat.y - PELVIS_Y * s) / H;
        st.handTarget = toWorld(rm.bar);
        // Mounting: hop from where they stood onto the saddle.
        const mount = [...actions].reverse().find((a) => a.do === "ride" && a.who === c.id && a.atMs <= ms);
        if (mount && initialRider[st.riding] !== c.id && ms - mount.atMs < MOUNT_MS) {
          const u = smooth((ms - mount.atMs) / MOUNT_MS);
          const standY = c.y ?? GROUND_PX / H;
          st.x = x + (st.x - x) * u;
          st.y = standY + (st.y - standY) * u - (Math.sin(Math.PI * u) * 60) / H;
        }
        const wheelRpx = rm.wheelR * size;
        const forwardPx = ps.travelPx * dirX;
        const wheelAngle = forwardPx / wheelRpx;
        if (rm.crank) {
          const centre = toWorld(rm.crank);
          const r = rm.crank.r * size;
          const crankAngle = wheelAngle * 0.5;
          st.footTargets = {
            near: { x: centre.x + dirX * Math.cos(crankAngle) * r, y: centre.y + Math.sin(crankAngle) * r },
            far: { x: centre.x - dirX * Math.cos(crankAngle) * r, y: centre.y - Math.sin(crankAngle) * r },
          };
        } else {
          // Laufmaschine: push off the ground, alternating feet while moving.
          const stride = 70 * s;
          const phase = forwardPx / (stride * 2);
          const kick = (off: number) => {
            const u = (((phase + off) % 1) + 1) % 1;
            const moving = Math.abs(forwardPx) > 1;
            const along = moving ? (u < 0.5 ? 0.5 - u * 2 : -0.5 + (u - 0.5) * 2) : off === 0 ? 0.25 : -0.25;
            const lift = moving && u >= 0.5 ? Math.sin((u - 0.5) * 2 * Math.PI) * 26 * s : 0;
            return { x: seat.x + dirX * along * stride, y: GROUND_PX - lift };
          };
          st.footTargets = { near: kick(0), far: kick(0.5) };
        }
      }
    }
    return st;
  };
  return { speaker: pickSpeaker(scene), characterAt, propAt, tether };
};

/** Total walk/ride/move duration of an action (for lint sampling at the end of motions). */
export const actionEndMs = (scene: StageScene, a: StageAction): number => {
  if (a.durMs !== undefined) return a.atMs + a.durMs;
  if (a.do === "move") return a.atMs + MOVE_MS;
  if (a.do === "walkTo" || a.do === "ride") {
    const st = stageScene({ ...scene, actions: (scene.actions ?? []).filter((b) => b.atMs < a.atMs) });
    const ci = (scene.characters ?? []).findIndex((c) => c.id === a.who);
    if (ci < 0) return a.atMs;
    const c = st.characterAt(ci, a.atMs);
    if (a.do === "walkTo" && a.x !== undefined) return a.atMs + walkMs(c.x, a.x, c.scale);
    const pi = findProp(scene.props ?? [], a.prop);
    if (pi >= 0 && a.toX !== undefined) {
      const p = st.propAt(pi, a.atMs);
      return a.atMs + Math.max(600, (Math.abs(a.toX - p.x) * W) / (RIDE_PX_PER_S * c.scale) * 1000);
    }
  }
  return a.atMs;
};
