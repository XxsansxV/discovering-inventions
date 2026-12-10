/**
 * Generates REFERENCE.md (REFACTOR_NOTES W19): what the engine actually supports, read from the
 * code, so the docs can never claim a feature that does not exist.
 *
 *   npm run reference            # write REFERENCE.md
 *   npm run reference -- --check # fail when REFERENCE.md is stale (CI)
 *
 * Sources: src/catalog.ts, src/schema.ts (field types + JSDoc), src/props/meta.ts + bounds.json,
 * src/figures.ts, src/scene/{staging,gags}.ts, src/layout/{stage,compositions}.ts, src/theme.ts,
 * public/music/licenses.md, package.json.
 */
import fs from "node:fs";
import path from "node:path";
import * as C from "../src/catalog.ts";
import * as S from "../src/schema.ts";
import { PROP_META, PROP_DISPLAY_CAP } from "../src/props/meta.ts";
import { FIGURES } from "../src/figures.ts";
import { ACTION_LABELS } from "../src/scene/staging.ts";
import { GAG_LABELS } from "../src/scene/gags.ts";
import { COMPOSITION_LABELS } from "../src/layout/compositions.ts";
import { HUD, SHOT_SCALE } from "../src/layout/stage.ts";
import { COLORS, LAYOUT, SPRINGS, STROKES } from "../src/theme.ts";
import { musicCredit } from "./lib/episodes.ts";

const ROOT = path.join(import.meta.dirname, "..");
const OUT = path.join(ROOT, "REFERENCE.md");
const SCHEMA_SRC = fs.readFileSync(path.join(ROOT, "src", "schema.ts"), "utf8");
const BOUNDS: Record<string, [number, number, number, number]> = JSON.parse(
  fs.readFileSync(path.join(ROOT, "src", "props", "bounds.json"), "utf8"),
);

/* ---------------- zod → readable type ---------------- */

type Z = { def: Record<string, unknown> & { type: string }; shape?: Record<string, Z> };

/** Catalog arrays by their sorted values, so an enum prints as "see poses" instead of 16 values. */
const CATALOG_NAMES = new Map<string, string>(
  (
    [
      ["BACKGROUND_NAMES", "background"],
      ["POSE_NAMES", "pose"],
      ["FACE_NAMES", "face"],
      ["ACCESSORY_NAMES", "accessory"],
      ["PROP_NAMES", "prop"],
      ["TRANSITION_NAMES", "transition"],
      ["FX_NAMES", "fx"],
      ["FIGURE_PRESETS", "figure"],
      ["COMPOSITION_NAMES", "composition"],
      ["GAG_NAMES", "gag"],
      ["PROP_STATES", "prop state"],
      ["HAIR_STYLES", "hair"],
      ["OUTFITS", "outfit"],
    ] as const
  ).map(([k, label]) => [JSON.stringify([...(C[k] as readonly string[])].sort()), label]),
);

const typeOf = (z: Z): string => {
  const d = z.def;
  switch (d.type) {
    case "optional":
    case "nullable":
    case "default":
      return typeOf(d.innerType as Z) + (d.type === "nullable" ? " \\| null" : "");
    case "enum": {
      const values = Object.values(d.entries as Record<string, string>);
      const named = CATALOG_NAMES.get(JSON.stringify([...values].sort()));
      return named ? `${named} (§ catalog)` : values.map((v) => `\`${v}\``).join(" \\| ");
    }
    case "literal":
      return (d.values as unknown[]).map((v) => `\`${JSON.stringify(v)}\``).join(" \\| ");
    case "array":
      return `${typeOf(d.element as Z)}[]`;
    case "tuple":
      return `[${(d.items as Z[]).map(typeOf).join(", ")}]`;
    case "union": {
      const options = d.options as Z[];
      if (options.every((o) => o.shape && "do" in o.shape)) return "action (§ Actions)";
      return [...new Set(options.map(typeOf))].join(" \\| ");
    }
    case "record":
      return `{ ${typeOf(d.keyType as Z)}: ${typeOf(d.valueType as Z)} }`;
    case "object": {
      const keys = Object.keys(z.shape ?? {});
      if ("narration" in (z.shape ?? {})) return "scene (table below)";
      if ("pose" in (z.shape ?? {}) && "figure" in (z.shape ?? {})) return "character (table below)";
      return `{ ${keys.join(", ")} }`;
    }
    case "pipe":
      return typeOf(d.in as Z);
    default:
      return d.type;
  }
};
const isOptional = (z: Z): boolean => ["optional", "default"].includes(z.def.type) || (z.def.type === "nullable" && isOptional(z.def.innerType as Z));

