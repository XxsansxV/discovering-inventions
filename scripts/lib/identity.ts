/**
 * Visual identity pass (REFACTOR_NOTES item 8), run by the converter after compositions and
 * before layout. Pure: scenes in, scenes changed in place, report notes out.
 *
 * - V16 story beats → chapters: one accent and one mood grade per chapter.
 * - V8 text layers: the headline (merged with the year stamp into a chapter card) only where a
 *   chapter starts; callouts there wait until the card has gone; at most two text layers at once.
 * - V13 camera: motivated moves (trackWith, tiltUp, snapZoom, whipTo) instead of alternating zooms.
 * - V7 backgrounds: a repeated set alternates its mirrored variant.
 * - V17 FX: no decorative sparkle; speed lines only where something moves (moving things get
 *   real trails from the renderer).
 * Anything set explicitly in overrides.json wins.
 */
import { PROP_BOUNDS } from "../../src/props/bounds.ts";
import { PROP_META } from "../../src/props/meta.ts";
import { CHAPTER_CARD_MS } from "../../src/layout/stage.ts";
import type { Mood, StoryBeat } from "../../src/catalog.ts";

type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const BOUNDS = PROP_BOUNDS;

/** Chapter look per story beat (V16). The loop matches the hook so the replay is seamless. */
export const BEAT_STYLE: Record<StoryBeat, { accent: "amber" | "teal" | "coral"; mood: Mood }> = {
  hook: { accent: "coral", mood: "full" },
  setup: { accent: "amber", mood: "neutral" },
  problem: { accent: "teal", mood: "cool" },
  attempt: { accent: "coral", mood: "warning" },
  breakthrough: { accent: "amber", mood: "spotlight" },
  impact: { accent: "teal", mood: "full" },
  loop: { accent: "coral", mood: "full" },
};

const MOVING = new Set(["walkTo", "ride", "move"]);
const V13 = new Set(["tiltUp", "trackWith", "snapZoom", "whipTo"]);

const faces = (sc: Obj): string[] => ((sc.characters ?? []) as Obj[]).map((c) => String(c.face ?? ""));
const poses = (sc: Obj): string[] => ((sc.characters ?? []) as Obj[]).map((c) => String(c.pose ?? ""));
const isBreak = (sc: Obj) => (sc.fx ?? []).includes("eureka") || faces(sc).includes("eureka");
const isProblem = (sc: Obj) =>
  faces(sc).some((f) => f === "worried") || poses(sc).includes("fail") || (sc.gag !== null && typeof sc.gag === "object");
const isAttempt = (sc: Obj) => (sc.yearStamp !== null && sc.yearStamp !== undefined) || poses(sc).includes("build");
const isImpact = (sc: Obj) => faces(sc).includes("happy") || poses(sc).includes("celebrate");
const stampKey = (sc: Obj): string | undefined =>
  sc.yearStamp === null || sc.yearStamp === undefined ? undefined : JSON.stringify(sc.yearStamp);

/** Story beat per scene: authored beats win; otherwise inferred from position and cues. */
export const inferBeats = (scenes: Obj[]): StoryBeat[] => {
  const n = scenes.length;
  const beats: StoryBeat[] = new Array(n).fill("setup");
  const isHalf = (i: number) => i > 0 && String(scenes[i].id) === `${scenes[i - 1].id}b`;
  let breakAt = scenes.findIndex((sc, i) => i > 0 && i < n - 1 && !isHalf(i) && isBreak(sc));
  if (breakAt < 0) breakAt = scenes.findIndex((sc, i) => i >= n * 0.45 && i < n - 1 && !isHalf(i) && isImpact(sc));
  if (breakAt < 0) breakAt = Math.max(1, Math.min(n - 2, Math.round(n * 0.55)));
  while (breakAt > 1 && isHalf(breakAt)) breakAt--;
  let phase: StoryBeat = "setup";
  let sticky = false;
  let lastStamp: string | undefined;
  scenes.forEach((sc, i) => {
    const authored = sc.beat as StoryBeat | undefined;
    const half = i > 0 && String(sc.id) === `${scenes[i - 1].id}b`;
    // An authored beat carries on until a new year, a happy/celebrate cue or the last scene.
    const carry = sticky && i < n - 1 && !(stampKey(sc) && stampKey(sc) !== lastStamp) && !isImpact(sc);
    if (!authored && !half && !carry) sticky = false;
    if (authored) {
      phase = authored;
      sticky = authored !== "hook" && authored !== "loop";
    } else if (half) {
      // A split half continues its sentence: same beat as its first half.
    } else if (carry) {
      // keep the authored beat
    } else if (i === 0) {
      phase = "hook";
    } else if (i === n - 1 && n > 1) {
      phase = "loop";
    } else if (i < breakAt) {
      if (phase === "hook") phase = "setup";
      if (phase === "setup" && isProblem(sc)) phase = "problem";
      else if (phase === "problem" && isAttempt(sc)) phase = "attempt";
    } else if (i === breakAt) {
      phase = "breakthrough";
    } else if (phase === "breakthrough") {
      const stamp = stampKey(sc);
      if ((stamp && stamp !== lastStamp) || isImpact(sc)) phase = "impact";
    } else if (phase === "hook" || phase === "setup" || phase === "problem" || phase === "attempt") {
      phase = "impact";
    }
    beats[i] = phase;
    lastStamp = stampKey(sc) ?? lastStamp;
  });
  return beats;
};

