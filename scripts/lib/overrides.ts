/**
 * Applying overrides.json patches (see OverridesSchema in src/schema.ts).
 * Shared by the converter and by `npm run validate` (which checks the draft *with* its overrides).
 */
import {
  DraftCharacterSchema,
  DraftPropSchema,
  DraftSceneSchema,
  type Issue,
  type Overrides,
  type SceneOverride,
} from "../../src/schema.ts";

type Obj = Record<string, unknown>;

const CHARACTER_LAYOUT_KEYS = ["x", "y", "scale", "flip", "delay"];
const PROP_LAYOUT_KEYS = ["x", "y", "size", "rotation", "delay"];

const pick = (obj: Obj, keys: readonly string[]): Obj =>
  Object.fromEntries(Object.entries(obj).filter(([k]) => keys.includes(k)));

/** Scene ids that a patch may target: draft ids plus split halves ("s4b"). */
export const isKnownSceneTarget = (id: string, sceneIds: readonly string[]) =>
  sceneIds.includes(id) || (id.endsWith("b") && sceneIds.includes(id.slice(0, -1)));

/**
 * Patch one scene in place.
 * - mode "content": everything except images (before layout), optionally limited to `allowed` keys.
 * - mode "layout": only coordinates of keyed character/prop patches, plus full character/prop arrays
 *   (after layout, so explicit positions win).
 * Returns human-readable notes for patch targets that do not exist.
 */
export const patchScene = (
  scene: Obj,
  patch: SceneOverride | undefined,
  mode: "content" | "layout",
  allowed?: { scene: readonly string[]; character: readonly string[]; prop: readonly string[] },
): string[] => {
  if (!patch) return [];
  const notes: string[] = [];
  const sceneId = String(scene.id);
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined || key === "images") continue;
    if (key === "characters" || key === "props") {
      const isChar = key === "characters";
      const idKey = isChar ? "id" : "name";
      const layoutKeys = isChar ? CHARACTER_LAYOUT_KEYS : PROP_LAYOUT_KEYS;
      const allowedKeys = allowed ? (isChar ? allowed.character : allowed.prop) : undefined;
      if (Array.isArray(value)) {
        const list = structuredClone(value) as Obj[];
        scene[key] = allowedKeys ? list.map((item) => pick(item, allowedKeys)) : list;
        continue;
      }
      const items = (scene[key] as Obj[] | undefined) ?? [];
      for (const [target, itemPatch] of Object.entries(value as Record<string, Obj>)) {
        const hits = items.filter((item) => item[idKey] === target);
        if (hits.length === 0) {
          if (mode === "content") notes.push(`${sceneId}: override targets missing ${isChar ? "character" : "prop"} "${target}"`);
          continue;
        }
        const keys = mode === "layout" ? layoutKeys : allowedKeys;
        const applied = keys ? pick(itemPatch, keys) : itemPatch;
        for (const hit of hits) Object.assign(hit, structuredClone(applied));
      }
      continue;
    }
    if (mode === "layout") continue;
    if (allowed && !allowed.scene.includes(key)) continue;
    scene[key] = structuredClone(value);
  }
  return notes;
};

/** The draft as validated: draft.json with the content parts of overrides.json applied. */
export const effectiveDraft = (raw: unknown, overrides: Overrides | undefined): { draft: unknown; issues: Issue[] } => {
  if (!overrides || !raw || typeof raw !== "object") return { draft: raw, issues: [] };
  const draft = structuredClone(raw) as Obj;
  const issues: Issue[] = [];
  const s = overrides.script;
  if (s) {
    for (const key of ["id", "title", "year", "facts"] as const) {
      if (s[key] !== undefined) draft[key] = structuredClone(s[key]);
    }
  }
  const scenes = Array.isArray(draft.scenes) ? (draft.scenes as Obj[]) : [];
  const ids = scenes.map((sc) => String(sc.id));
  const allowed = {
    scene: Object.keys(DraftSceneSchema.shape),
    character: Object.keys(DraftCharacterSchema.shape),
    prop: Object.keys(DraftPropSchema.shape),
  };
  for (const [id, patch] of Object.entries(overrides.scenes ?? {})) {
    if (!isKnownSceneTarget(id, ids)) {
      issues.push({ level: "error", path: `scenes[${id}]`, message: "overrides a scene that is not in draft.json" });
      continue;
    }
    const scene = scenes.find((sc) => sc.id === id);
    if (!scene) continue; // split half: validated after conversion
    for (const note of patchScene(scene, patch, "content", allowed)) {
      issues.push({ level: "error", path: `scenes[${id}]`, message: note.replace(/^\S+: /, "") });
    }
  }
  return { draft, issues };
};