/** JSDoc comments of the fields inside `const <name> = …({ … })` in schema.ts. */
const fieldDocs = (constName: string): Record<string, string> => {
  const start = SCHEMA_SRC.search(new RegExp(`const ${constName}\\b[^=]*=`));
  if (start < 0) return {};
  const open = SCHEMA_SRC.indexOf("{", start);
  let depth = 0;
  let end = open;
  for (; end < SCHEMA_SRC.length; end++) {
    if (SCHEMA_SRC[end] === "{") depth++;
    else if (SCHEMA_SRC[end] === "}" && --depth === 0) break;
  }
  const body = SCHEMA_SRC.slice(open, end);
  const docs: Record<string, string> = {};
  for (const m of body.matchAll(/\/\*\*([\s\S]*?)\*\/\s*\n\s*(\w+)\??:/g)) {
    docs[m[2]] = m[1].replace(/\n\s*\*\s?/g, " ").replace(/\s+/g, " ").trim();
  }
  return docs;
};

const fieldTable = (schema: Z, ...docSources: string[]): string => {
  const docs = Object.assign({}, ...docSources.map(fieldDocs));
  const rows = Object.entries(schema.shape ?? {}).map(
    ([k, z]) => `| \`${k}\` | ${isOptional(z) ? "" : "yes"} | ${typeOf(z)} | ${(docs[k] ?? "").replace(/\|/g, "\\|")} |`,
  );
  return ["| Field | Required | Type | Notes |", "|---|---|---|---|", ...rows].join("\n");
};

/* ---------------- sections ---------------- */

const list = (values: readonly string[]) => values.map((v) => `\`${v}\``).join(", ");
const pct = (f: number) => `${Math.round(f * 1000) / 10} %`;

const capabilities = (m: (typeof PROP_META)[keyof typeof PROP_META]) => {
  const c: string[] = [];
  if (m.holdable) c.push(m.holdable.hands === 2 ? "hold (2 hands)" : "hold");
  if (m.rideable) c.push(m.rideable.crank ? "ride (pedals)" : "ride");
  if (m.workstation) c.push("workstation");
  if (m.pullable) c.push("pullable");
  if (m.tether) c.push("tether");
  if (m.shudderOnGag) c.push("shudders on gag");
  if (m.focus) c.push("focus");
  if (m.diagramHalo) c.push("halo");
  return c.join(", ");
};

const figureModules = (f: (typeof FIGURES)[keyof typeof FIGURES]): string => {
  const parts: string[] = [];
  for (const k of ["hair", "facialHair", "build", "height", "outfit"] as const) {
    const v = f[k];
    if (v && v !== "none" && v !== "regular") parts.push(`${k} ${v}`);
  }
  if (f.accessories?.length) parts.push(f.accessories.join(", "));
  return parts.join(" · ");
};

const scripts = (): string => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")) as { scripts: Record<string, string> };
  return Object.entries(pkg.scripts)
    .map(([k, v]) => `| \`npm run ${k}\` | \`${v.replace(/\|/g, "\\|")}\` |`)
    .join("\n");
};

