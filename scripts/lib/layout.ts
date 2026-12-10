/**
 * Layout engine: turns a scene's cast/props/images/callouts into coordinates.
 *
 * 1. Seed positions from the batch heuristics (REFACTOR_NOTES Appendix A, retuned for the
 *    upper caption band).
 * 2. Refine by coordinate descent: each element tries a fixed candidate set and keeps the one
 *    with the lowest cost = 10 × lint overlap px (src/layout/lint.ts, same geometry the renderer
 *    uses) + distance from its preferred spot. Deterministic: same scene in, same layout out.
 * 3. If a zoomed shot still collides, try the next wider shot.
 */
import { lintScene } from "../../src/layout/lint.ts";
import { PROP_META } from "../../src/props/meta.ts";
import { propAspect, propSizeForExtent, propTargetExtent } from "../../src/props/sizing.ts";
import { H, HUD, W, calloutLabelSize, poseExtent, propCenter, propPlacement } from "../../src/layout/stage.ts";
import { pickSpeaker, stageScene } from "../../src/scene/staging.ts";

type Obj = any; // eslint-disable-line @typescript-eslint/no-explicit-any

/** Camera moves that travel far enough to need their own collision check (V13). */
const MOVING_CAMERAS = new Set(["tiltUp", "trackWith", "snapZoom", "whipTo"]);
/** Wide, flat art (aircraft, bicycles) reads by its width and keeps more of its size (W18). */
const isWide = (p: Obj) => propAspect(p.name) >= 1.5;
/** Diagram heroes never shrink to accent size. */
const isDiagram = (p: Obj) => Boolean(PROP_META[p.name as keyof typeof PROP_META]?.diagramHalo);
/** Raw size whose drawn art spans `px` on screen (measured bounds, W18). */
const ext = (p: Obj, px: number) => propSizeForExtent(p.name, px);

const r3 = (x: number) => Math.round(x * 1000) / 1000;
const OVERLAP_WEIGHT = 10;

/* ---------------------------- seeding ---------------------------- */

const seedCharacters = (chars: Obj[], groundedPresent: boolean) => {
  const n = chars.length;
  let xs: number[];
  let scale: number;
  if (n === 1) [xs, scale] = [[0.3], 1.0];
  else if (n === 2) [xs, scale] = [groundedPresent ? [0.18, 0.7] : [0.22, 0.68], 0.95];
  else [xs, scale] = [[0.16, 0.42, 0.66].slice(0, n), 0.88];
  chars.forEach((c, i) => {
    if (i >= xs.length) return;
    c.x = xs[i];
    c.scale = scale;
    delete c.y;
  });
  if (n >= 2) chars[n - 1].flip = true;
  for (const c of chars.slice(1)) if (c.pose === "fail") c.x = Math.min(c.x, 0.5);
};

const seedProps = (props: Obj[], nChars: number, zoom: boolean) => {
  const groundedPresent = props.some((p) => propPlacement(p) === "grounded");
  props.forEach((p, i) => {
    const place = propPlacement(p);
    // Size from real-world size and measured art (W18); the first prop leads, the rest are 0.8.
    const secondary = i > 0 || (place === "floating" && groundedPresent);
    const size = ext(p, propTargetExtent(p.name, place, secondary));
    if (place === "grounded") {
      Object.assign(p, { size, x: nChars === 1 ? (zoom ? 0.6 : 0.62) : 0.45, y: 0.56 });
    } else if (place === "held") {
      Object.assign(p, { size, x: 0.4, y: 0.55 });
    } else if (groundedPresent) {
      Object.assign(p, { x: nChars === 1 ? 0.68 : 0.45, y: 0.5, size });
    } else if (nChars === 1) {
      Object.assign(p, { x: 0.62, y: 0.54, size });
    } else if (nChars === 2) {
      Object.assign(p, { x: 0.45, y: 0.54, size });
    } else {
      Object.assign(p, { x: 0.42, y: 0.5, size });
    }
    if (zoom) p.x = Math.min(p.x, 0.62);
    if (p.enter === undefined) p.enter = "popIn";
    p.delay = 4 + 4 * i;
  });
  const floats = props.filter((p) => propPlacement(p) === "floating");
  if (floats.length >= 2 && !groundedPresent) {
    Object.assign(floats[0], nChars === 1 ? { x: 0.56, y: 0.56 } : { x: 0.44, y: 0.56 });
    Object.assign(floats[1], nChars === 1 ? { x: 0.66, y: 0.46 } : { x: 0.56, y: 0.46 });
  }
};

