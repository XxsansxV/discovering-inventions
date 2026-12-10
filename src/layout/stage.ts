/**
 * Shared screen geometry: HUD slots, camera projection and element bounding boxes.
 *
 * Single source of truth for BOTH the renderer (VideoComposition, Caption, Callout, KeyText)
 * and the Node-side layout engine + collision lint, so what the lint measures is what renders.
 * Pure module: import with explicit `.ts` extensions so Node can run it directly.
 *
 * Coordinates: px in the 1080×1920 frame unless named `*Frac`.
 */
import { propBounds } from "../props/sizing.ts";
import { PROP_META, propDisplaySize } from "../props/meta.ts";
import { POSES } from "../components/Stickman/poses.ts";
import { LAYOUT } from "../theme.ts";
import type { PoseName, ShotName, CameraMove } from "../catalog.ts";

export const W = LAYOUT.width;
export const H = LAYOUT.height;
export const GROUND_PX = LAYOUT.groundY * H;

export type Rect = { x0: number; y0: number; x1: number; y1: number };

export const rect = (cx: number, cy: number, w: number, h: number): Rect => ({
  x0: cx - w / 2,
  y0: cy - h / 2,
  x1: cx + w / 2,
  y1: cy + h / 2,
});

/** Overlap depth: the smaller side of the intersection, 0 when disjoint. */
export const overlapDepth = (a: Rect, b: Rect): number => {
  const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
  const h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  return w > 0 && h > 0 ? Math.min(w, h) : 0;
};

/* ------------------------------------------------------------------ */
/* HUD slots (screen space, immune to the camera)                      */
/* ------------------------------------------------------------------ */

/** Platform UI safe zones in px. */
export const SAFE = {
  top: LAYOUT.safe.top * H,
  bottom: H - LAYOUT.safe.bottom * H,
  left: LAYOUT.safe.left * W,
  right: W - LAYOUT.safe.right * W,
};

/**
 * Vertical HUD bands, top to bottom (fractions of frame height):
 *   0.000–0.100  platform UI (top safe zone)
 *   0.112–0.178  YearStamp (centred at 0.145)
 *   0.150 / 0.190 KeyText headline (lower when a YearStamp is shown), ≤ 2 lines; sits low so the
 *                 band above the caption is never dead (V2)
 *   0.322–~0.375 Caption slot (fixed, so viewers' eyes never hunt for it)
 *   0.390–0.800  stage: characters, props, images, callout labels
 *   0.800–1.000  platform UI (bottom safe zone)
 */
export const HUD = {
  yearStampCenterY: 0.145,
  keyTextTop: 0.15,
  keyTextTopWithYearStamp: 0.19,
  captionTop: 0.322,
  /** Nothing from the stage (after camera projection) may rise above this. */
  stageTop: 0.39,
} as const;

/**
 * Chapter card (V8): headline + year stamp shown at the start of a chapter, gone after this long,
 * so callouts can follow without three text layers at once. The hook's headline stays.
 */
export const CHAPTER_CARD_MS = 1900;

/** Horizontal padding used by KeyText and Caption rows. */
export const HUD_PAD_LEFT = Math.round(W * LAYOUT.safe.left) + 18;
export const HUD_PAD_RIGHT = Math.round(W * LAYOUT.safe.right) + 16;
const HUD_INNER_WIDTH = W - HUD_PAD_LEFT - HUD_PAD_RIGHT;

/** Rough Poppins ExtraBold advance width per character, as a fraction of font size. */
const GLYPH = 0.6;

export const keyLineFontSize = (line: string, isHook: boolean): number => {
  const maxFont = isHook ? 66 : 62;
  const minFont = line.length > 30 ? 36 : 40;
  return Math.min(maxFont, Math.max(minFont, (isHook ? 1280 : 1220) / Math.max(9, line.length)));
};

export const keyTextTopFrac = (hasYearStamp: boolean) =>
  hasYearStamp ? HUD.keyTextTopWithYearStamp : HUD.keyTextTop;

/** Boxes of each KeyText headline card (centred column, 10 px gap). */
export const keyTextBoxes = (lines: readonly string[], isHook: boolean, hasYearStamp: boolean): Rect[] => {
  let y = keyTextTopFrac(hasYearStamp) * H;
  const centerX = HUD_PAD_LEFT + HUD_INNER_WIDTH / 2;
  return lines.map((line, i) => {
    const font = keyLineFontSize(line, isHook && i === 0);
    const padX = isHook ? 26 : 24;
    const textW = Math.min(HUD_INNER_WIDTH - 2 * padX - 8, line.length * font * GLYPH);
    const rows = Math.ceil((line.length * font * GLYPH) / (HUD_INNER_WIDTH - 2 * padX - 8));
    const h = rows * font * 1.12 + (isHook ? 26 : 20) + 8 + 18;
    const w = textW + 2 * padX + 8;
    const box = { x0: centerX - w / 2, y0: y, x1: centerX + w / 2, y1: y + h };
    y += h + 10;
    return box;
  });
};