const music = (): string => {
  const dir = path.join(ROOT, "public", "music");
  return fs
    .readdirSync(dir)
    .filter((f) => /^[a-z]+-\d{2}\.mp3$/.test(f))
    .sort()
    .map((f) => {
      const id = f.slice(0, -4);
      const c = musicCredit(id);
      return `| \`${id}\` | ${id.split("-")[0]} | ${c ? `${c.title} · ${c.author} · ${c.license}` : "**not in licenses.md**"} |`;
    })
    .join("\n");
};

export const renderReference = (): string =>
  [
    "# REFERENCE.md: what the engine supports",
    "",
    "<!-- Generated by `npm run reference` from the code (catalog, schema, prop metadata, figures, staging, layout, theme). Do not edit: change the code and regenerate. CI runs `npm run reference -- --check`. -->",
    "",
    "Everything listed here is implemented; anything not listed is not. Rules and identity: [AGENTS.md](./AGENTS.md). Workflow: [PRODUCTION_GUIDE.md](./PRODUCTION_GUIDE.md).",
    "",
    "## 1. Frame",
    "",
    `- ${LAYOUT.width}×${LAYOUT.height}, ${LAYOUT.fps} fps, H.264 \`yuv420p\`. Duration = voice length + tail (0.5 s default, \`tailSec\`).`,
    `- Platform safe zones: top ${pct(LAYOUT.safe.top)}, bottom ${pct(LAYOUT.safe.bottom)}, right ${pct(LAYOUT.safe.right)}, left ${pct(LAYOUT.safe.left)}.`,
    `- HUD bands (fractions of height, \`src/layout/stage.ts\`): year stamp centred at ${HUD.yearStampCenterY}; headline top ${HUD.keyTextTop} (${HUD.keyTextTopWithYearStamp} under a year stamp); caption slot top ${HUD.captionTop}; stage from ${HUD.stageTop} to ${1 - LAYOUT.safe.bottom}. Ground line ${LAYOUT.groundY}.`,
    `- Shot zoom: ${Object.entries(SHOT_SCALE).map(([k, v]) => `\`${k}\` ${v}×`).join(", ")}. Camera moves: ${list(C.CAMERA_MOVES)}.`,
    `- Colours: ${Object.entries(COLORS).map(([k, v]) => `\`${k}\` ${v}`).join(", ")}. Scene accents: ${list(C.ACCENT_NAMES)}.`,
    `- Strokes (px): ${Object.entries(STROKES).map(([k, v]) => `${k} ${v}`).join(", ")}. Springs: ${list(Object.keys(SPRINGS))} (no others).`,
    "",
    "## 2. Catalog",
    "",
    `- **background:** ${list(C.BACKGROUND_NAMES)}`,
    `- **pose:** ${list(C.POSE_NAMES)}`,
    `- **face:** ${list(C.FACE_NAMES)}`,
    `- **accessory:** ${list(C.ACCESSORY_NAMES)} (\`glasses\` = the host)`,
    `- **hair:** ${list(C.HAIR_STYLES)} · **facialHair:** ${list(C.FACIAL_HAIR)} · **build:** ${list(C.BUILDS)} · **height:** ${list(C.HEIGHTS)} · **outfit:** ${list(C.OUTFITS)}`,
    `- **transition:** ${list(C.TRANSITION_NAMES)} · **fx:** ${list(C.FX_NAMES)} · **prop enter:** ${list(C.PROP_ENTERS)} · **placement:** ${list(C.PROP_PLACEMENTS)}`,
    `- **music mood:** ${list(C.MUSIC_MOODS)} · **lang:** ${list(C.SCRIPT_LANGS)} · **image treatment:** ${list(C.IMAGE_TREATMENTS)}`,
    "",
    "### Figures (`figure` presets, `src/figures.ts`)",
    "",
    "| Preset | Who | Modules |",
    "|---|---|---|",
    ...C.FIGURE_PRESETS.map((f) => `| \`${f}\` | ${FIGURES[f].label} | ${figureModules(FIGURES[f])} |`),
    "",
    "### Props (`src/props/meta.ts`)",
    "",
    `Art height is measured from the drawing (\`npm run props:measure\`). Display size = \`size\` × heroBoost, capped at ${PROP_DISPLAY_CAP} px (hero props of a composition may reach 600 px).`,
    "",
    "| Prop | Placement | heroBoost | Can | States | Art height |",
    "|---|---|---|---|---|---|",
    ...C.PROP_NAMES.map((n) => {
      const m = PROP_META[n];
      const b = BOUNDS[n];
      return `| \`${n}\` | ${m.defaultPlacement} | ${m.heroBoost} | ${capabilities(m)} | ${(m.states ?? []).join(" / ")} | ${b ? pct(b[3] - b[1]) : "?"} |`;
    }),
    "",
    "### Actions (`actions[].do`, `src/scene/staging.ts`)",
    "",
    "Drafts and overrides anchor a beat to a narration word (`\"at\": \"word:<kata>\"`); scripts use `atMs` (scene-relative).",
    "",
    "| do | Effect |",
    "|---|---|",
    ...C.ACTION_KINDS.map((a) => `| \`${a}\` | ${ACTION_LABELS[a]} |`),
    "",
    "### Compositions (`composition`, `src/layout/compositions.ts`)",
    "",
    "The converter picks one when a scene has none. Unmet needs fall back to the generic layout.",
    "",
    "| composition | Layout |",
    "|---|---|",
    ...C.COMPOSITION_NAMES.map((c) => `| \`${c}\` | ${COMPOSITION_LABELS[c]} |`),
    "",
    "### Gags (`gag.type`, `src/scene/gags.ts`)",
    "",
    "At most one per video in practice (the schema allows two). Free text does nothing.",
    "",
    "| type | Beat |",
    "|---|---|",
    ...C.GAG_NAMES.map((g) => `| \`${g}\` | ${GAG_LABELS[g]} |`),
    "",
    "### Music (`public/music/`, credits from `licenses.md`)",
    "",
    "| Track | Mood | Credit |",
    "|---|---|---|",
    music(),
    "",
    "## 3. Files and fields (`src/schema.ts`)",
    "",
    "### draft.json (from ChatGPT)",
    "",
    fieldTable(S.DraftSchema as unknown as Z, "DraftSchema"),
    "",
    "Scene:",
    "",
    fieldTable(S.DraftSceneSchema as unknown as Z, "DraftSceneSchema"),
    "",
    "Character (draft and script share these, the script adds coordinates):",
    "",
    fieldTable(S.ScriptCharacterSchema as unknown as Z, "characterBase", "ScriptCharacterSchema"),
    "",
    "Prop (script; drafts give only `name`, `enter`, `color`, `placement`, `state`):",
    "",
    fieldTable(S.ScriptPropSchema as unknown as Z, "ScriptPropSchema"),
    "",
    "### overrides.json (our fixes, applied by `npm run convert`)",
    "",
    fieldTable(S.OverridesSchema as unknown as Z, "OverridesSchema"),
    "",
    "### script.json (generated; legacy episodes are hand-written)",
    "",
    fieldTable(S.ScriptSchema as unknown as Z, "ScriptSchema"),
    "",
    "Scene:",
    "",
    fieldTable(S.ScriptSceneSchema as unknown as Z, "ScriptSceneSchema"),
    "",
    "## 4. Commands (`package.json`)",
    "",
    "| Command | Runs |",
    "|---|---|",
    scripts(),
    "",
  ].join("\n");

if (import.meta.url === `file://${process.argv[1]}`) {
  const text = renderReference();
  if (process.argv.includes("--check")) {
    if (!fs.existsSync(OUT) || fs.readFileSync(OUT, "utf8") !== text) {
      console.error("REFERENCE.md is out of date: run npm run reference");
      process.exit(1);
    }
    console.log("REFERENCE.md is up to date.");
  } else {
    fs.writeFileSync(OUT, text);
    console.log("REFERENCE.md regenerated.");
  }
}
