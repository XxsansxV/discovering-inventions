/**
 * draft.json (+ overrides.json + captions.json + voice duration) → script.json.
 *
 * Pure and deterministic: same inputs, same output. The algorithm is the one used for the
 * 2026-12-10 batch (REFACTOR_NOTES.md Appendix A): word alignment against Whisper tokens,
 * DTW-anchored scene boundaries, >5 s scene splitting, and rule-based layout.
 * Every automatic decision is recorded in the returned report.
 */
import { LAYOUT } from "../../src/theme.ts";
import { PROP_DISPLAY_CAP, PROP_META } from "../../src/props/meta.ts";
import type { Draft, Overrides, Script } from "../../src/schema.ts";
import { matchingBlocks } from "./difflib.ts";
import { patchScene } from "./overrides.ts";

type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export type CaptionToken = { text: string; startMs: number; endMs: number; timestampMs?: number | null };

export type ConvertInput = {
  folderId: string;
  draft: Draft;
  overrides?: Overrides;
  captions: CaptionToken[];
  /** Voice length in ms (last scene ends here; the composition adds the tail). */
  durationMs: number;
  /** Music track like "curious-02" (already chosen by rotation or override). */
  musicTrack: string;
};

export type ConvertReport = {
  notes: string[];
  scenes: Array<{ id: string; startMs: number; endMs: number; narration: string }>;
  alignment: { matched: number; total: number };
};

/** Small floating props drawn as accents rather than heroes. */
const SMALL_ACCENTS = new Set(["questionMark", "lightbulb", "gear", "book", "speechBubble"]);
const MAX_SCENE_MS = 5000;
const SHORT_SCENE_MS = 1500;
const STAGE_HEIGHT = 1920;

const SCENE_KEY_ORDER = [
  "id", "narration", "background", "accent", "characters", "props", "images", "text", "callouts",
  "yearStamp", "camera", "shot", "fx", "transitionOut", "gag", "startMs", "endMs",
];

/* ---------------------------- timing ---------------------------- */

export const normWord = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}_]/gu, "");

const letterCount = (text: string) => text.replace(/[^\p{L}\p{N}_]/gu, "").length;

const baseDur = (text: string) => Math.max(130, Math.min(760, 90 + letterCount(text) * 45));

/** Word onsets, mirroring normalizeCaptionTimings() in Caption.tsx. */
export const wordOnsets = (tokens: CaptionToken[]): number[] =>
  tokens.map((t, i) => {
    const c = t.timestampMs ?? (t.startMs + t.endMs) / 2;
    let start = c - baseDur(t.text) * 0.44;
    if (i > 0) {
      const pc = tokens[i - 1].timestampMs;
      if (pc !== undefined && pc !== null) start = Math.max(start, pc + (c - pc) * 0.35);
    }
    return Math.max(0, start);
  });

/** Python-style round half to even, so results match the batch converter. */
const roundHalfEven = (x: number) => {
  const r = Math.round(x);
  return Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r;
};
const r10 = (x: number) => roundHalfEven(x / 10) * 10;
const r3 = (x: number) => Math.round(x * 1000) / 1000;

/** Map each script word to a caption token index (unmatched words follow the previous match). */
export const alignWords = (scriptWords: string[], captionWords: string[]): { map: number[]; matched: number } => {
  const map: Array<number | null> = new Array(scriptWords.length).fill(null);
  let matched = 0;
  for (const block of matchingBlocks(scriptWords, captionWords)) {
    for (let k = 0; k < block.size; k++) map[block.a + k] = block.b + k;
    matched += block.size;
  }
  let last = -1;
  const filled = map.map((v) => {
    const out = v ?? last + 1;
    last = out;
    return out;
  });
  return { map: filled, matched };
};

/* ---------------------------- layout ---------------------------- */

const placementOf = (p: Obj): string => p.placement ?? PROP_META[p.name as keyof typeof PROP_META].defaultPlacement;

const propCenter = (p: Obj): { y: number; disp: number } => {
  const meta = PROP_META[p.name as keyof typeof PROP_META];
  const disp = Math.min(PROP_DISPLAY_CAP, p.size * meta.heroBoost);
  if (placementOf(p) === "grounded") {
    return { y: LAYOUT.groundY - ((meta.groundBottomFrac - 0.5) * disp) / STAGE_HEIGHT, disp };
  }
  return { y: p.y, disp };
};