/** Scene ids → "s2–s3" style ranges for the report. */
const span = (ids: string[]) => (ids.length === 1 ? ids[0] : `${ids[0]}–${ids[ids.length - 1]}`);

export type IdentityInput = {
  scenes: Obj[];
  /** overrides.json scene patches, by id (explicit fields win). */
  patches: Record<string, Obj>;
  /** Caption tokens with absolute onsets (for snapZoom timing). */
  words: { text: string; onsetMs: number }[];
};

export const applyIdentity = ({ scenes, patches, words }: IdentityInput): string[] => {
  const notes: string[] = [];
  const patchOf = (sc: Obj): Obj => patches[sc.id] ?? patches[String(sc.id).replace(/[ab]$/, "")] ?? {};

  // 1. Beats and chapters (V16).
  const beats = inferBeats(scenes);
  const starts: boolean[] = [];
  let lastStamp: string | undefined;
  scenes.forEach((sc, i) => {
    sc.beat = beats[i];
    const stamp = stampKey(sc);
    starts.push(i === 0 || beats[i] !== beats[i - 1] || (stamp !== undefined && stamp !== lastStamp));
    lastStamp = stamp ?? lastStamp;
  });
  const chapters: { beat: StoryBeat; ids: string[]; start: number }[] = [];
  scenes.forEach((sc, i) => {
    if (starts[i]) chapters.push({ beat: beats[i], ids: [], start: i });
    chapters[chapters.length - 1].ids.push(sc.id);
  });
  notes.push(`chapters: ${chapters.map((c) => `${span(c.ids)} ${c.beat}`).join(" · ")}`);

  // 2. One accent and one mood per chapter.
  let recoloured = 0;
  scenes.forEach((sc, i) => {
    const style = BEAT_STYLE[beats[i]];
    const patch = patchOf(sc);
    if (patch.accent === undefined && sc.accent !== style.accent) {
      sc.accent = style.accent;
      recoloured++;
    }
    if (patch.mood === undefined) sc.mood = style.mood;
  });
  if (recoloured) notes.push(`accent: one per chapter (${recoloured} scene(s) changed)`);

  // 3. Text layers (V8): the chapter card is the start's headline + year stamp; nothing elsewhere.
  const cut: string[] = [];
  const delayed: string[] = [];
  chapters.forEach((ch) => {
    const members = ch.ids.map((id) => scenes.find((s) => s.id === id)!);
    // A chapter start without a headline stays without one: a later scene's headline describes
    // that later scene, not this one (the year stamp alone still makes a card).
    members.forEach((m, k) => {
      const patch = patchOf(m);
      const keep = k === 0 && ch.beat !== "loop";
      if (!keep && patch.text === undefined && m.text?.length) {
        delete m.text;
        cut.push(m.id);
      }
      if (!keep && patch.yearStamp === undefined && m.yearStamp !== null && m.yearStamp !== undefined) m.yearStamp = null;
    });
  });
  // Callouts wait for the card to leave (captions + one more text layer at most).
  scenes.forEach((sc, i) => {
    const card = Boolean(sc.text?.length) || (sc.yearStamp !== null && sc.yearStamp !== undefined);
    if (!card || beats[i] === "hook" || !sc.callouts?.length) return;
    const dur = sc.endMs - sc.startMs;
    if (dur >= CHAPTER_CARD_MS + 700 || patchOf(sc).text !== undefined) {
      for (const c of sc.callouts as Obj[]) c.atMs = Math.max(c.atMs ?? 0, CHAPTER_CARD_MS + 150);
      delayed.push(sc.id);
    } else {
      delete sc.text; // too short for both: the callouts explain the part, the caption the rest
      sc.yearStamp = null;
      cut.push(sc.id);
    }
  });
  if (cut.length) notes.push(`headlines only on chapter starts: removed from ${cut.join(", ")}`);
  if (delayed.length) notes.push(`callouts wait for the chapter card in ${delayed.join(", ")}`);

  // 4. Camera (V13): motivated moves; authored V13 moves and override cameras win.
  // A tilt is a reveal: at most one per chapter and two per episode.
  const chapterOf: number[] = [];
  starts.forEach((s, i) => chapterOf.push(s ? i : chapterOf[i - 1]));
  const tilts: number[] = [];
  let prevCamera = "";
  let prevSpeaker = "";
  scenes.forEach((sc, i) => {
    const patch = patchOf(sc);
    const speaker = String(sc.speaker ?? "host");
    const actions = (sc.actions ?? []) as Obj[];
    const dur = sc.endMs - sc.startMs;
    let pick: string | undefined;
    let why = "";
    if (patch.camera !== undefined || V13.has(sc.camera) || i === 0) {
      pick = undefined; // keep (the hook's opening frame must match the loop ending)
    } else if (actions.some((a) => MOVING.has(a.do) && (a.do !== "ride" || a.toX !== undefined))) {
      pick = "trackWith";
      why = "follows the movement";
    } else if (
      ["heroObjectCloseup", "presenter"].includes(sc.composition) &&
      isTall(sc) &&
      dur >= 2000 &&
      tilts.length < 2 &&
      !tilts.some((k) => chapterOf[k] === chapterOf[i])
    ) {
      pick = "tiltUp";
      why = "rises over a tall subject";
      tilts.push(i);
    } else if (starts[i] && beats[i] === "breakthrough" && dur >= 1600) {
      pick = "snapZoom";
      why = "breakthrough";
      sc.cameraAtMs = accentMs(sc, words);
    } else if (
      i > 0 &&
      speaker !== prevSpeaker &&
      sc.background === scenes[i - 1].background &&
      ((scenes[i - 1].characters ?? []) as Obj[]).some((c) => c.id === speaker) &&
      prevCamera !== "whipTo"
    ) {
      pick = "whipTo";
      why = `turns to ${speaker}`;
      sc.cameraAtMs = 0;
    } else if (V13.has(prevCamera) || sc.camera === prevCamera || !sc.camera) {
      pick = prevCamera === "pushIn" ? "pullOut" : "pushIn";
    }
    if (pick && pick !== sc.camera) {
      if (why) notes.push(`${sc.id}: camera ${pick} (${why})`);
      sc.camera = pick;
    }
    if (sc.camera !== "snapZoom" && sc.camera !== "whipTo") delete sc.cameraAtMs;
    prevCamera = sc.camera;
    prevSpeaker = speaker;
  });

  // 5. Background variants (V7): each new visit to a set alternates its mirrored arrangement.
  const visits = new Map<string, number>();
  scenes.forEach((sc, i) => {
    if (patchOf(sc).variant !== undefined) return;
    if (i === 0 || scenes[i - 1].background !== sc.background) visits.set(sc.background, (visits.get(sc.background) ?? -1) + 1);
    const v = (visits.get(sc.background) ?? 0) % 2;
    if (v) sc.variant = v;
    else delete sc.variant;
  });

  // 6. FX (V17): no decorative sparkle; speed lines only with real movement.
  const dropped: string[] = [];
  for (const sc of scenes) {
    if (patchOf(sc).fx !== undefined || !sc.fx?.length) continue;
    const moves = ((sc.actions ?? []) as Obj[]).some((a) => MOVING.has(a.do));
    const before = sc.fx.length;
    sc.fx = (sc.fx as string[]).filter((f) => f !== "sparkle" && (f !== "speedLines" || moves));
    if (sc.fx.length < before) dropped.push(sc.id);
    if (sc.fx.length === 0) delete sc.fx;
  }
  if (dropped.length) notes.push(`decorative fx removed (sparkle, still speed lines) in ${dropped.join(", ")}`);

  return notes;
};

