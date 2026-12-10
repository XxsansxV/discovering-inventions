/**
 * draft.json (+ overrides.json + captions.json + voice duration) → script.json.
 *
 * Pure and deterministic: same inputs, same output. The algorithm is the one used for the
 * 2026-12-10 batch (REFACTOR_NOTES.md Appendix A): word alignment against Whisper tokens,
 * DTW-anchored scene boundaries, >5 s scene splitting, and rule-based layout.
 * Every automatic decision is recorded in the returned report.
 */
import type { Draft, Overrides, Script } from "../../src/schema.ts";
import { FIGURE_PRESETS } from "../../src/catalog.ts";
import { PROP_META } from "../../src/props/meta.ts";
import { applyIdentity } from "./identity.ts";
import { matchingBlocks } from "./difflib.ts";
import { layoutScene } from "./layout.ts";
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

const MAX_SCENE_MS = 5000;
const SHORT_SCENE_MS = 1500;

const SCENE_KEY_ORDER = [
  "id", "narration", "background", "accent", "characters", "props", "images", "text", "callouts",
  "yearStamp", "camera", "cameraAtMs", "shot", "fx", "transitionOut", "gag", "speaker", "actions", "composition", "panels",
  "beat", "mood", "variant", "time", "weather", "startMs", "endMs",
];

const PRESET_BY_ID = new Map<string, string>(FIGURE_PRESETS.map((f) => [f.toLowerCase(), f]));

/**
 * Bake actions that finished before `cutMs` into the static fields of a split's second half,
 * so the umbrella opened in the first half is still open in the second.
 */
const settleActions = (sc: Obj, done: Obj[]) => {
  const chars = (sc.characters ?? []) as Obj[];
  const props = (sc.props ?? []) as Obj[];
  const char = (id: unknown) => chars.find((c) => c.id === id);
  const prop = (ref: unknown) =>
    typeof ref === "number" ? props[ref] : props.find((p) => p.name === String(ref).split("#")[0]);
  for (const a of done) {
    const c = char(a.who);
    if (a.do === "pose" && c) {
      if (a.pose) c.pose = a.pose;
      if (a.face) c.face = a.face;
    } else if (a.do === "walkTo" && c) {
      c.x = a.x;
      if (a.pose) c.pose = a.pose;
    } else if (a.do === "pickUp" && c) {
      c.holds = a.prop;
    } else if (a.do === "handTo" && c) {
      const to = char(a.to);
      if (to && c.holds !== undefined) to.holds = c.holds;
      delete c.holds;
    } else if (a.do === "putDown" && c) {
      const p = prop(c.holds);
      if (p) {
        p.placement = "grounded";
        if (a.x !== undefined) p.x = a.x;
      }
      delete c.holds;
    } else if (a.do === "ride" && c) {
      c.rides = a.prop;
      const p = prop(a.prop);
      if (p && a.toX !== undefined) p.x = a.toX;
    } else if (a.do === "state") {
      const p = prop(a.prop);
      if (p) p.state = a.state;
    } else if (a.do === "move") {
      const p = prop(a.prop);
      if (p && a.x !== undefined) p.x = a.x;
      if (p && a.y !== undefined) p.y = a.y;
    }
  }
};

/* ---------------------------- compositions ---------------------------- */

/** Poses that read from behind (overTheShoulder foreground). */
const STANDING = new Set(["idle", "point", "think", "shrug", "look-up", "surprised", "hold"]);

const isTrueDiagram = (name: string) => Boolean(PROP_META[name as keyof typeof PROP_META]?.diagramHalo);
const isTether = (p: Obj) => Boolean(PROP_META[p.name as keyof typeof PROP_META]?.tether);
const heroOf = (sc: Obj): Obj | undefined =>
  ((sc.props ?? []) as Obj[]).find((p) => !PROP_META[p.name as keyof typeof PROP_META]?.tether);

/**
 * Choose a composition per scene: the hook opens big, the last scene echoes it (loop), archive
 * photos get a reveal, explained mechanisms a diagram board, new eras an establishing wide; the
 * rest alternate so no named composition repeats back to back.
 */