/* ---------------------------- compositions ---------------------------- */

/** Compositions that are their own framing: no extra zoom on top. */
const FRAMED = new Set([
  "heroObjectCloseup", "characterCloseup", "overTheShoulder", "hook", "loopEnd",
  "diagramBoard", "archivalReveal", "splitCompare", "wideEstablishing",
]);

/**
 * Ropes that staging connects to a puller in the scene being laid out. A rope nobody pulls is an
 * ordinary prop (e.g. hemp fibre on a papermaker's bench) and is placed like one.
 */
let activeTethers = new Set<string>();
const isTether = (p: Obj) => activeTethers.has(p.name);

/** Ground `y` that puts a (scaled) character's head top at `topFrac` of the frame. */
const yForHeadTop = (c: Obj, scale: number, topFrac: number) => {
  const e = poseExtent(c.pose ?? "idle", true);
  return r3((topFrac * H - e.y0 * 1.14 * scale) / H);
};

const placeSmall = (chars: Obj[], xs: number[], scale: number) =>
  chars.forEach((c, i) => {
    Object.assign(c, { x: xs[Math.min(i, xs.length - 1)] + (i >= xs.length ? 0.06 * (i - xs.length + 1) : 0), scale });
    delete c.y;
  });

/** Make `p` the composition's hero with its art spanning `px` on screen. */
const setHero = (p: Obj | undefined, px: number, x: number, y: number) => {
  if (!p) return;
  Object.assign(p, { hero: true, size: ext(p, px), x, y });
};

/**
 * Seed a named composition. Returns false when the scene lacks what it needs, so the
 * generic seed is used instead.
 */
