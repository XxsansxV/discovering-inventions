/**
 * Measure every prop's real art bounds (REFACTOR_NOTES W18):
 *
 *   npm run props:measure            # render Kit-PropBounds, write src/props/bounds.json, report
 *   npm run props:measure -- --check # fail when bounds.json is stale
 *
 * Bounds are fractions of the 200×200 viewBox (x0, y0, x1, y1) of everything the drawing paints
 * (ground shadow included). The report lists hand-entered PROP_META values that disagree with the
 * drawing: groundBottomFrac vs y1, bodyHeightFrac vs y1 − y0. Fix the metadata (or the drawing).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { PROP_META } from "../src/props/meta.ts";
import { PROP_NAMES } from "../src/catalog.ts";

const ROOT = path.join(import.meta.dirname, "..");
const OUT = path.join(ROOT, "src", "props", "bounds.json");
const COLS = 10;
const CELL = 200;
const GAP = 100;
const STEP = CELL + GAP;

const work = fs.mkdtempSync(path.join(os.tmpdir(), "prop-bounds-"));
try {
  const png = path.join(work, "bounds.png");
  execFileSync("npx", ["remotion", "still", "src/index.ts", "Kit-PropBounds", png, "--image-format=png", "--log=error"], {
    cwd: ROOT,
    stdio: ["ignore", "ignore", "inherit"],
    env: { ...process.env, TMPDIR: work },
  });
  const bounds: Record<string, [number, number, number, number]> = {};
  PROP_NAMES.forEach((name, i) => {
    // Measure the cell plus its gap so art that overflows the viewBox still counts.
    const x = (i % COLS) * STEP;
    const y = Math.floor(i / COLS) * STEP;
    const size = CELL + 2 * GAP;
    const geo = execFileSync("magick", [png, "-crop", `${size}x${size}+${x}+${y}`, "+repage", "-alpha", "extract", "-threshold", "8%", "-format", "%@", "info:"])
      .toString()
      .trim(); // WxH+X+Y of the opaque pixels
    const m = geo.match(/^(\d+)x(\d+)\+(-?\d+)\+(-?\d+)$/);
    if (!m) throw new Error(`could not measure ${name}: ${geo}`);
    const [w, h, ox, oy] = m.slice(1).map(Number);
    const r = (v: number) => Math.round(v * 1000) / 1000;
    bounds[name] = [r((ox - GAP) / CELL), r((oy - GAP) / CELL), r((ox + w - GAP) / CELL), r((oy + h - GAP) / CELL)];
  });
  const text = JSON.stringify(bounds, null, 1).replace(/\[\n\s+/g, "[").replace(/,\n\s+/g, ", ").replace(/\n\s+\]/g, "]").replace(/\], /g, "],\n ") + "\n";
  if (process.argv.includes("--check")) {
    if (!fs.existsSync(OUT) || fs.readFileSync(OUT, "utf8") !== text) {
      console.error("src/props/bounds.json is out of date: run npm run props:measure");
      process.exit(1);
    }
    console.log("src/props/bounds.json is up to date.");
  } else {
    fs.writeFileSync(OUT, text);
    console.log(`Wrote ${path.relative(ROOT, OUT)} (${PROP_NAMES.length} props).`);
  }
  // Report hand metadata that disagrees with the art.
  const off: string[] = [];
  for (const name of PROP_NAMES) {
    const meta = PROP_META[name];
    const [, y0, , y1] = bounds[name];
    if (meta.tether) continue;
    const ground = y1 - meta.groundBottomFrac;
    const body = y1 - y0 - meta.bodyHeightFrac;
    if (Math.abs(ground) > 0.06) off.push(`${name}: groundBottomFrac ${meta.groundBottomFrac} but the art ends at ${y1.toFixed(2)}`);
    if (Math.abs(body) > 0.12) off.push(`${name}: bodyHeightFrac ${meta.bodyHeightFrac} but the art is ${(y1 - y0).toFixed(2)} tall`);
  }
  console.log(off.length ? `${off.length} metadata value(s) disagree with the drawing:\n  ${off.join("\n  ")}` : "All PROP_META heights match the drawings.");
} finally {
  fs.rmSync(work, { recursive: true, force: true });
}
