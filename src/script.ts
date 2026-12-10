import type { CaptionToken } from "./components/Caption/Caption";
import type { ScriptLang } from "./catalog";
import type { Script } from "./schema";

/*
 * Script types are inferred from the runtime zod schemas in ./schema.ts (single source of truth).
 * Import them from here or from ./schema; enumerated values live in ./catalog.ts.
 */
export type {
  Script,
  ScriptCallout,
  ScriptCharacter,
  ScriptImage,
  ScriptProp,
  ScriptScene,
  YearStampValue,
} from "./schema";
export { resolveYearStamp } from "./schema";
export type { ScriptLang };

export const DEFAULT_SCRIPT_LANG: ScriptLang = "id";

/**
 * Format numeric quantities for on-screen display according to script language.
 * Indonesian (`id`) uses dot for thousands and comma for decimals (e.g. `1.500`, `3,14`).
 * Note: 4-digit calendar years on YearStamp remain plain digits (`1968`, `3500 SM`).
 */
export const formatLocalizedNumber = (
  value: number,
  lang: ScriptLang = DEFAULT_SCRIPT_LANG,
): string => new Intl.NumberFormat(lang === "en" ? "en-US" : "id-ID").format(value);

export type VideoProps = {
  script: Script;
};

/**
 * Resolve a script asset reference to a public-relative path.
 * Bare filenames and `assets/...` references are looked up in `videos/<script-id>/`,
 * while shared paths like `music/...` or `videos/...` are resolved from `public/`.
 */
export const resolveAssetPath = (scriptId: string, file: string): string => {
  if (/^(https?:|data:|blob:)/.test(file)) return file;
  if (file.startsWith("/")) return file.slice(1);
  if (file.startsWith("assets/")) return `videos/${scriptId}/${file}`;
  if (file.includes("/")) return file;
  return `videos/${scriptId}/${file}`;
};

export const msToFrames = (ms: number, fps: number): number =>
  Math.round((ms / 1000) * fps);

/** Non-fatal checks. Returned issues are logged, never thrown. */
export const validateScript = (script: Script): string[] => {
  const issues: string[] = [];
  if (script.lang !== undefined && script.lang !== "id" && script.lang !== "en") {
    issues.push(`unsupported lang "${String(script.lang)}" (expected "id" or "en")`);
  }
  if (!script.scenes || script.scenes.length === 0) {
    issues.push("script has no scenes");
    return issues;
  }

  let previousEnd = -1;
  script.scenes.forEach((scene, index) => {
    if (scene.startMs < 0 || scene.endMs <= scene.startMs) {
      issues.push(`scene ${scene.id}: invalid startMs/endMs`);
    }
    if (scene.endMs - scene.startMs > 5000) {
      issues.push(`scene ${scene.id}: longer than 5 s (${scene.endMs - scene.startMs} ms)`);
    }
    if (scene.startMs < previousEnd - 1) {
      issues.push(`scene ${scene.id}: overlaps the previous scene`);
    }
    if (previousEnd >= 0 && scene.startMs > previousEnd + 1) {
      issues.push(`scene ${scene.id}: gap of ${scene.startMs - previousEnd} ms before it`);
    }
    if (index === 0 && scene.startMs > 1) {
      issues.push("first scene does not start at 0 ms");
    }
    if (scene.text?.some((line) => line.trim().split(/\s+/).length > 7)) {
      issues.push(`scene ${scene.id}: on-screen text has more than 7 words`);
    }
    if (!scene.characters || scene.characters.length === 0) {
      issues.push(`scene ${scene.id}: no characters`);
    }
    previousEnd = scene.endMs;
  });

  return issues;
};

export type { CaptionToken };