const seedComposition = (sc: Obj): boolean => {
  const comp: string | undefined = sc.composition;
  const chars: Obj[] = sc.characters ?? [];
  const props: Obj[] = (sc.props ?? []).filter((p: Obj) => !isTether(p));
  const hero = props[0];
  const rest = props.slice(1);
  const speakerId = pickSpeaker(sc);
  const speaker = chars.find((c) => c.id === speakerId) ?? chars[0];
  const others = chars.filter((c) => c !== speaker);
  const dur = (sc.endMs ?? 0) - (sc.startMs ?? 0);
  props.forEach((p, i) => {
    if (p.enter === undefined) p.enter = "popIn";
    p.delay = 4 + 4 * i;
    delete p.hero;
  });
  const smallProps = (xs: number[], y: number, px: number) =>
    rest.forEach((p, i) => Object.assign(p, { x: xs[i % xs.length], y, size: ext(p, px) }));

  switch (comp) {
    case "heroObjectCloseup":
      if (!hero) return false;
      setHero(hero, 440, 0.52, 0.55);
      if (speaker) placeSmall([speaker], [0.12], 0.6);
      placeSmall(others, [0.76], 0.56);
      others.forEach((c) => (c.flip = true));
      smallProps([0.76, 0.2], 0.45, 150);
      return true;
    case "characterCloseup": {
      if (!speaker) return false;
      // Waist/knee crop (V2): the frame's bottom edge cuts the legs on purpose.
      const scale = 2.15;
      Object.assign(speaker, { x: 0.4, scale, y: yForHeadTop(speaker, scale, HUD.stageTop + 0.025), flip: false });
      placeSmall(others, [0.76], 0.6);
      others.forEach((c) => (c.flip = true));
      props.forEach((p, i) => Object.assign(p, { x: 0.74, y: 0.47 + 0.1 * i, size: ext(p, 170), placement: "floating" }));
      return true;
    }
    case "overTheShoulder": {
      if (chars.length < 2 || !speaker) return false;
      const fg = others[0];
      const scale = 1.65;
      Object.assign(fg, { x: 0.06, scale, y: yForHeadTop(fg, scale, HUD.stageTop + 0.05), flip: false, faceless: true });
      Object.assign(speaker, { x: 0.64, scale: 0.8, flip: true });
      delete speaker.y;
      placeSmall(others.slice(1), [0.78], 0.6);
      props.forEach((p, i) => {
        Object.assign(p, { x: 0.44, y: 0.5 + 0.08 * i, size: ext(p, i === 0 ? 220 : 170) });
        if (p.placement === "grounded") p.placement = "floating";
      });
      return true;
    }
    case "wideEstablishing":
      placeSmall(chars, chars.map((_, i) => 0.28 + 0.18 * i), 0.52);
      if (chars.length >= 2) chars[chars.length - 1].flip = true;
      // Establishing: true scale at a distance (characters at 0.52).
      props.forEach((p, i) => Object.assign(p, { x: 0.62 - 0.14 * i, y: 0.56, size: ext(p, Math.max(130, propTargetExtent(p.name, propPlacement(p), i > 0) * 0.6)) }));
      return true;
    case "splitCompare":
      if (props.length < 2) return false;
      Object.assign(props[0], { x: 0.235, y: 0.56, size: ext(props[0], 250) });
      Object.assign(props[1], { x: 0.645, y: 0.56, size: ext(props[1], 250) });
      props.slice(2).forEach((p) => Object.assign(p, { x: 0.645, y: 0.46, size: ext(p, 120) }));
      if (speaker) placeSmall([speaker], [0.44], 0.6);
      placeSmall(others, [0.16, 0.72], 0.55);
      return true;
    case "diagramBoard":
      if (!hero) return false;
      setHero(hero, 360, 0.53, 0.555);
      hero.placement = "floating";
      if (speaker) placeSmall([speaker], [0.11], 0.62);
      placeSmall(others, [0.25], 0.55);
      smallProps([0.72], 0.47, 130);
      return true;
    case "archivalReveal":
      if (!(sc.images ?? []).length) return false;
      for (const img of sc.images) {
        if (img.x !== undefined) continue;
        Object.assign(img, { x: 0.43, y: 0.53, width: 640, rotation: -1.5 });
      }
      sc.camera = "static"; // the photo itself drifts (Ken Burns)
      if (speaker) placeSmall([speaker], [0.13], 0.6);
      placeSmall(others, others.length > 1 ? [0.73, 0.82] : [0.8], others.length > 1 ? 0.42 : 0.5);
      others.forEach((c) => (c.flip = true));
      props.forEach((p, i) => Object.assign(p, { x: 0.76, y: 0.47 + 0.08 * i, size: ext(p, 130) }));
      return true;
    case "walkAndTalk": {
      if (!speaker) return false;
      placeSmall([speaker], [0.2], 0.95);
      placeSmall(others, [0.72], 0.9);
      others.forEach((c) => (c.flip = true));
      props.forEach((p, i) => Object.assign(p, { x: 0.46 + 0.1 * i, y: 0.5, size: ext(p, i === 0 ? 200 : 160) }));
      const walks = (sc.actions ?? []).some((a: Obj) => a.do === "walkTo" && a.who === speaker.id);
      if (!walks && dur > 1600) {
        sc.actions = [
          { atMs: 250, do: "walkTo", who: speaker.id, x: others.length ? 0.48 : 0.58, durMs: Math.max(900, dur - 900) },
          ...(sc.actions ?? []),
        ];
      }
      return true;
    }
    case "hook":
    case "loopEnd": {
      if (!hero || !speaker) return false;
      setHero(hero, 440, 0.6, 0.54);
      // V14 loop: the hero is already on screen at frame 0 (and at the end) so the cut back is seamless.
      hero.enter = "none";
      hero.delay = 0;
      const scale = 1.4;
      Object.assign(speaker, { x: 0.16, scale, y: yForHeadTop(speaker, scale, HUD.stageTop + 0.07), flip: false });
      placeSmall(others, [0.78], 0.55);
      smallProps([0.78], 0.45, 150);
      return true;
    }
    default:
      return false; // presenter / twoShot / crowd / timelineStrip use the generic seed
  }
};