export const layoutScene = (sc: Obj): void => {
  const chars: Obj[] = sc.characters ?? [];
  const props: Obj[] = sc.props ?? [];
  const n = chars.length;
  const zoom = sc.shot === "medium" || sc.shot === "closeup";
  const groundedPresent = props.some((p) => placementOf(p) === "grounded");

  // Characters
  let xs: number[];
  let scale: number;
  if (n === 1) [xs, scale] = [[0.3], 1.0];
  else if (n === 2) [xs, scale] = [groundedPresent ? [0.18, 0.72] : [0.22, 0.68], 0.95];
  else [xs, scale] = [[0.16, 0.42, 0.66].slice(0, n), 0.88];
  chars.forEach((c, i) => {
    if (i >= xs.length) return;
    c.x = xs[i];
    c.scale = scale;
    delete c.y;
  });
  if (n >= 2) chars[n - 1].flip = true;
  for (const c of chars.slice(1)) {
    // A sprawled fail pose must stay out of the right safe zone.
    if (c.pose === "fail") c.x = Math.min(c.x, 0.5);
  }

  // Props
  props.forEach((p, i) => {
    const place = placementOf(p);
    const small = SMALL_ACCENTS.has(p.name);
    if (place === "grounded") {
      p.size = 240;
      p.x = n === 1 ? (zoom ? 0.6 : 0.62) : 0.45;
      p.y = 0.56;
    } else if (place === "held") {
      p.size = 150;
      p.x = 0.4;
      p.y = 0.5;
    } else {
      if (n === 1) {
        p.x = small ? 0.66 : 0.6;
        p.y = small ? 0.34 : 0.46;
        p.size = small ? 130 : 185;
      } else if (n === 2) {
        p.x = 0.45;
        p.y = 0.5;
        p.size = small ? 130 : 175;
      } else {
        p.x = 0.42;
        p.y = 0.38;
        p.size = small ? 120 : 190;
      }
      if (groundedPresent) {
        // Floating accent above the grounded hero.
        p.y = 0.45;
        p.x = n === 1 ? 0.68 : 0.45;
        p.size = 115;
      }
    }
    // Wide, flat aircraft art uses the full display cap.
    if ((p.name === "wrightFlyer" || p.name === "airplane") && place === "floating") p.size = 240;
    if (zoom) p.x = Math.min(p.x, 0.62);
    if (p.enter === undefined) p.enter = "popIn";
    p.delay = 4 + 4 * i;
  });
  const floats = props.filter((p) => placementOf(p) === "floating");
  if (floats.length >= 2 && !groundedPresent) {
    if (n === 1) {
      Object.assign(floats[0], { x: 0.54, y: 0.5, size: 175 });
      Object.assign(floats[1], { x: 0.64, y: 0.36, size: 145 });
    } else {
      Object.assign(floats[0], { x: 0.44, y: 0.52, size: 165 });
      Object.assign(floats[1], { x: 0.56, y: 0.38, size: 140 });
    }
  }
  // safetyBrake is a hero diagram: never shrink it to an accent icon.
  for (const p of props) {
    if (p.name !== "safetyBrake") continue;
    if (groundedPresent && n === 1) {
      chars[0].x = 0.22;
      Object.assign(p, { x: 0.44, y: 0.4, size: 200 });
    } else if (groundedPresent) Object.assign(p, { x: 0.45, y: 0.4, size: 180 });
    else if (n === 1) Object.assign(p, { x: 0.58, y: 0.46, size: 230 });
    else p.size = 210;
  }

  // Callouts (coordinates already present, e.g. from overrides, are kept).
  const cos: Obj[] = sc.callouts ?? [];
  if (cos.length > 0 && sc.shot === "closeup") sc.shot = "medium"; // callouts zoom with world space
  if (cos.length > 0) {
    const hero = props[0];
    let tx = 0.5;
    let ty = 0.45;
    let disp = 200;
    if (hero) {
      ({ y: ty, disp } = propCenter(hero));
      tx = hero.x;
    }
    const labelY = sc.yearStamp ? 0.37 : 0.32;
    cos.forEach((c, k) => {
      if (c.targetX !== undefined) return;
      c.targetX = r3(tx + (cos.length === 1 ? 0 : k === 0 ? -0.03 : 0.03));
      c.targetY = r3(ty - (disp / STAGE_HEIGHT) * 0.18 + 0.06 * k);
      if (cos.length === 1) c.labelX = r3(Math.min(0.56, Math.max(0.3, tx - 0.02)));
      else {
        c.labelX = k === 0 ? 0.26 : 0.52;
        c.labelY = labelY + 0.05 * k;
      }
      if (c.labelY === undefined) c.labelY = labelY;
      if (c.color === undefined) c.color = "amber";
    });
  }
};