/** A hero tall enough for a tilt: tall in real life (≥ 1.2 m) and drawn taller than wide. */
const isTall = (sc: Obj): boolean => {
  const hero = ((sc.props ?? []) as Obj[])[0];
  const b = hero && BOUNDS[hero.name];
  if (!hero) return false;
  const cm = PROP_META[hero.name as keyof typeof PROP_META]?.worldCm ?? 0;
  return Boolean(b && cm >= 120 && b[3] - b[1] >= 0.8 && (b[3] - b[1]) / (b[2] - b[0]) >= 1.05);
};

/** The scene's accent moment: its first beat, else the longest word in its middle stretch. */
const accentMs = (sc: Obj, words: { text: string; onsetMs: number }[]): number => {
  const first = ((sc.actions ?? []) as Obj[])[0]?.atMs ?? (sc.gag && typeof sc.gag === "object" ? sc.gag.atMs : undefined);
  if (typeof first === "number") return first;
  const inside = words.filter((w) => w.onsetMs >= sc.startMs + 250 && w.onsetMs <= sc.endMs - 500);
  if (!inside.length) return Math.round((sc.endMs - sc.startMs) * 0.4);
  const best = inside.reduce((a, b) => (b.text.replace(/\W/g, "").length > a.text.replace(/\W/g, "").length ? b : a));
  return Math.max(0, Math.round(best.onsetMs - sc.startMs));
};
