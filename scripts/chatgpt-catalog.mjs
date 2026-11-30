#!/usr/bin/env node
/**
 * Syncs the KATALOG block in CHATGPT_PROMPT.md directly from the TypeScript source
 * enums/arrays and public/music/ directory.
 *
 * Usage:
 *   npm run catalog            # regenerate KATALOG block in CHATGPT_PROMPT.md
 *   npm run catalog -- --check # fail (exit 1) if CHATGPT_PROMPT.md is out of sync
 */

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..");
const PROMPT_PATH = path.join(REPO_ROOT, "CHATGPT_PROMPT.md");

const require = createRequire(path.join(REPO_ROOT, "package.json"));
const ts = require("typescript");

const START_MARKER = "<!-- CATALOG:START -->";
const END_MARKER = "<!-- CATALOG:END -->";

function parseFile(relPath) {
  const fullPath = path.join(REPO_ROOT, relPath);
  const src = fs.readFileSync(fullPath, "utf8");
  return ts.createSourceFile(fullPath, src, ts.ScriptTarget.Latest, true);
}

function getStringLiteralsFromTypeNode(typeNode) {
  if (!typeNode) return [];
  if (ts.isUnionTypeNode(typeNode)) {
    return typeNode.types.flatMap(getStringLiteralsFromTypeNode);
  }
  if (ts.isLiteralTypeNode(typeNode) && ts.isStringLiteral(typeNode.literal)) {
    return [typeNode.literal.text];
  }
  if (ts.isParenthesizedTypeNode(typeNode)) {
    return getStringLiteralsFromTypeNode(typeNode.type);
  }
  return [];
}

function extractStringArray(relPath, varName) {
  const sf = parseFile(relPath);
  let values = null;
  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === varName) {
      let init = node.initializer;
      if (init && ts.isAsExpression(init)) init = init.expression;
      if (init && ts.isArrayLiteralExpression(init)) {
        values = init.elements
          .filter((el) => ts.isStringLiteral(el))
          .map((el) => el.text);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  if (!values || values.length === 0) {
    throw new Error(`Could not extract string array "${varName}" from ${relPath}`);
  }
  return values;
}

function extractTypeUnion(relPath, typeName) {
  const sf = parseFile(relPath);
  let values = null;
  const visit = (node) => {
    if (ts.isTypeAliasDeclaration(node) && node.name.text === typeName) {
      values = getStringLiteralsFromTypeNode(node.type);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  if (!values || values.length === 0) {
    throw new Error(`Could not extract union type "${typeName}" from ${relPath}`);
  }
  return values;
}

function extractPropertyUnion(relPath, typeName, propName) {
  const sf = parseFile(relPath);
  let values = null;
  const visit = (node) => {
    if (ts.isTypeAliasDeclaration(node) && node.name.text === typeName && ts.isTypeLiteralNode(node.type)) {
      for (const member of node.type.members) {
        if (ts.isPropertySignature(member) && member.name) {
          const name = ts.isIdentifier(member.name)
            ? member.name.text
            : ts.isStringLiteral(member.name)
              ? member.name.text
              : null;
          if (name === propName) {
            values = getStringLiteralsFromTypeNode(member.type);
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  if (!values || values.length === 0) {
    throw new Error(`Could not extract union for "${typeName}.${propName}" from ${relPath}`);
  }
  return values;
}

function extractObjectKeys(relPath, varName) {
  const sf = parseFile(relPath);
  let keys = null;
  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === varName) {
      let init = node.initializer;
      if (init && ts.isAsExpression(init)) init = init.expression;
      if (init && ts.isObjectLiteralExpression(init)) {
        keys = init.properties
          .filter((p) => ts.isPropertyAssignment(p) && p.name)
          .map((p) =>
            ts.isIdentifier(p.name)
              ? p.name.text
              : ts.isStringLiteral(p.name)
                ? p.name.text
                : null,
          )
          .filter(Boolean);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  if (!keys || keys.length === 0) {
    throw new Error(`Could not extract object keys "${varName}" from ${relPath}`);
  }
  return keys;
}

function extractMusicMoods() {
  const musicDir = path.join(REPO_ROOT, "public", "music");
  const files = fs.existsSync(musicDir) ? fs.readdirSync(musicDir) : [];
  const moods = new Set();
  for (const f of files) {
    const m = f.match(/^([a-z]+)-\d+\.mp3$/i);
    if (m) moods.add(m[1].toLowerCase());
  }
  const preferredOrder = ["curious", "tension", "warm"];
  const ordered = [
    ...preferredOrder.filter((m) => moods.has(m)),
    ...[...moods].filter((m) => !preferredOrder.includes(m)).sort(),
  ];
  return ordered;
}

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
  const backgrounds = extractStringArray("src/components/Backgrounds/index.tsx", "BACKGROUND_NAMES");
  const poses = extractTypeUnion("src/components/Stickman/poses.ts", "PoseName");
  const faces = extractTypeUnion("src/components/Stickman/faces.tsx", "FaceName");
  const accessoriesRaw = extractTypeUnion("src/components/Stickman/accessories.tsx", "AccessoryName");
  const props = extractStringArray("src/props/index.tsx", "PROP_NAMES");
  const enters = extractPropertyUnion("src/script.ts", "ScriptProp", "enter");
  const allColors = extractObjectKeys("src/theme.ts", "COLORS");
  const accents = allColors.filter((c) => !["paper", "ink", "night"].includes(c));
  const cameras = extractPropertyUnion("src/script.ts", "ScriptScene", "camera");
  const shots = extractPropertyUnion("src/script.ts", "ScriptScene", "shot");
  const transitions = extractTypeUnion("src/components/SceneTransition/SceneTransition.tsx", "TransitionName");
  const fx = extractStringArray("src/components/FX/index.tsx", "FX_NAMES");
  const moods = extractMusicMoods();

  // Put "glasses" first with its host-only note while preserving all AccessoryName values
  const accessories = [
    ...(accessoriesRaw.includes("glasses") ? ["glasses (khusus host)"] : []),
    ...accessoriesRaw.filter((a) => a !== "glasses"),
  ];

  const bgItems = backgrounds.map((b) => (b === "space" ? "space (malam)" : b));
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
    formatLine("fx", fx),
    formatLine("music mood", moodItems),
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
