import { test } from "node:test";
import assert from "node:assert/strict";
import { alignCaptions, classify, fixPhrase, retime, vocabularyPrompt, type CaptionToken } from "../scripts/lib/caption-align.ts";

const toks = (words: string[], step = 400): CaptionToken[] =>
  words.map((text, i) => ({ text, startMs: i * step, endMs: i * step + step - 40, timestampMs: i * step + 60, confidence: 0.9 }));
const narr = (s: string, sceneId = "s1") => s.split(" ").map((raw) => ({ raw, sceneId }));

test("real ASR errors from the batch: proper nouns and foreign terms are fixed, wording is kept", () => {
  assert.equal(classify(["Laufmaschine,"], ["Love", "Machine,"]).fix, true);
  assert.equal(classify(["Drais"], ["Drey"]).fix, true);
  assert.equal(classify(["boneshaker"], ["Bonesaker"]).fix, true);
  assert.equal(classify(["velocipede,"], ["philosophy,"]).fix, true);
  assert.equal(classify(["Florey,"], ["Fleury,"]).fix, true);
  assert.equal(classify(["dua", "ribu", "SM"], ["2000", "sebelum", "Masehi"]).fix, false);
  assert.equal(classify(["itu."], ["tersebut."]).fix, false);
  assert.equal(classify(["empat", "ratus"], ["400"]).fix, false);
});

test("alignment merges two tokens into one script word with the first onset and the last end", () => {
  const caps = toks(["disebut", "Love", "Machine,", "karena"]);
  const { tokens, changes } = alignCaptions(caps, narr("disebut Laufmaschine, karena"));
  assert.deepEqual(tokens.map((t) => t.text), ["disebut", "Laufmaschine,", "karena"]);
  assert.equal(tokens[1].startMs, caps[1].startMs);
  assert.equal(tokens[1].timestampMs, caps[1].timestampMs);
  assert.equal(tokens[1].endMs, caps[2].endMs);
  assert.deepEqual(changes.map((c) => [c.kind, c.spoken, c.script]), [["fixed", "Love Machine,", "Laufmaschine,"]]);
});

test("alignment splits one token into several words inside its time span, keeps spoken wording", () => {
  const { tokens, changes } = alignCaptions(toks(["sekitar", "satupun", "lalu", "tersebut."]), narr("sekitar satu pun lalu itu."));
  assert.deepEqual(tokens.map((t) => t.text), ["sekitar", "satu", "pun", "lalu", "tersebut."]);
  assert.ok(tokens[1].startMs < tokens[2].startMs && tokens[2].endMs <= 760);
  assert.deepEqual(changes.map((c) => c.kind), ["fixed", "kept"]);
});

test("retime never runs backwards and covers the original span", () => {
  const span = toks(["a", "b", "c"]);
  for (const n of [1, 2, 3, 4, 7]) {
    const out = retime(span, Array.from({ length: n }, (_, i) => `w${i}`));
    assert.equal(out.length, n);
    assert.equal(out[0].startMs, span[0].startMs);
    for (let i = 1; i < out.length; i++) assert.ok(out[i].startMs >= out[i - 1].startMs);
    assert.ok(out[out.length - 1].endMs <= span[2].endMs + 1);
  }
});

test("captions:fix replaces a phrase (nth occurrence) and reports a missing one", () => {
  const caps = toks(["Raythe", "Range,", "lalu", "Raythe", "Range."]);
  const { tokens, atMs } = fixPhrase(caps, "raythe range", "Radarange.", 2);
  assert.deepEqual(tokens.map((t) => t.text), ["Raythe", "Range,", "lalu", "Radarange."]);
  assert.equal(atMs, caps[3].startMs);
  assert.throws(() => fixPhrase(caps, "nope", "x"), /not found/);
});

test("whisper prompt lists proper nouns and foreign terms, not sentence-initial words", () => {
  const p = vocabularyPrompt("Sepeda Dari Jerman", ["Karl Drais membuat Laufmaschine pada 1817."], ["Dulu orang menyebutnya velocipede atau boneshaker."]);
  for (const w of ["Drais", "Laufmaschine", "velocipede", "boneshaker"]) assert.ok(p.includes(w), `${w} missing from "${p}"`);
  assert.ok(!p.includes("Dulu") && !p.includes("Sepeda"), "no sentence-initial or title-only words");
});