export const yearStampBox = (): Rect => rect(0.44 * W, HUD.yearStampCenterY * H, 330, 128);

/** Caption font size for a page of text (mirrors Caption.tsx). */
export const captionFontSize = (pageText: string, maxWordLen: number, fontSize = 52): number => {
  const len = pageText.length;
  const byTotal = len > 17 ? Math.round((fontSize * 17.5) / len) : fontSize;
  const byWord = maxWordLen > 13 ? Math.round((fontSize * 13.5) / maxWordLen) : fontSize;
  return Math.max(40, Math.min(fontSize, byTotal, byWord));
};

/** The reserved caption slot (full usable width, one row of the default font). */
export const captionSlot = (): Rect => ({
  x0: HUD_PAD_LEFT,
  y0: HUD.captionTop * H,
  x1: W - HUD_PAD_RIGHT,
  y1: HUD.captionTop * H + 52 * 1.08 + 9 + 28 + 8,
});

/* ------------------------------------------------------------------ */
/* Callout labels (screen space)                                       */
/* ------------------------------------------------------------------ */

export const calloutFontSize = (text: string, fontSize = 40) => {
  const t = text.trim();
  return t.length > 16 ? Math.max(32, Math.min(fontSize, Math.round((fontSize * 16) / t.length))) : fontSize;
};

export const calloutLabelSize = (text: string) => {
  const font = calloutFontSize(text);
  return {
    w: Math.min(420, Math.round(text.trim().length * font * 0.62) + 58),
    h: Math.round(font * 1.15 + 21 + 8),
  };
};

/**
 * Final label centre in px. Labels are clamped into the stage band and the side safe zones,
 * so even legacy scripts never put a label over the caption slot.
 */
export const calloutLabelCenter = (
  text: string,
  target: { x: number; y: number },
  labelXFrac?: number,
  labelYFrac?: number,
): { x: number; y: number } => {
  const { w, h } = calloutLabelSize(text);
  const minX = SAFE.left + 16 + w / 2;
  const maxX = Math.max(minX, SAFE.right - 16 - w / 2);
  const minY = HUD.stageTop * H + h / 2;
  const maxY = SAFE.bottom - 24 - h / 2;
  const rawX = labelXFrac !== undefined ? labelXFrac * W : target.x < W / 2 ? target.x + 0.28 * W : target.x - 0.28 * W;
  const rawY = labelYFrac !== undefined ? labelYFrac * H : target.y - 0.16 * H;
  return { x: Math.min(maxX, Math.max(minX, rawX)), y: Math.min(maxY, Math.max(minY, rawY)) };
};

export const calloutLabelBox = (text: string, center: { x: number; y: number }): Rect => {
  const { w, h } = calloutLabelSize(text);
  return rect(center.x, center.y, w, h);
};

/* ------------------------------------------------------------------ */
/* Props                                                               */
/* ------------------------------------------------------------------ */

export type PropLike = {
  name: string;
  x: number;
  y: number;
  size?: number;
  placement?: "grounded" | "floating" | "held";
  hero?: boolean;
};

export const propPlacement = (p: PropLike) =>
  p.placement ?? PROP_META[p.name as keyof typeof PROP_META]?.defaultPlacement ?? "floating";

/** Rendered centre + display size (mirrors computePropScreenBox without the shudder). */
export const propCenter = (p: PropLike, stackOffsetPx = 0) => {
  const meta = PROP_META[p.name as keyof typeof PROP_META];
  const displaySize = propDisplaySize(p.name, p.size ?? 220, p.hero);
  const placement = propPlacement(p);
  const rawX = p.x * W;
  const maxRightX = SAFE.right + 34;
  const centerX = placement === "grounded" ? Math.min(rawX, maxRightX - displaySize * 0.44) : rawX;
  const centerY =
    placement === "grounded" && meta
      ? GROUND_PX - stackOffsetPx - (meta.groundBottomFrac - 0.5) * displaySize
      : p.y * H;
  return { centerX, centerY, displaySize, placement };
};