/* ---------------------------- images ---------------------------- */

const IMAGE_DEFAULTS = { treatment: "duotone-torn", x: 0.5, y: 0.38, width: 380, rotation: -2 };

/* ---------------------------- convert ---------------------------- */

const NEXT_CAMERA: Record<string, string> = { pushIn: "pullOut", pullOut: "pushIn", pan: "pushIn", static: "pan" };

export const convertDraft = (input: ConvertInput): { script: Script; report: ConvertReport } => {
  const { draft, overrides, captions, durationMs, folderId, musicTrack } = input;
  const notes: string[] = [];
  const patches = overrides?.scenes ?? {};
  const src = structuredClone(draft) as Obj;
  const scriptPatch = overrides?.script ?? {};
  for (const key of ["title", "year", "facts"] as const) {
    if (scriptPatch[key] !== undefined) src[key] = structuredClone(scriptPatch[key]);
  }
  const patched = Object.keys(patches);
  if (patched.length > 0) notes.push(`overrides.json patches ${patched.length} scene(s): ${patched.join(", ")}`);
  if (draft.id !== folderId) notes.push(`id: draft says "${draft.id}", using folder name "${folderId}"`);

  // 1. Content overrides, character sanity, images.
  for (const sc of src.scenes as Obj[]) {
    notes.push(...patchScene(sc, patches[sc.id], "content"));
    for (const c of sc.characters as Obj[]) {
      if (c.id !== "host" && c.pose === "carry") {
        notes.push(`${sc.id}: ${c.id} pose "carry" → "idle" (only the lead can hold props)`);
        c.pose = "idle";
      }
      if (Array.isArray(c.accessories)) c.accessories = c.accessories.filter(Boolean);
      else c.accessories = [];
    }
    const draftImages: Obj[] = sc.images ?? [];
    const imagePatch = patches[sc.id]?.images;
    if (imagePatch !== undefined) {
      sc.images = imagePatch.map((img, i) => ({
        ...IMAGE_DEFAULTS,
        ...(draftImages[i]?.caption !== undefined ? { caption: draftImages[i].caption } : {}),
        ...img,
      }));
      if (imagePatch.length < draftImages.length) {
        notes.push(`${sc.id}: ${draftImages.length - imagePatch.length} draft image(s) dropped by overrides`);
      }
    } else if (draftImages.length > 0) {
      for (const img of draftImages) {
        notes.push(`${sc.id}: TODO image not resolved (search: "${img.search}"); add it under overrides.scenes.${sc.id}.images`);
      }
      sc.images = [];
    }
    if (Array.isArray(sc.images) && sc.images.length === 0) delete sc.images;
    if (sc.callouts === undefined) sc.callouts = [];
  }

  // 2. Timing alignment.
  const scriptWords: string[] = [];
  const owner: number[] = [];
  (src.scenes as Obj[]).forEach((sc, i) => {
    for (const w of String(sc.narration).split(/\s+/).filter(Boolean)) {
      scriptWords.push(normWord(w));
      owner.push(i);
    }
  });
  const captionWords = captions.map((t) => normWord(t.text));
  const onsets = wordOnsets(captions);
  const { map: s2c, matched } = alignWords(scriptWords, captionWords);
  const onsetOf = (wordIndex: number) => onsets[Math.min(s2c[wordIndex], onsets.length - 1)];
  const firstWord = new Map<number, number>();
  owner.forEach((o, i) => {
    if (!firstWord.has(o)) firstWord.set(o, i);
  });
  const bounds = [0];
  for (let si = 1; si < src.scenes.length; si++) bounds.push(r10(onsetOf(firstWord.get(si)!) - 80));
  bounds.push(Math.round(durationMs));
  if (matched < scriptWords.length) {
    notes.push(`alignment: ${matched}/${scriptWords.length} narration words matched captions (unmatched words take the next token)`);
  }

  // 3. Scene durations and >5 s splits.
  const scenes: Obj[] = [];
  (src.scenes as Obj[]).forEach((sc, si) => {
    const st = bounds[si];
    const en = bounds[si + 1];
    if (en - st > MAX_SCENE_MS) {
      const wi = owner.flatMap((o, i) => (o === si ? [i] : []));
      const mid = (st + en) / 2;
      let best = wi[1];
      for (const i of wi.slice(1)) if (Math.abs(onsetOf(i) - mid) < Math.abs(onsetOf(best) - mid)) best = i;
      const cut = r10(onsetOf(best) - 80);
      const words = String(sc.narration).split(/\s+/).filter(Boolean);
      const k = wi.indexOf(best);
      const a = structuredClone(sc);
      const b = structuredClone(sc);
      a.narration = words.slice(0, k).join(" ");
      b.narration = words.slice(k).join(" ");
      Object.assign(a, { startMs: st, endMs: cut, transitionOut: "cut" });
      b.id = `${sc.id}b`;
      Object.assign(b, { startMs: cut, endMs: en });
      b.camera = NEXT_CAMERA[sc.camera] ?? "pan";
      b.shot = sc.shot !== "medium" ? "medium" : "wide";
      for (const p of b.props ?? []) p.enter = "none";
      b.fx = (b.fx ?? []).filter((f: string) => f === "speedLines");
      b.callouts = [];
      b.gag = null;
      notes.push(`${sc.id}: ran ${en - st} ms (> ${MAX_SCENE_MS}): split into ${sc.id}/${b.id} at ${cut} ms`);
      scenes.push(a, b);
    } else {
      Object.assign(sc, { startMs: st, endMs: en });
      scenes.push(sc);
    }
    if (en - st < SHORT_SCENE_MS) notes.push(`${sc.id}: short scene (${en - st} ms), consider merging in the draft`);
  });

  // 4. Layout, then explicit coordinates from overrides win.
  for (const sc of scenes) {
    layoutScene(sc);
    const baseId = sc.id.endsWith("b") && !patches[sc.id] ? sc.id.slice(0, -1) : sc.id;
    patchScene(sc, patches[baseId], "layout");
    if (sc.id.endsWith("b") && patches[sc.id]) {
      notes.push(...patchScene(sc, patches[sc.id], "content"));
      patchScene(sc, patches[sc.id], "layout");
    }
  }

  // 5. Pose continuity and final transition.
  const prevPose = new Map<string, string>();
  for (const sc of scenes) {
    for (const c of sc.characters as Obj[]) {
      if (prevPose.has(c.id)) c.fromPose = prevPose.get(c.id);
      prevPose.set(c.id, c.pose);
    }
  }
  scenes[scenes.length - 1].transitionOut = "cut";

  const mood = musicTrack.split("-")[0];
  const script: Obj = {
    id: folderId,
    title: src.title,
    lang: src.lang ?? "id",
    ...(src.year !== undefined ? { year: src.year } : {}),
    voiceFile: "voice.wav",
    captionsFile: "captions.json",
    captionsOffsetMs: scriptPatch.captionsOffsetMs ?? 0,
    ...(scriptPatch.tailSec !== undefined ? { tailSec: scriptPatch.tailSec } : {}),
    music: { track: musicTrack, mood, file: `music/${musicTrack}.mp3` },
    facts: src.facts,
    scenes: scenes.map((sc) => Object.fromEntries(SCENE_KEY_ORDER.filter((k) => k in sc).map((k) => [k, sc[k]]))),
  };

  return {
    script: script as Script,
    report: {
      notes,
      scenes: scenes.map((sc) => ({ id: sc.id, startMs: sc.startMs, endMs: sc.endMs, narration: sc.narration })),
      alignment: { matched, total: scriptWords.length },
    },
  };
};