/** Narration cues for the cue-driven compositions (V1): a contrast, people at large. */
const CONTRAST = /\b(tetapi|tapi|sedangkan|dibanding(?:kan)?|daripada|berbeda dengan|versus|vs)\b|\bdulu\b.*\bsekarang\b/i;
const PUBLIC = /\b(masyarakat|orang-orang|banyak orang|publik|penonton|warga|khalayak|pengunjung)\b/i;
const stampOf = (sc: Obj) => (sc.yearStamp === null || sc.yearStamp === undefined ? undefined : JSON.stringify(sc.yearStamp));

export const pickCompositions = (scenes: Obj[]): string[] => {
  const notes: string[] = [];
  const hookHero = heroOf(scenes[0]);
  const history: string[] = [];
  const years = new Set(scenes.map(stampOf).filter(Boolean));
  const yearNums = scenes.map((s) => s.yearStamp).filter((y) => y !== null && y !== undefined).map((y) => (typeof y === "number" ? y : Number(y.year ?? y.decade ?? y.circa)));
  // A strip only for a real journey through time: three years, or a span of at least 20.
  const timeline = years.size >= 3 || (yearNums.length > 0 && Math.max(...yearNums) - Math.min(...yearNums) >= 20);
  let lastStamp: string | undefined;
  scenes.forEach((sc, i) => {
    const stamp = stampOf(sc);
    const yearJump = timeline && stamp !== undefined && lastStamp !== undefined && stamp !== lastStamp;
    lastStamp = stamp ?? lastStamp;
    const authored = sc.composition as string | undefined;
    const chars = (sc.characters ?? []) as Obj[];
    const hero = heroOf(sc);
    const hasHost = chars.some((c) => c.id === "host");
    const isLast = i === scenes.length - 1 && scenes.length > 2;
    let pick: string | undefined = authored;
    // The second half of a split scene is a camera beat on the same set-up: generic framing.
    const continuation = i > 0 && sc.id === `${scenes[i - 1].id}b`;
    if (!pick && !continuation) {
      const visible = chars.filter((c) => !c.faceless);
      const excited = visible.length === 1 && ["surprised", "eureka"].includes(visible[0].face) ;
      const newEra =
        i > 0 && sc.background !== scenes[i - 1].background && !sc.id.endsWith("b") && !scenes.slice(0, i).some((p) => p.background === sc.background);
      const acts = (sc.actions ?? []) as Obj[];
      const moving = chars.some((c) => c.rides !== undefined) || acts.some((a) => ["walkTo", "ride", "move", "handTo"].includes(a.do));
      const heroIdx = hero ? ((sc.props ?? []) as Obj[]).indexOf(hero) : -1;
      const heldHero =
        hero !== undefined &&
        (chars.some((c) => c.holds === hero.name || c.holds === heroIdx || c.rides === hero.name || c.rides === heroIdx) ||
          acts.some((a) => a.do === "pickUp" && (a.prop === hero.name || a.prop === heroIdx)));
      const options: string[] = [];
      if (moving && i !== 0 && !isLast) {
        if (acts.some((a) => a.do === "walkTo")) options.push("walkAndTalk");
        options.push(visible.length === 1 ? "presenter" : "twoShot");
      } else if (i === 0 && hero && hasHost && !heldHero) options.push("hook");
      else if (isLast && hookHero && hasHost && history[0] === "hook") options.push("loopEnd");
      else {
        if ((sc.images ?? []).length > 0) options.push("archivalReveal");
        if (hero && ((sc.callouts ?? []).length >= 2 || isTrueDiagram(hero.name))) options.push("diagramBoard");
        const distinctProps = new Set(((sc.props ?? []) as Obj[]).filter((p) => !isTether(p)).map((p) => p.name));
        const narration = String(sc.narration ?? "");
        // The contrast must sit inside the scene ("bambu kuat, tetapi berat"), not open it as a continuation.
        const contrast = CONTRAST.test(narration.split(/\s+/).slice(2).join(" "));
        if (distinctProps.size >= 2 && visible.length <= 2 && !heldHero && contrast) options.push("splitCompare");
        if (newEra && visible.length <= 2) options.push("wideEstablishing");
        if (yearJump) options.push("timelineStrip");
        if (PUBLIC.test(narration) && visible.length <= 2) options.push("crowd");
        if (excited) options.push("characterCloseup");
        if (hero && !heldHero && visible.length <= 2) options.push("heroObjectCloseup");
        const holding = chars.some((c) => c.holds !== undefined);
        const standing = visible.every((c) => STANDING.has(c.pose ?? "idle"));
        if (visible.length === 2 && !holding && standing) options.push("overTheShoulder");
        if (visible.length === 2) options.push("twoShot");
        if (visible.length === 1 && !hero) options.push("characterCloseup");
        if (visible.length === 1) options.push("presenter");
        if (visible.length >= 3) options.push("twoShot");
        if (options.length === 0) options.push("presenter");
      }
      // Variety: avoid anything used in the last two scenes, then anything used last scene.
      const recent = history.slice(-2);
      pick =
        options.find((o) => !recent.includes(o)) ??
        options.find((o) => o !== history[history.length - 1]) ??
        options[options.length - 1];
    }
    if (pick === "loopEnd" && hookHero) {
      const props = (sc.props ?? []) as Obj[];
      if (!props.some((p) => p.name === hookHero.name)) {
        sc.props = [{ ...structuredClone(hookHero), enter: "popIn" }, ...props];
        notes.push(`${sc.id}: loopEnd brings back the hook's ${hookHero.name}`);
      }
      // Match frame 0: same hero look, and the host settles into the hook's pose for the last beat.
      const p = (sc.props as Obj[]).find((x) => x.name === hookHero.name);
      if (p) {
        for (const k of ["color", "state", "flip"]) {
          if (hookHero[k] !== undefined) p[k] = hookHero[k];
          else delete p[k];
        }
      }
      const hookHost = ((scenes[0].characters ?? []) as Obj[]).find((c) => c.id === "host");
      const dur = (sc.endMs ?? 0) - (sc.startMs ?? 0);
      const hasGag = sc.gag !== null && typeof sc.gag === "object";
      if (hookHost && dur > 1400 && !hasGag) {
        sc.actions = [
          ...((sc.actions ?? []) as Obj[]),
          { atMs: dur - 650, do: "pose", who: "host", pose: hookHost.pose ?? "idle", face: hookHost.face ?? "neutral" },
        ];
      }
    }
    if (pick) sc.composition = pick;
    history.push(pick ?? "");
  });
  return notes;
};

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

