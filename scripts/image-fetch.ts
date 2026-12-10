/**
 * Fetch an archival image with its credit (REFACTOR_NOTES W15):
 *
 *   npm run image:fetch -- <id> "File:First flight2.jpg" [--as wright-first-flight.jpg] [--width 1200]
 *   npm run image:fetch -- <id> https://www.loc.gov/item/00652085/ [--as ...]
 *
 * Downloads a ≤1200 px rendition into public/videos/<id>/assets/ and writes/updates the
 * credits.json entry from the source metadata (author, licence, date, source URL). Anything
 * suspicious (unknown author, no date, after 1930, "copy of", non-free licence, unsigned-looking
 * artwork) is listed under `review`; produce/validate warn until someone checks it and sets
 * `reviewedBy`. Prefer Library of Congress items marked "no known restrictions".
 */
import dns from "node:dns";
import fs from "node:fs";
import path from "node:path";
import { fromCommons, fromLoc, type CreditEntry } from "./lib/image-credits.ts";

// Some networks advertise IPv6 without routing it; fetch has no fallback, so prefer IPv4.
dns.setDefaultResultOrder("ipv4first");

const UA = "discovering-inventions-image-fetch/1.0 (educational explainer video tooling)";
const argv = process.argv.slice(2);
const opt = (name: string) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv.splice(i, 2)[1] : undefined;
};
const asName = opt("--as");
const width = Number(opt("--width") ?? 1200);
const [id, source] = argv;
if (!id || !source) {
  console.error('Usage: npm run image:fetch -- <id> "File:<commons title>" | <loc.gov item url> [--as <name>] [--width 1200]');
  process.exit(1);
}
const dir = path.join(import.meta.dirname, "..", "public", "videos", id);
if (!fs.existsSync(dir)) {
  console.error(`No episode folder public/videos/${id}`);
  process.exit(1);
}

const getJson = async (url: string) => {
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res.json();
};
const slug = (s: string) =>
  s
    .replace(/^File:/, "")
    .replace(/\.[a-z0-9]+$/i, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);

let downloadUrl: string;
let entry: CreditEntry;
if (/loc\.gov\/(item|pictures\/item)\//.test(source)) {
  const url = source.split("?")[0].replace(/\/?$/, "/");
  const data = await getJson(`${url}?fo=json`);
  const item = data.item ?? {};
  const imgs: string[] = (data.resources?.[0]?.files?.flat?.() ?? []).map((f: { url?: string }) => f.url).filter(Boolean);
  downloadUrl = imgs.filter((u) => /\.jpe?g/i.test(u)).pop() ?? (data.image_url ?? []).pop();
  if (!downloadUrl) throw new Error("no downloadable JPEG on this LOC item");
  const file = `assets/${asName ?? `${slug(item.title ?? "loc-image")}.jpg`}`;
  entry = fromLoc(file, url, item);
} else {
  const title = source.startsWith("File:") ? source : `File:${source}`;
  const q = new URLSearchParams({ action: "query", titles: title, prop: "imageinfo", iiprop: "url|extmetadata", iiurlwidth: String(width), format: "json", origin: "*" });
  const data = await getJson(`https://commons.wikimedia.org/w/api.php?${q}`);
  const page = Object.values(data.query?.pages ?? {})[0] as { missing?: string; imageinfo?: Array<{ thumburl?: string; url: string; extmetadata: Record<string, { value?: string }> }> } | undefined;
  const info = page?.imageinfo?.[0];
  if (!info || page?.missing !== undefined) throw new Error(`Commons has no file "${title}"`);
  downloadUrl = info.thumburl ?? info.url;
  const ext = (downloadUrl.match(/\.(jpe?g|png)(?:$|\?)/i)?.[1] ?? "jpg").toLowerCase().replace("jpeg", "jpg");
  const file = `assets/${asName ?? `${slug(title)}.${ext}`}`;
  entry = fromCommons(file, title, info.extmetadata);
}

const target = path.join(dir, entry.file);
fs.mkdirSync(path.dirname(target), { recursive: true });
const img = await fetch(downloadUrl, { headers: { "User-Agent": UA } });
if (!img.ok) throw new Error(`${img.status} downloading ${downloadUrl}`);
fs.writeFileSync(target, Buffer.from(await img.arrayBuffer()));

const creditsPath = path.join(dir, "credits.json");
const credits: CreditEntry[] = fs.existsSync(creditsPath) ? JSON.parse(fs.readFileSync(creditsPath, "utf8")) : [];
const next = [...credits.filter((c) => c.file !== entry.file), entry];
fs.writeFileSync(creditsPath, JSON.stringify(next, null, 2) + "\n");

console.log(`✓ ${path.relative(process.cwd(), target)} (${(fs.statSync(target).size / 1024).toFixed(0)} KB)`);
console.log(`  author: ${entry.author}\n  licence: ${entry.license}\n  date: ${entry.date ?? "—"}\n  source: ${entry.sourceUrl}`);
if (entry.review?.length) {
  console.log("  REVIEW before shipping (then set \"reviewedBy\" in credits.json):");
  for (const r of entry.review) console.log(`   - ${r}`);
}
console.log(`  Use it in overrides.json: { "file": "${entry.file}", "caption": "…" }`);