/** Visible body box of a prop in world px (before the camera). */
export const propBox = (p: PropLike & { flip?: boolean }): Rect => {
  const meta = PROP_META[p.name as keyof typeof PROP_META];
  const { centerX, centerY, displaySize: d, placement } = propCenter(p);
  // The measured art (W18), mirrored when the prop is flipped; grounded art sits on its ground line.
  const [bx0, by0, bx1, by1] = propBounds(p.name);
  const [l, r] = p.flip ? [1 - bx1, 1 - bx0] : [bx0, bx1];
  const x0 = centerX + (l - 0.5) * d;
  const x1 = centerX + (r - 0.5) * d;
  if (placement === "grounded" && meta) {
    const bottom = centerY + (meta.groundBottomFrac - 0.5) * d;
    return { x0, y0: bottom - (meta.groundBottomFrac - by0) * d, x1, y1: bottom };
  }
  return { x0, y0: centerY + (by0 - 0.5) * d, x1, y1: centerY + (by1 - 0.5) * d };
};

/* ------------------------------------------------------------------ */
/* Characters                                                          */
/* ------------------------------------------------------------------ */

const RIG_SCALE = 1.14;
const PELVIS_Y = -188;
const TORSO = 150;
const UPPER_ARM = 80;
const FOREARM = 75;
const THIGH = 95;
const SHIN = 95;
const HEAD_OFFSET = 53;
const HEAD_RADIUS = 46;
/** Headwear and tall hair add height above the head circle. */
const HATS = new Set(["topHat", "crown", "bowler", "cap", "wig", "flatCap", "aviatorCap", "bonnet", "tallHair"]);
/** Extra headroom (rig units) for reaction hops and breathing. */
const ANIMATION_MARGIN = 22;

const dir = (deg: number) => ({ x: Math.sin((deg * Math.PI) / 180), y: Math.cos((deg * Math.PI) / 180) });

/** Static pose silhouette in rig units (origin = ground point between the feet, y down). */
export const poseExtent = (pose: PoseName, hat: boolean) => {
  const p = POSES[pose];
  const t = (p.torso * Math.PI) / 180;
  const up = { x: Math.sin(t), y: -Math.cos(t) };
  const pelvis = { x: p.pelvis[0], y: PELVIS_Y + p.pelvis[1] };
  const neck = { x: pelvis.x + up.x * TORSO, y: pelvis.y + up.y * TORSO };
  const shoulder = { x: pelvis.x + up.x * TORSO * 0.9, y: pelvis.y + up.y * TORSO * 0.9 };
  const head = { x: neck.x + up.x * HEAD_OFFSET, y: neck.y + up.y * HEAD_OFFSET };
  const pts = [pelvis, neck, { x: 0, y: 0 }];
  const hands: Array<{ x: number; y: number }> = [];
  for (const arm of [p.armFar, p.armNear]) {
    const a = dir(arm[0]);
    const b = dir(arm[1]);
    const elbow = { x: shoulder.x + a.x * UPPER_ARM, y: shoulder.y + a.y * UPPER_ARM };
    const hand = { x: elbow.x + b.x * FOREARM, y: elbow.y + b.y * FOREARM };
    pts.push(elbow, hand);
    hands.push(hand);
  }
  for (const leg of [p.legFar, p.legNear]) {
    const a = dir(leg[0]);
    const b = dir(leg[1]);
    const knee = { x: pelvis.x + a.x * THIGH, y: pelvis.y + a.y * THIGH };
    pts.push(knee, { x: knee.x + b.x * SHIN, y: Math.min(0, knee.y + b.y * SHIN) });
  }
  const headTop = head.y - HEAD_RADIUS - (hat ? 42 : 0);
  const xs = [...pts.map((q) => q.x), head.x - HEAD_RADIUS, head.x + HEAD_RADIUS];
  const ys = [...pts.map((q) => q.y), headTop];
  const pad = 9; // stroke + feet
  return {
    x0: Math.min(...xs) - pad,
    x1: Math.max(...xs) + pad,
    y0: Math.min(...ys) - pad - ANIMATION_MARGIN,
    y1: Math.max(0, Math.max(...ys)) + 4,
    head: { x: head.x, y: head.y, r: HEAD_RADIUS + (hat ? 21 : 0) },
    nearHand: hands[1],
    farHand: hands[0],
  };
};

export type CharacterLike = {
  x: number;
  y?: number;
  scale?: number;
  flip?: boolean;
  pose?: PoseName;
  accessories?: readonly string[];
};

/** Rig-local point -> world px for a placed character. */
export const characterPoint = (c: CharacterLike, pt: { x: number; y: number }) => toScreen(c, pt);

const toScreen = (c: CharacterLike, pt: { x: number; y: number }) => {
  const s = RIG_SCALE * (c.scale ?? 1);
  return { x: c.x * W + pt.x * s * (c.flip ? -1 : 1), y: (c.y ?? LAYOUT.groundY) * H + pt.y * s };
};