/* ---------------------------- images ---------------------------- */

/** Look defaults for resolved draft images; the layout engine places them (x, y, width). */
const IMAGE_DEFAULTS = { treatment: "duotone-torn", rotation: -2 };

/* ---------------------------- convert ---------------------------- */

const NEXT_CAMERA: Record<string, string> = { pushIn: "pullOut", pullOut: "pushIn", pan: "pushIn", static: "pan" };

/**
 * Object colour registry (W14): every prop keeps one colour for the whole episode. The registry
 * (`colors` in the draft, merged with overrides.script.colors) wins; otherwise a prop keeps the
 * first colour it is given (amber, the renderer default, when it never gets one).
 */
export const applyColorRegistry = (src: Obj): string[] => {
  const registry: Record<string, string> = { ...((src.colors as Record<string, string>) ?? {}) };
  const fixed: string[] = [];
  const changed = new Set<string>();
  for (const sc of src.scenes as Obj[]) {
    for (const p of (sc.props ?? []) as Obj[]) {
      const name = String(p.name);
      if (!(name in registry)) {
        registry[name] = typeof p.color === "string" ? p.color : "amber";
        fixed.push(name);
      }
      if ((p.color ?? "amber") !== registry[name]) changed.add(name);
      p.color = registry[name];
    }
  }
  delete src.colors;
  return [...changed].map(
    (name) => `colour: ${name} is ${registry[name]} in every scene (${fixed.includes(name) ? "first use" : "colors registry"}; the draft varied it)`,
  );
};