/** Callout arrow target: the hero prop's upper body, in world fractions. */
const calloutTarget = (sc: Obj, k: number, count: number) => {
  const hero = (sc.props ?? []).find((p: Obj) => !isTether(p));
  let tx = 0.5;
  let ty = 0.55;
  if (hero) {
    const { centerX, centerY, displaySize } = propCenter(hero);
    tx = centerX / W;
    ty = (centerY - displaySize * 0.18) / H;
  }
  return { targetX: r3(tx + (count === 1 ? 0 : k === 0 ? -0.03 : 0.03)), targetY: r3(ty + 0.06 * k) };
};

/* ---------------------------- refinement ---------------------------- */

type Candidate = () => void;

const range = (center: number, steps: number[]) => steps.map((d) => r3(center + d));

/** Try each candidate, keep the cheapest; returns the chosen cost. */
const pick = (apply: Candidate[], restore: () => void, cost: () => number): number => {
  let best = Infinity;
  let bestIdx = 0;
  apply.forEach((candidate, i) => {
    restore();
    candidate();
    const c = cost();
    if (c < best - 1e-6) {
      best = c;
      bestIdx = i;
    }
  });
  restore();
  apply[bestIdx]();
  return best;
};

const overlapCost = (sc: Obj) => lintScene(sc as never).reduce((s, i) => s + i.px, 0) * OVERLAP_WEIGHT;

