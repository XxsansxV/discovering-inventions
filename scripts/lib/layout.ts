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
import { H, HUD, W, calloutLabelSize, propCenter, propPlacement } from "../../src/layout/stage.ts";

type Obj = any; // eslint-disable-line @typescript-eslint/no-explicit-any

const SMALL_ACCENTS = new Set(["questionMark", "lightbulb", "gear", "book", "speechBubble"]);
/** Props whose art is wide and flat, so they need the full display cap to read. */
const WIDE_PROPS = new Set(["wrightFlyer", "airplane"]);
/** Diagram heroes that should never shrink to accent size. */
const HERO_DIAGRAMS = new Set(["safetyBrake"]);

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
    const small = SMALL_ACCENTS.has(p.name);
    if (place === "grounded") {
      Object.assign(p, { size: 240, x: nChars === 1 ? (zoom ? 0.6 : 0.62) : 0.45, y: 0.56 });
    } else if (place === "held") {
      Object.assign(p, { size: 150, x: 0.4, y: 0.55 });
    } else if (groundedPresent) {
      Object.assign(p, { x: nChars === 1 ? 0.68 : 0.45, y: 0.5, size: 115 });
    } else if (nChars === 1) {
      Object.assign(p, small ? { x: 0.66, y: 0.5, size: 130 } : { x: 0.62, y: 0.54, size: 185 });
    } else if (nChars === 2) {
      Object.assign(p, { x: 0.45, y: 0.54, size: small ? 130 : 175 });
    } else {
      Object.assign(p, { x: 0.42, y: 0.5, size: small ? 120 : 170 });
    }
    if (WIDE_PROPS.has(p.name) && place === "floating") p.size = 240;
    if (HERO_DIAGRAMS.has(p.name)) p.size = Math.max(p.size, 200);
    if (zoom) p.x = Math.min(p.x, 0.62);
    if (p.enter === undefined) p.enter = "popIn";
    p.delay = 4 + 4 * i;
  });
  const floats = props.filter((p) => propPlacement(p) === "floating");
  if (floats.length >= 2 && !groundedPresent) {
    Object.assign(floats[0], nChars === 1 ? { x: 0.56, y: 0.56, size: 175 } : { x: 0.44, y: 0.56, size: 165 });
    Object.assign(floats[1], nChars === 1 ? { x: 0.66, y: 0.46, size: 145 } : { x: 0.56, y: 0.46, size: 140 });
  }
};

/** Callout arrow target: the hero prop's upper body, in world fractions. */
const calloutTarget = (sc: Obj, k: number, count: number) => {
  const hero = (sc.props ?? []).find((p: Obj) => !PROP_META[p.name as keyof typeof PROP_META]?.tether);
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

const refine = (sc: Obj, pinnedImages: ReadonlySet<number>) => {
  const chars: Obj[] = sc.characters ?? [];
  const props: Obj[] = (sc.props ?? []).filter((p: Obj) => !PROP_META[p.name as keyof typeof PROP_META]?.tether);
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
      if (typeof o.scale === "number" && typeof p.scale === "number") d += Math.max(0, p.scale - o.scale) * 400;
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
    // Characters: slide sideways, shrink a little only when the stage is crowded.
    chars.forEach((c, i) => {
      if (i === 0 && chars.length === 1 && overlapCost(sc) === 0) return;
      const base = pref.get(c)!;
      const xs = range(base.x, [0, -0.03, 0.03, -0.06, 0.06, -0.1, -0.14]).filter((x) => x >= 0.1 && x <= 0.78);
      const scales = [1, 0.92, 0.84, 0.76].map((f) => r3(base.scale * f));
      const candidates: Candidate[] = [];
      for (const scale of scales) for (const x of xs) candidates.push(() => Object.assign(c, { x, scale }));
      pick(candidates, snapshot(c), cost);
    });
    // Props: position + size.
    for (const p of props) {
      const place = propPlacement(p);
      const base = pref.get(p)!;
      const xs = range(base.x, [0, -0.04, 0.04, -0.08, 0.08, -0.12, 0.12]).filter((x) => x >= 0.12 && x <= 0.74);
      const ys = place === "grounded" ? [base.y] : range(base.y, [0, 0.03, 0.06, 0.09, -0.03, 0.12]).filter((y) => y >= HUD.stageTop && y <= 0.7);
      const minSize = HERO_DIAGRAMS.has(p.name) || WIDE_PROPS.has(p.name) ? 0.85 : 0.65;
      const sizes = [1, 0.9, 0.8, 0.7, 0.6].filter((f) => f >= minSize).map((f) => Math.round(base.size * f));
      const candidates: Candidate[] = [];
      for (const size of sizes) for (const y of ys) for (const x of xs) candidates.push(() => Object.assign(p, { x, y, size }));
      pick(candidates, snapshot(p), cost);
    }
    // Images: position + width.
    for (const img of images) {
      const base = pref.get(img)!;
      const candidates: Candidate[] = [];
      for (const width of [base.width, base.width - 40, base.width - 80, base.width - 120, base.width - 150]) {
        for (const y of [0.5, 0.54, 0.46, 0.44, 0.58, 0.42]) {
          for (const x of [0.5, 0.56, 0.6, 0.44, 0.64, 0.38]) candidates.push(() => Object.assign(img, { x, y, width }));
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
  return overlapCost(sc) / OVERLAP_WEIGHT;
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
  // Images that already carry coordinates (from overrides.json) stay where they are.
  const pinnedImages = new Set<number>(
    (sc.images ?? []).flatMap((img: Obj, i: number) => (img.x !== undefined ? [i] : [])),
  );
  const groundedPresent = props.some((p) => propPlacement(p) === "grounded");
  const original = structuredClone(sc);

  let shot: string = sc.shot ?? "wide";
  let best: { remaining: number; state: Obj } | null = null;
  for (;;) {
    const trial = structuredClone(original);
    trial.shot = shot;
    seedCharacters(trial.characters ?? [], groundedPresent);
    seedProps(trial.props ?? [], (trial.characters ?? []).length, shot !== "wide");
    for (const img of trial.images ?? []) {
      // Seed images low and wide on the stage; the refiner nudges them.
      img.x ??= 0.5;
      img.y ??= 0.54;
      img.width ??= 380;
      img.treatment ??= "duotone-torn";
      img.rotation ??= -2;
    }
    (trial.callouts ?? []).forEach((c: Obj, k: number) => Object.assign(c, calloutTarget(trial, k, trial.callouts.length)));
    const remaining = refine(trial, pinnedImages);
    if (!best || remaining < best.remaining) best = { remaining, state: trial };
    if (remaining === 0 || !WIDER[shot]) break;
    shot = WIDER[shot]!;
  }
  for (const k of Object.keys(sc)) delete sc[k];
  Object.assign(sc, best!.state);
  if ((original.shot ?? "wide") !== sc.shot) notes.push(`${sc.id}: shot ${original.shot ?? "wide"} → ${sc.shot} (zoomed framing collided)`);
  if (best!.remaining > 0) {
    for (const issue of lintScene(sc as never)) notes.push(`${sc.id}: unresolved: ${issue.message} by ${issue.px} px`);
  }
  return notes;
};