export const convertDraft = (input: ConvertInput): { script: Script; report: ConvertReport } => {
  const { draft, overrides, captions, durationMs, folderId, musicTrack } = input;
  const notes: string[] = [];
  const patches = overrides?.scenes ?? {};
  const src = structuredClone(draft) as Obj;
  const scriptPatch = overrides?.script ?? {};
  for (const key of ["title", "year", "facts"] as const) {
    if (scriptPatch[key] !== undefined) src[key] = structuredClone(scriptPatch[key]);
  }
  if (scriptPatch.colors) src.colors = { ...((src.colors as Obj) ?? {}), ...scriptPatch.colors };
  const patched = Object.keys(patches);
  if (patched.length > 0) notes.push(`overrides.json patches ${patched.length} scene(s): ${patched.join(", ")}`);
  if (draft.id !== folderId) notes.push(`id: draft says "${draft.id}", using folder name "${folderId}"`);

  // 1. Content overrides, character sanity, images.
  for (const sc of src.scenes as Obj[]) notes.push(...patchScene(sc, patches[sc.id], "content"));
  notes.push(...applyColorRegistry(src));
  for (const sc of src.scenes as Obj[]) {
    const props = (sc.props ?? []) as Obj[];
    const isTethered = props.some((p) => PROP_META[p.name as keyof typeof PROP_META]?.tether);
    const claimed = new Set((sc.characters as Obj[]).map((c) => c.holds).filter((h) => h !== undefined));
    for (const c of sc.characters as Obj[]) {
      // Named people get their silhouette preset automatically (ids like "otis", "wilbur").
      const preset = PRESET_BY_ID.get(String(c.id).toLowerCase());
      if (c.figure === undefined && preset) {
        c.figure = preset;
        notes.push(`${sc.id}: ${c.id} uses figure preset "${preset}"`);
      }
      // Anyone can hold props now; a carry pose with nothing to carry gets the nearest free holdable.
      if (c.pose === "carry" && c.holds === undefined && !isTethered) {
        const free = props.find(
          (p) => PROP_META[p.name as keyof typeof PROP_META]?.holdable && !claimed.has(p.name),
        );
        if (free) {
          c.holds = free.name;
          claimed.add(free.name);
          notes.push(`${sc.id}: ${c.id} carries "${free.name}"`);
        } else {
          notes.push(`${sc.id}: ${c.id} pose "carry" → "idle" (nothing holdable to carry)`);
          c.pose = "idle";
        }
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

  // Beat timeline: "word:kata" anchors -> absolute ms (rebased per scene below).
  // Actions, diagramBoard callout steps and catalog gags all use the same anchors.
  (src.scenes as Obj[]).forEach((sc, si) => {
    const local = String(sc.narration).split(/\s+/).filter(Boolean).map(normWord);
    const first = firstWord.get(si) ?? 0;
    const resolve = (at: unknown, what: string): number | undefined => {
      if (typeof at === "number") return bounds[si] + at;
      const [word, nth] = String(at).slice(5).split("#");
      const want = normWord(word);
      const hits = local.flatMap((w, i) => (w === want ? [i] : []));
      const k = hits[(nth ? Number(nth) : 1) - 1];
      if (k === undefined) {
        notes.push(`${sc.id}: ${what} anchor "${at}" not found in narration; ${what === "action" ? "action dropped" : "anchor ignored"}`);
        return undefined;
      }
      return Math.round(onsetOf(first + k));
    };
    if (Array.isArray(sc.actions)) {
      sc.actions = (sc.actions as Obj[]).flatMap((a) => {
        const { at, ...rest } = a;
        const abs = resolve(at, "action");
        return abs === undefined ? [] : [{ ...rest, atMs: abs }];
      });
    }
    for (const c of (sc.callouts ?? []) as Obj[]) {
      if (c.at === undefined) continue;
      const abs = resolve(c.at, "callout");
      delete c.at;
      if (abs !== undefined) c.atAbs = abs;
    }
    if (sc.gag && typeof sc.gag === "object" && sc.gag.at !== undefined) {
      const abs = resolve(sc.gag.at, "gag");
      delete sc.gag.at;
      if (abs !== undefined) sc.gag.atAbs = abs;
    }
    if (sc.cameraAt !== undefined) {
      const abs = resolve(sc.cameraAt, "camera");
      delete sc.cameraAt;
      if (abs !== undefined) sc.cameraAtAbs = abs;
    }
  });
  const rebase = (sc: Obj) => {
    const rel = (abs: number) => Math.max(0, Math.round(abs - (sc.startMs as number)));
    for (const c of (sc.callouts ?? []) as Obj[]) {
      if (c.atAbs === undefined) continue;
      c.atMs = rel(c.atAbs);
      delete c.atAbs;
    }
    if (sc.gag && typeof sc.gag === "object" && sc.gag.atAbs !== undefined) {
      sc.gag.atMs = rel(sc.gag.atAbs);
      delete sc.gag.atAbs;
    }
    if (sc.cameraAtAbs !== undefined) {
      sc.cameraAtMs = rel(sc.cameraAtAbs);
      delete sc.cameraAtAbs;
    }
    if (!Array.isArray(sc.actions)) return;
    sc.actions = (sc.actions as Obj[])
      .map((a) => ({ ...a, atMs: Math.max(0, Math.round((a.atMs as number) - (sc.startMs as number))) }))
      .sort((x, y) => (x.atMs as number) - (y.atMs as number))
      .map((a) => Object.fromEntries([["atMs", a.atMs], ...Object.entries(a).filter(([k]) => k !== "atMs")]));
    if ((sc.actions as Obj[]).length === 0) delete sc.actions;
  };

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
      if (Array.isArray(sc.actions)) {
        a.actions = (sc.actions as Obj[]).filter((x) => (x.atMs as number) < cut);
        b.actions = (sc.actions as Obj[]).filter((x) => (x.atMs as number) >= cut);
        settleActions(b, a.actions as Obj[]);
      }
      notes.push(`${sc.id}: ran ${en - st} ms (> ${MAX_SCENE_MS}): split into ${sc.id}/${b.id} at ${cut} ms`);
      rebase(a);
      rebase(b);
      scenes.push(a, b);
    } else {
      Object.assign(sc, { startMs: st, endMs: en });
      rebase(sc);
      scenes.push(sc);
    }
    if (en - st < SHORT_SCENE_MS) notes.push(`${sc.id}: short scene (${en - st} ms), consider merging in the draft`);
  });

  // 4a. Stage compositions (V1): authored hints win; otherwise pick for variety.
  notes.push(...pickCompositions(scenes));

  // 4b. Visual identity (item 8): chapters, accent/mood, text layers, camera, variants, fx.
  notes.push(
    ...applyIdentity({ scenes, patches, words: captions.map((tok, i) => ({ text: tok.text, onsetMs: onsets[i] })) }),
  );

  // 4. Layout, then explicit coordinates from overrides win.
  for (const sc of scenes) {
    notes.push(...layoutScene(sc));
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
      // The pose a character ends the scene in (after its beats) carries into the next scene.
      const last = ((sc.actions ?? []) as Obj[]).filter((a) => a.who === c.id && a.pose).pop();
      prevPose.set(c.id, (last?.pose as string | undefined) ?? c.pose);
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

export type CaptionLogEntry = { kind: "fixed" | "kept"; reason: string; spoken: string; script: string; atMs: number; sceneId?: string; source?: string };

const captionLogLines = (log: readonly CaptionLogEntry[]): string[] =>
  log.length === 0
    ? ["- captions match the narration word for word"]
    : log.map(
        (e) =>
          `- ${e.kind === "fixed" ? "fixed" : "kept spoken"} ${e.sceneId ? `[${e.sceneId}] ` : ""}@${(e.atMs / 1000).toFixed(2)}s: ` +
          `"${e.spoken}" ⇄ script "${e.script}" (${e.reason}${e.source === "manual" ? ", manual" : ""})`,
      );

export const renderReport = (
  folderId: string,
  musicNote: string,
  report: ConvertReport,
  auditLines: string[],
  captionLog?: readonly CaptionLogEntry[],
): string => {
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
    ...(captionLog ? ["## Captions", "", ...captionLogLines(captionLog), ""] : []),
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