export const renderReport = (folderId: string, musicNote: string, report: ConvertReport, auditLines: string[]): string => {
  const lines = [
    `# Convert report: ${folderId}`,
    "",
    "Generated by `npm run convert`. Do not edit; change draft.json (via ChatGPT) or overrides.json instead.",
    "",
    `- Alignment: ${report.alignment.matched}/${report.alignment.total} narration words matched captions`,
    `- Music: ${musicNote}`,
    `- Scenes: ${report.scenes.length}, ${(report.scenes[report.scenes.length - 1].endMs / 1000).toFixed(2)} s`,
    "",
    "## Decisions",
    "",
    ...(report.notes.length > 0 ? report.notes.map((n) => `- ${n}`) : ["- none"]),
    "",
    "## Audit",
    "",
    ...(auditLines.length > 0 ? auditLines.map((l) => `- ${l}`) : ["- 0 errors, 0 warnings"]),
    "",
    "## Timeline",
    "",
    "| Scene | Start | End | ms | Narration |",
    "|---|---:|---:|---:|---|",
    ...report.scenes.map(
      (s) => `| ${s.id} | ${s.startMs} | ${s.endMs} | ${s.endMs - s.startMs} | ${s.narration.replace(/\|/g, "\\|")} |`,
    ),
    "",
  ];
  return lines.join("\n");
};