/** Whole-figure box in world px. */
export const characterBox = (c: CharacterLike): Rect => {
  const e = poseExtent(c.pose ?? "idle", (c.accessories ?? []).some((a) => HATS.has(a)));
  const a = toScreen(c, { x: e.x0, y: e.y0 });
  const b = toScreen(c, { x: e.x1, y: e.y1 });
  return { x0: Math.min(a.x, b.x), y0: a.y, x1: Math.max(a.x, b.x), y1: b.y };
};

/** Head (+hat) box in world px: the part that must never be covered. */
export const characterHeadBox = (c: CharacterLike): Rect => {
  const e = poseExtent(c.pose ?? "idle", (c.accessories ?? []).some((a) => HATS.has(a)));
  const center = toScreen(c, { x: e.head.x, y: e.head.y - (e.head.r - HEAD_RADIUS) });
  const r = e.head.r * RIG_SCALE * (c.scale ?? 1);
  return rect(center.x, center.y, 2 * r, 2 * r);
};

/* ------------------------------------------------------------------ */
/* Images                                                              */
/* ------------------------------------------------------------------ */

export const imageBox = (img: { x: number; y: number; width?: number; caption?: string }): Rect => {
  const w = (img.width ?? 400) + 32;
  const h = (img.width ?? 400) * 0.76 + 32 + (img.caption ? 54 : 0);
  return rect(img.x * W, img.y * H + (img.caption ? 27 : 0), w, h);
};

/* ------------------------------------------------------------------ */
/* Camera                                                              */
/* ------------------------------------------------------------------ */

export const SHOT_SCALE: Record<ShotName, number> = { wide: 1, medium: 1.15, closeup: 1.28 };
/** Transform origin Y per shot, chosen so zoomed shots keep feet above the bottom safe zone. */
export const SHOT_ORIGIN_Y: Record<ShotName, number> = { wide: 0.56, medium: 0.56, closeup: 0.57 };

export type Camera = { scale: number; originX: number; originY: number; translateX: number; translateY: number };

/**
 * Camera state at `progress` (0..1 through the scene). `focusXFrac` is the framing target
 * (lead x blended with the first prop), used as the horizontal origin for zoomed shots.
 */
export const cameraAt = (
  move: CameraMove,
  shot: ShotName,
  progress: number,
  focusXFrac: number,
  punchScale = 1,
): Camera => {
  const shotScale = SHOT_SCALE[shot];
  const originXFrac = shot === "wide" ? 0.5 : Math.max(0.34, Math.min(0.66, focusXFrac));
  const panAmp = shot === "wide" ? 1.5 : 1.1;
  let scale = shotScale * punchScale;
  let translatePct = 0;
  if (move === "pushIn") scale *= 1 + 0.06 * progress;
  else if (move === "pullOut") scale *= 1.06 - 0.06 * progress;
  else if (move === "pan") {
    scale *= 1.04;
    translatePct = -panAmp + panAmp * 2 * progress;
  }
  return { scale, originX: originXFrac * W, originY: SHOT_ORIGIN_Y[shot] * H, translateX: (translatePct / 100) * W, translateY: 0 };
};

export const cameraCss = (cam: Camera) => ({
  transform: `translate(${((cam.translateX / W) * 100).toFixed(3)}%, ${((cam.translateY / H) * 100).toFixed(3)}%) scale(${cam.scale.toFixed(4)})`,
  transformOrigin: `${((cam.originX / W) * 100).toFixed(1)}% ${((cam.originY / H) * 100).toFixed(1)}%`,
});

export const projectPoint = (cam: Camera, pt: { x: number; y: number }) => ({
  x: cam.originX + cam.translateX + (pt.x - cam.originX) * cam.scale,
  y: cam.originY + cam.translateY + (pt.y - cam.originY) * cam.scale,
});

export const projectRect = (cam: Camera, r: Rect): Rect => {
  const a = projectPoint(cam, { x: r.x0, y: r.y0 });
  const b = projectPoint(cam, { x: r.x1, y: r.y1 });
  return { x0: a.x, y0: a.y, x1: b.x, y1: b.y };
};

/** Framing target used by zoomed shots: lead x blended with the first prop's centre. */
export const cameraFocusX = (lead: { x: number } | undefined, firstProp: PropLike | undefined): number => {
  if (lead && firstProp) return lead.x * 0.62 + (propCenter(firstProp).centerX / W) * 0.38;
  return lead?.x ?? 0.5;
};

/** The lead character: the host, else the first visible character. */
export const pickLead = <C extends { id?: string; faceless?: boolean }>(chars: readonly C[] | undefined): C | undefined =>
  chars?.find((c) => c.id === "host") ?? chars?.find((c) => !c.faceless) ?? chars?.[0];
