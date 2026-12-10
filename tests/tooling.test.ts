/** Phase 6 tooling: image credit review flags, readability lint, derived bookkeeping helpers. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { fromCommons, reviewFlags, yearOf } from "../scripts/lib/image-credits.ts";
import { MAX_SCENE_MS, MIN_PROP_PX, readabilityIssues, sceneBoxesAt } from "../src/layout/lint.ts";
import { musicCredit } from "../scripts/lib/episodes.ts";

test("a clean 1903 public-domain photo needs no review", () => {
  const c = fromCommons("assets/flight.jpg", "File:First flight2.jpg", {
    Artist: { value: '<a href="x">John T. Daniels</a>' },
    LicenseShortName: { value: "Public domain" },
    DateTimeOriginal: { value: "1903-12-17" },
  });
  assert.equal(c.author, "John T. Daniels");
  assert.equal(c.review, undefined);
  assert.match(c.sourceUrl, /File:First_flight2\.jpg$/);
});

test("an unknown-author modern image is flagged for review (the Otis case)", () => {
  const c = fromCommons("assets/otis.jpg", "File:Elisha OTIS 1854.jpg", {
    Artist: { value: "Unknown author" },
    LicenseShortName: { value: "Public domain" },
    DateTimeOriginal: { value: "2013-05-02" },
    ImageDescription: { value: "Illustration of the 1854 demonstration" },
  });
  const flags = (c.review ?? []).join(" | ");
  assert.match(flags, /author unknown/);
  assert.match(flags, /created 2013/);
  assert.match(flags, /unsigned-looking artwork/);
});

test("review flags: copies, licences, missing dates", () => {
  assert.ok(reviewFlags({ author: "A", license: "CC BY-SA 4.0", date: "1900", credit: "reproduction after a painting" }).some((f) => /copy/.test(f)));
  assert.ok(reviewFlags({ author: "A", license: "All rights reserved", date: "1900" }).some((f) => /not public domain/.test(f)));
  assert.ok(reviewFlags({ author: "A", license: "CC0" }).includes("no creation date"));
  assert.equal(yearOf("circa 1885"), 1885);
});

test("readability lint: scene length, tiny props, long headlines", () => {
  const scene = {
    id: "s1",
    start: 0,
    end: MAX_SCENE_MS + 1000,
    shot: "wide",
    text: ["Judul yang terlalu panjang untuk satu baris layar"],
    characters: [],
    props: [{ name: "gear", x: 0.6, y: 0.5, size: 40 }],
    images: [],
  };
  const issues = readabilityIssues(scene as never).join(" | ");
  assert.match(issues, /long|panjang|> ?5/i);
  assert.match(issues, new RegExp(`< ?${MIN_PROP_PX}|small|kecil`, "i"));
  assert.match(issues, /headline|30/i);
  assert.ok(sceneBoxesAt(scene as never, 1000).some((b) => b.kind === "prop"));
});

test("music credits come from licenses.md", () => {
  const c = musicCredit("curious-01");
  assert.ok(c, "curious-01 listed in licenses.md");
  assert.match(JSON.stringify(c), /Kevin MacLeod|CC/);
});

test("validate --message: paste-ready ChatGPT reply only when the draft has errors", async () => {
  const { draftFixMessage } = await import("../scripts/validate.ts");
  assert.equal(draftFixMessage("d01-v01-x", [{ level: "warning", path: "x", message: "y" }]), undefined);
  const msg = draftFixMessage("d01-v01-x", [
    { level: "error", path: "scenes[s2].props[spoon]", message: 'unknown prop "spoon" (or declare it in newAssets)' },
    { level: "warning", path: "colors.fork", message: '"fork" is not used by any scene' },
  ])!;
  assert.match(msg, /WAJIB DIPERBAIKI:\n- scenes\[s2\]\.props\[spoon\]: unknown prop "spoon"/);
  assert.match(msg, /SEBAIKNYA DIPERBAIKI:\n- colors\.fork/);
});