const refine = (sc: Obj, pinnedImages: ReadonlySet<number>, propsFirst = false) => {
  const chars: Obj[] = sc.characters ?? [];
  const props: Obj[] = (sc.props ?? []).filter((p: Obj) => !isTether(p));
  const images: Obj[] = (sc.images ?? []).filter((_: Obj, i: number) => !pinnedImages.has(i));
  const callouts: Obj[] = sc.callouts ?? [];
  const pref = new Map<Obj, Obj>();
  for (const o of [...chars, ...props, ...images, ...callouts]) pref.set(o, { ...o });

  const deviation = () => {
    let d = 0;
    for (const [o, p] of pref) {
      for (const k of ["x", "y", "labelX", "labelY"]) {
        if (typeof o[k] === "number" && typeof p[k] === "number") d += Math.abs(o[k] - p[k]) * (k.endsWith("X") || k === "x" ? W : H) * 0.1;
      }
      if (typeof o.size === "number" && typeof p.size === "number") d += Math.max(0, p.size - o.size) * 0.4;
      if (typeof o.width === "number" && typeof p.width === "number") d += Math.max(0, p.width - o.width) * 0.2;
      // Shrinking a person reads as a height change next to the others: dearer than shrinking a prop.
      if (typeof o.scale === "number" && typeof p.scale === "number") d += Math.max(0, p.scale - o.scale) * 1000;
    }
    return d;
  };
  const cost = () => overlapCost(sc) + deviation();

  const snapshot = (o: Obj) => {
    const saved = { ...o };
    return () => {
      for (const k of Object.keys(o)) delete o[k];
      Object.assign(o, saved);
    };
  };

  for (let pass = 0; pass < 3; pass++) {
    const refineProps = () => {
      // Props: position + size.
    for (const p of props) {
      const place = propPlacement(p);
      const base = pref.get(p)!;
      const xs = range(base.x, [0, -0.04, 0.04, -0.08, 0.08, -0.12, 0.12]).filter((x) => (x >= 0.12 && x <= 0.74) || x === base.x);
      const ys = place === "grounded" ? [base.y] : range(base.y, [0, 0.03, 0.06, 0.09, -0.03, 0.12]).filter((y) => y >= HUD.stageTop && y <= 0.7);
      // Wide art starts big (W18) and may give some of it back before a person has to shrink.
      const minSize = p.hero ? 0.7 : isDiagram(p) ? 0.85 : isWide(p) ? 0.72 : 0.65;
      const sizes = [1, 0.93, 0.86, 0.8, 0.72, 0.65, 0.6].filter((f) => f >= minSize).map((f) => Math.round(base.size * f));
      const candidates: Candidate[] = [];
      for (const size of sizes) for (const y of ys) for (const x of xs) candidates.push(() => Object.assign(p, { x, y, size }));
      pick(candidates, snapshot(p), cost);
    }
    };
    const refineChars = () => {
    // Characters: slide sideways, shrink a little only when the stage is crowded.
    chars.forEach((c, i) => {
      if (i === 0 && chars.length === 1 && overlapCost(sc) === 0) return;
      const base = pref.get(c)!;
      const xs = range(base.x, [0, -0.03, 0.03, -0.06, 0.06, -0.1, -0.14]).filter((x) => (x >= 0.1 && x <= 0.78) || x === base.x);
      const scales = [1, 0.92, 0.84, 0.76].map((f) => r3(base.scale * f));
      const candidates: Candidate[] = [];
      for (const scale of scales) for (const x of xs) candidates.push(() => Object.assign(c, { x, scale }));
      pick(candidates, snapshot(c), cost);
    });
    };
    if (propsFirst) {
      refineProps();
      refineChars();
    } else {
      refineChars();
      refineProps();
    }
    // Images: position + width.
    for (const img of images) {
      const base = pref.get(img)!;
      const candidates: Candidate[] = [];
      const big = base.width >= 600;
      const widths = big ? [base.width, base.width - 60, base.width - 120, base.width - 180, base.width - 240] : [base.width, base.width - 40, base.width - 80, base.width - 120, base.width - 150];
      for (const width of widths) {
        for (const y of [base.y, 0.5, 0.54, 0.46, 0.44, 0.58, 0.42]) {
          for (const x of [base.x, 0.5, 0.56, 0.6, 0.44, 0.64, 0.38]) candidates.push(() => Object.assign(img, { x, y, width }));
        }
      }
      pick(candidates, snapshot(img), cost);
    }
    // Callout targets follow the hero prop; labels search the stage band.
    callouts.forEach((c, k) => {
      Object.assign(c, calloutTarget(sc, k, callouts.length));
      const { w, h } = calloutLabelSize(c.text);
      const candidates: Candidate[] = [];
      for (let ly = HUD.stageTop + h / 2 / H; ly <= 0.72; ly += 0.025) {
        for (let lx = 0.2; lx <= 0.66; lx += 0.04) {
          const x = r3(lx);
          const y = r3(ly);
          candidates.push(() => Object.assign(c, { labelX: x, labelY: y }));
        }
      }
      // Arrow length preference: 160–360 px from the target.
      const arrowCost = () => {
        const dx = (c.labelX - c.targetX) * W;
        const dy = (c.labelY - c.targetY) * H;
        const len = Math.hypot(dx, dy) - w / 4;
        return len < 120 ? (120 - len) * 2 : len > 360 ? (len - 360) * 0.6 : 0;
      };
      pick(candidates, snapshot(c), () => overlapCost(sc) + arrowCost());
    });
  }
  return { remaining: overlapCost(sc) / OVERLAP_WEIGHT, cost: cost() };
};

/**
 * Coordinate descent is greedy: whoever is refined first gives way. Run both orders (people first,
 * objects first) and keep the cheaper result, so a big prop and a person share the compromise (W18).
 */
const refineBest = (sc: Obj, pinnedImages: ReadonlySet<number>): number => {
  const a = structuredClone(sc);
  const ra = refine(a, pinnedImages, false);
  const b = structuredClone(sc);
  const rb = refine(b, pinnedImages, true);
  const win = rb.cost < ra.cost - 1e-6 ? b : a;
  for (const k of Object.keys(sc)) delete sc[k];
  Object.assign(sc, win);
  return (win === b ? rb : ra).remaining;
};

