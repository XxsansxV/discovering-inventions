#!/usr/bin/env node
/**
 * Syncs the KATALOG block in CHATGPT_PROMPT.md from src/catalog.ts (the single source of
 * every allowed enum value, also used by the zod schemas in src/schema.ts).
 *
 * Usage:
 *   npm run catalog            # regenerate KATALOG block in CHATGPT_PROMPT.md
 *   npm run catalog -- --check # fail (exit 1) if CHATGPT_PROMPT.md is out of sync
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as C from "../src/catalog.ts";
import { PROP_META } from "../src/props/meta.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..");
const PROMPT_PATH = path.join(REPO_ROOT, "CHATGPT_PROMPT.md");

const START_MARKER = "<!-- CATALOG:START -->";
const END_MARKER = "<!-- CATALOG:END -->";

/** Wrap a comma-separated list neatly to ~92 chars with 2-space continuation indent. */
function formatLine(label, items, maxLen = 92) {
  const prefix = `- ${label}: `;
  const lines = [];
  let current = prefix;

  items.forEach((item, idx) => {
    const token = idx === items.length - 1 ? item : `${item},`;
    const sep = current === prefix ? "" : " ";
    if (current !== prefix && current.length + sep.length + token.length > maxLen) {
      lines.push(current);
      current = `  ${token}`;
    } else {
      current += `${sep}${token}`;
    }
  });
  lines.push(current);
  return lines.join("\n");
}

function buildCatalogBlock() {
  const backgrounds = [...C.BACKGROUND_NAMES];
  const poses = [...C.POSE_NAMES];
  const faces = [...C.FACE_NAMES];
  const accessoriesRaw = [...C.ACCESSORY_NAMES];
  const props = [...C.PROP_NAMES];
  const enters = [...C.PROP_ENTERS];
  const accents = [...C.ACCENT_NAMES];
  const cameras = [...C.CAMERA_MOVES];
  const shots = [...C.SHOT_NAMES];
  const transitions = [...C.TRANSITION_NAMES];
  const fx = [...C.FX_NAMES];
  const moods = [...C.MUSIC_MOODS];
  const missingTracks = moods.filter(
    (m) => !fs.existsSync(path.join(REPO_ROOT, "public", "music")) ||
      !fs.readdirSync(path.join(REPO_ROOT, "public", "music")).some((f) => f.startsWith(`${m}-`)),
  );
  if (missingTracks.length > 0) {
    console.warn(`Warning: no public/music/<mood>-NN.mp3 track for mood(s): ${missingTracks.join(", ")}`);
  }

  // Put "glasses" first with its host-only note while preserving all AccessoryName values
  const accessories = [
    ...(accessoriesRaw.includes("glasses") ? ["glasses (khusus host)"] : []),
    ...accessoriesRaw.filter((a) => a !== "glasses"),
  ];

  const bgItems = backgrounds.map((b) =>
    b === "space" ? "space (malam)" : b === "exhibitionHall" ? "exhibitionHall (pameran besi-kaca 1850-an)" : b === "hanCourt" ? "hanCourt (istana Tiongkok kuno)" : b,
  );
  const transitionItems = transitions.map((t) => (t === "cut" ? "cut (default)" : t));

  const moodHints = {
    curious: "curious (pembuka/penasaran)",
    tension: "tension (masalah/kegagalan)",
    warm: "warm (penyelesaian)",
  };
  const moodItems = moods.map((m) => moodHints[m] ?? m);

  return [
    formatLine("background", bgItems),
    formatLine("pose", poses),
    formatLine("face", faces),
    formatLine("accessories", accessories),
    formatLine("props", props),
    formatLine("enter (prop)", enters),
    formatLine("accent / color", accents),
    formatLine("camera", cameras),
    formatLine("shot", shots),
    formatLine("transitionOut", transitionItems),
    formatLine("fx", fx.filter((f) => f !== "sparkle")),
    formatLine("beat (opsional)", [...C.STORY_BEATS]),
    formatLine("time", [...C.TIMES_OF_DAY]),
    formatLine("weather", [...C.WEATHERS]),
    formatLine("music mood", moodItems),
    formatLine("figure (tokoh)", [...C.FIGURE_PRESETS]),
    formatLine("hair", [...C.HAIR_STYLES]),
    formatLine("facialHair", [...C.FACIAL_HAIR]),
    formatLine("build", [...C.BUILDS]),
    formatLine("height", [...C.HEIGHTS]),
    formatLine("outfit", [...C.OUTFITS]),
    formatLine("holds (prop bisa dipegang)", props.filter((p) => PROP_META[p]?.holdable)),
    formatLine("rides (prop bisa dinaiki)", props.filter((p) => PROP_META[p]?.rideable)),
    formatLine(
      "state (prop: nilai)",
      props.filter((p) => PROP_META[p]?.states).map((p) => `${p}: ${PROP_META[p].states.join("/")}`),
    ),
    formatLine("actions.do", [...C.ACTION_KINDS]),
    formatLine("composition", [...C.COMPOSITION_NAMES]),
    formatLine("gag.type", [...C.GAG_NAMES]),
  ].join("\n");
}

function main() {
  const checkOnly = process.argv.includes("--check");

  if (!fs.existsSync(PROMPT_PATH)) {
    console.error(`Missing ${path.relative(REPO_ROOT, PROMPT_PATH)}`);
    process.exit(1);
  }

  const content = fs.readFileSync(PROMPT_PATH, "utf8");
  const startMatch = content.match(/^<!-- CATALOG:START -->$/m);
  const endMatch = content.match(/^<!-- CATALOG:END -->$/m);

  if (
    !startMatch ||
    !endMatch ||
    startMatch.index === undefined ||
    endMatch.index === undefined ||
    endMatch.index <= startMatch.index
  ) {
    console.error(
      `Could not find standalone ${START_MARKER} ... ${END_MARKER} marker lines in CHATGPT_PROMPT.md`,
    );
    process.exit(1);
  }

  const startIdx = startMatch.index;
  const endIdx = endMatch.index;

  const generated = buildCatalogBlock();
  const nextContent =
    content.slice(0, startIdx + START_MARKER.length) +
    "\n" +
    generated +
    "\n" +
    content.slice(endIdx);

  if (checkOnly) {
    if (nextContent !== content) {
      console.error("CHATGPT_PROMPT.md KATALOG block is out of date!");
      console.error("Run `npm run catalog` and commit the updated CHATGPT_PROMPT.md.");
      process.exit(1);
    }
    console.log("CHATGPT_PROMPT.md KATALOG block is up to date.");
    return;
  }

  if (nextContent === content) {
    console.log("CHATGPT_PROMPT.md KATALOG block already up to date.");
    return;
  }

  fs.writeFileSync(PROMPT_PATH, nextContent, "utf8");
  console.log("Updated KATALOG block in CHATGPT_PROMPT.md from source code.");
}

main();
