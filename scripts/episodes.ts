/**
 * Regenerate EPISODES.md from the episode folders + EPISODES.notes.json (REFACTOR_NOTES W16).
 *
 *   npm run episodes            # write EPISODES.md
 *   npm run episodes -- --check # fail when EPISODES.md is stale
 */
import fs from "node:fs";
import path from "node:path";
import { REPO_ROOT, renderEpisodesMd } from "./lib/episodes.ts";

const file = path.join(REPO_ROOT, "EPISODES.md");
const next = renderEpisodesMd();
const current = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
if (process.argv.includes("--check")) {
  if (current !== next) {
    console.error("EPISODES.md is out of date. Run `npm run episodes` and commit it.");
    process.exit(1);
  }
  console.log("EPISODES.md is up to date.");
} else {
  fs.writeFileSync(file, next);
  console.log(current === next ? "EPISODES.md unchanged." : "EPISODES.md regenerated.");
}