/* ---------------------------- entry ---------------------------- */

const WIDER: Record<string, string | undefined> = { closeup: "medium", medium: "wide" };

/**
 * Lay out one scene in place. Returns notes for anything the engine changed beyond positions
 * (shot widened) or could not resolve (remaining overlap px).
 */
export const layoutScene = (sc: Obj): string[] => {
  const notes: string[] = [];
  const props: Obj[] = sc.props ?? [];
  const tether = stageScene(sc).tether;
  activeTethers = new Set(tether ? [props[tether.rope]?.name] : []);
  // Images that already carry coordinates (from overrides.json) stay where they are.
  const pinnedImages = new Set<number>(
    (sc.images ?? []).flatMap((img: Obj, i: number) => (img.x !== undefined ? [i] : [])),
  );
  const groundedPresent = props.some((p) => propPlacement(p) === "grounded");
  const original = structuredClone(sc);

  const startShot: string = sc.composition && FRAMED.has(sc.composition) ? "wide" : sc.shot ?? "wide";
  let best: { remaining: number; state: Obj } | null = null;
  // A motivated camera move (V13) that cannot be made collision-free falls back to a still camera.
  const cameras: (string | undefined)[] = MOVING_CAMERAS.has(sc.camera) ? [sc.camera, "static"] : [sc.camera];
  for (const camera of cameras) {
  let shot = startShot;
  for (;;) {
    const trial = structuredClone(original);
    trial.shot = shot;
    if (camera !== undefined) trial.camera = camera;
    if (!seedComposition(trial)) {
      seedCharacters(trial.characters ?? [], groundedPresent);
      seedProps(trial.props ?? [], (trial.characters ?? []).length, shot !== "wide");
      if (trial.composition && !["presenter", "twoShot", "crowd", "timelineStrip"].includes(trial.composition)) {
        notes.push(`${sc.id}: composition ${trial.composition} needs more than this scene has; generic layout used`);
        delete trial.composition;
      }
      // V2: medium-weight framings get bigger figures than the old one-size seed.
      const grow = trial.composition === "presenter" ? 1.12 : trial.composition === "twoShot" ? 1.06 : 1;
      for (const c of trial.characters ?? []) c.scale = r3((c.scale ?? 1) * grow);
      if (trial.composition === "timelineStrip") for (const p of trial.props ?? []) if (propPlacement(p) !== "grounded") p.y = Math.max(p.y, 0.56);
    }
    for (const img of trial.images ?? []) {
      // Seed images low and wide on the stage; the refiner nudges them.
      img.x ??= 0.5;
      img.y ??= 0.54;
      img.width ??= 380;
      img.treatment ??= "duotone-torn";
      img.rotation ??= -2;
    }
    (trial.callouts ?? []).forEach((c: Obj, k: number) => Object.assign(c, calloutTarget(trial, k, trial.callouts.length)));
    const remaining = refineBest(trial, pinnedImages);
    if (!best || remaining < best.remaining) best = { remaining, state: trial };
    if (remaining === 0 || !WIDER[shot]) break;
    shot = WIDER[shot]!;
  }
  if (best!.remaining === 0) break;
  }
  for (const k of Object.keys(sc)) delete sc[k];
  Object.assign(sc, best!.state);
  if (original.camera !== sc.camera) notes.push(`${sc.id}: camera ${original.camera} → ${sc.camera} (the move collided)`);
  const framed = original.composition && FRAMED.has(original.composition);
  if ((original.shot ?? "wide") !== sc.shot && !framed) notes.push(`${sc.id}: shot ${original.shot ?? "wide"} → ${sc.shot} (zoomed framing collided)`);
  if (best!.remaining > 0) {
    for (const issue of lintScene(sc as never)) notes.push(`${sc.id}: unresolved: ${issue.message} by ${issue.px} px`);
  }
  return [...new Set(notes)];
};
