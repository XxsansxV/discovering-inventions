import { test } from "node:test";
import assert from "node:assert/strict";
import { stageScene, MOUNT_MS, type StageScene } from "../src/scene/staging.ts";
import { lintScene } from "../src/layout/lint.ts";
import { auditStaging, DraftSchema, ScriptSchema } from "../src/schema.ts";
import { convertDraft, type CaptionToken } from "../scripts/lib/convert.ts";
import { resolveFigure, HEIGHT_FACTOR } from "../src/figures.ts";
import { PROP_META } from "../src/props/meta.ts";
import { PROP_NAMES } from "../src/catalog.ts";
import { GROUND_PX, H } from "../src/layout/stage.ts";

const base = (extra: Partial<StageScene> = {}): StageScene & { id: string } => ({
  id: "s1",
  startMs: 0,
  endMs: 4000,
  characters: [{ id: "host", x: 0.3, pose: "idle" }],
  props: [],
  ...extra,
});

/* ---------------- capabilities ---------------- */

test("prop capabilities are self-consistent", () => {
  for (const name of PROP_NAMES) {
    const m = PROP_META[name];
    for (const pt of [m.holdable?.grip, m.rideable?.seat, m.rideable?.bar, m.workstation?.reach, m.pullable?.ring]) {
      if (pt) assert.ok(pt.x >= 0 && pt.x <= 1 && pt.y >= 0 && pt.y <= 1, `${name} point out of the viewBox`);
    }
  }
  assert.ok(PROP_NAMES.some((n) => PROP_META[n].tether), "a tether prop exists");
});

/* ---------------- figures ---------------- */

test("figure presets resolve; explicit modules win and accessories merge", () => {
  const otis = resolveFigure({ figure: "otis" });
  assert.equal(otis.facialHair, "beard");
  assert.ok(otis.accessories.includes("topHat"));
  const custom = resolveFigure({ figure: "otis", facialHair: "none", accessories: ["glasses"] });
  assert.equal(custom.facialHair, "none");
  assert.deepEqual(custom.accessories, ["topHat", "glasses"]);
  const st = stageScene(base({ characters: [{ id: "wilbur", x: 0.5, figure: "wilbur" }] }));
  assert.equal(st.characterAt(0, 0).scale, HEIGHT_FACTOR.tall);
});

/* ---------------- holding ---------------- */

test("holding picks the right pose: one-handed -> hold, two-handed -> carry", () => {
  const one = stageScene(base({ characters: [{ id: "host", x: 0.3, holds: "umbrella" }], props: [{ name: "umbrella", x: 0.5, y: 0.5 }] }));
  assert.equal(one.characterAt(0, 100).pose, "hold");
  assert.equal(one.propAt(0, 100).holder, "host");
  const two = stageScene(base({ characters: [{ id: "host", x: 0.3, holds: "wheel" }], props: [{ name: "wheel", x: 0.5, y: 0.5 }] }));
  assert.equal(two.characterAt(0, 100).pose, "carry");
});

test("anyone can carry: a secondary carrier grips an autoCarry prop", () => {
  const st = stageScene(
    base({
      characters: [
        { id: "host", x: 0.2, pose: "point" },
        { id: "potter", x: 0.6, pose: "carry" },
      ],
      props: [{ name: "wheel", x: 0.7, y: 0.5 }],
    }),
  );
  assert.equal(st.propAt(0, 0).holder, "potter");
});

test("a tether connects the puller to the pullable prop and carry becomes pull", () => {
  const st = stageScene(
    base({
      characters: [{ id: "host", x: 0.3, pose: "carry" }],
      props: [{ name: "crate", x: 0.65, y: 0.6 }, { name: "rope", x: 0.5, y: 0.6 }],
    }),
  );
  assert.deepEqual(st.tether, { rope: 1, target: 0, puller: "host" });
  assert.equal(st.characterAt(0, 0).pose, "pull");
});

test("handTo moves the prop between hands; pickUp takes it", () => {
  const st = stageScene(
    base({
      characters: [{ id: "host", x: 0.25 }, { id: "tailor", x: 0.6 }],
      props: [{ name: "button", x: 0.4, y: 0.5 }],
      actions: [
        { atMs: 500, do: "pickUp", who: "host", prop: "button" },
        { atMs: 2000, do: "handTo", who: "host", to: "tailor" },
      ],
    }),
  );
  assert.equal(st.propAt(0, 100).holder, undefined);
  assert.equal(st.propAt(0, 600).holder, "host");
  assert.equal(st.characterAt(0, 600).pose, "hold");
  const mid = st.propAt(0, 2200);
  assert.equal(mid.holder, "tailor");
  assert.ok(mid.handoff && mid.handoff.t > 0 && mid.handoff.t < 1);
  assert.equal(st.propAt(0, 3000).handoff, undefined);
  assert.equal(st.characterAt(0, 3000).pose, "idle");
  assert.equal(st.characterAt(1, 3000).pose, "hold");
});

/* ---------------- locomotion ---------------- */

test("walkTo: walk pose and gait while moving, faces the direction, settles back", () => {
  const st = stageScene(
    base({ characters: [{ id: "host", x: 0.7, pose: "point" }], actions: [{ atMs: 1000, do: "walkTo", who: "host", x: 0.3, durMs: 1000 }] }),
  );
  const during = st.characterAt(0, 1500);
  assert.equal(during.pose, "walk");
  assert.equal(during.flip, true);
  assert.ok(during.x < 0.7 && during.x > 0.3);
  assert.ok((during.gaitPx ?? 0) > 0);
  const after = st.characterAt(0, 2500);
  assert.equal(after.x, 0.3);
  assert.equal(after.pose, "point");
  assert.equal(after.fromPose, "walk");
});

test("ride: rider mounts, sits on the saddle, pedals turn as the bicycle travels", () => {
  const st = stageScene(
    base({
      characters: [{ id: "rider", x: 0.75 }],
      props: [{ name: "bicycle", x: 0.4, y: 0.56 }],
      actions: [{ atMs: 200, do: "ride", who: "rider", prop: "bicycle", toX: 0.6 }],
    }),
  );
  const mounting = st.characterAt(0, 200 + MOUNT_MS / 2);
  assert.ok(mounting.x > 0.4 && mounting.x < 0.75, "hops from where they stood");
  const seated = st.characterAt(0, 200 + MOUNT_MS + 10);
  assert.equal(seated.pose, "ride");
  const pelvisPx = seated.y * H - 188 * 1.14 * seated.scale;
  assert.ok(GROUND_PX - pelvisPx > 100, "pelvis sits on the saddle, well above the ground");
  assert.ok(seated.footTargets && seated.handTarget);
  const later = st.characterAt(0, 1400);
  assert.ok(st.propAt(0, 1400).travelPx > 0);
  assert.notDeepEqual(later.footTargets!.near, seated.footTargets!.near, "pedals moved");
  assert.ok(Math.abs(later.y - seated.y) < 2 / H);
});

test("state actions record the change and when it happened", () => {
  const st = stageScene(
    base({ props: [{ name: "umbrella", x: 0.5, y: 0.5, state: "closed" }], actions: [{ atMs: 900, do: "state", prop: "umbrella", state: "open" }] }),
  );
  assert.equal(st.propAt(0, 100).state, "closed");
  const p = st.propAt(0, 1000);
  assert.deepEqual([p.state, p.fromState, p.stateStartMs], ["open", "closed", 900]);
});

test("speaker defaults to the host and can be overridden", () => {
  const chars = [{ id: "otis", x: 0.6 }, { id: "host", x: 0.2 }];
  assert.equal(stageScene(base({ characters: chars })).speaker, "host");
  assert.equal(stageScene(base({ characters: chars, speaker: "otis" })).speaker, "otis");
});

/* ---------------- lint ---------------- */

test("lint: a held prop never conflicts with its holder; a walk into someone is caught", () => {
  const held = lintScene(base({ characters: [{ id: "host", x: 0.35, holds: "umbrella" }], props: [{ name: "umbrella", x: 0.35, y: 0.6 }] }));
  assert.deepEqual(held.filter((i) => i.a === "host" || i.b === "host"), []);
  const walk = lintScene(
    base({
      characters: [{ id: "host", x: 0.2 }, { id: "otis", x: 0.65 }],
      actions: [{ atMs: 500, do: "walkTo", who: "host", x: 0.6 }],
    }),
  );
  assert.ok(walk.some((i) => [i.a, i.b].includes("otis") && [i.a, i.b].includes("host")));
});

/* ---------------- schema ---------------- */

test("staging audit catches bad references, capabilities, states and anchors", () => {
  const issues = auditStaging(
    {
      narration: "payung ini mudah dibuka",
      characters: [{ id: "host", holds: "bicycle" }],
      props: [{ name: "bicycle" }, { name: "umbrella", state: "on" }],
      speaker: "ghost",
      actions: [
        { at: "word:dilipat", do: "state", prop: "umbrella", state: "closed" },
        { at: "word:dibuka", do: "ride", who: "host", prop: "umbrella" },
        { at: "word:payung", do: "pickUp", who: "nobody", prop: "fork" },
      ],
    },
    "scenes[s1]",
    "error",
  );
  const text = issues.map((i) => i.message).join("\n");
  for (const needle of ['speaker "ghost"', '"bicycle" cannot be held', 'no state "on"', 'anchor "word:dilipat"', '"umbrella" cannot be ridden', 'who "nobody"', 'prop "fork" is not in this scene']) {
    assert.ok(text.includes(needle), `missing: ${needle}\n${text}`);
  }
});

/* ---------------- converter ---------------- */

const tokens = (words: string[], stepMs: number): CaptionToken[] =>
  words.map((text, i) => ({ text, startMs: i * stepMs, endMs: i * stepMs + stepMs, timestampMs: i * stepMs + stepMs / 2 }));

test("converter: word anchors become scene-relative ms; split halves inherit finished beats", () => {
  const words = "lalu payung ini dibuka di bawah matahari yang sangat terik sekali siang".split(" ");
  const draft = DraftSchema.parse({
    id: "d99-v01-test",
    title: "Uji",
    facts: ["fakta"],
    scenes: [
      {
        id: "s1",
        narration: words.join(" "),
        background: "home",
        characters: [{ type: "stickman", id: "host", pose: "idle", holds: "umbrella" }, { type: "stickman", id: "otis" }],
        props: [{ name: "umbrella", state: "closed" }],
        actions: [{ at: "word:dibuka", do: "state", prop: "umbrella", state: "open" }],
      },
    ],
  });
  const { script, report } = convertDraft({
    folderId: "d99-v01-test",
    draft,
    captions: tokens(words, 500),
    durationMs: 6000,
    musicTrack: "curious-01",
  });
  assert.ok(ScriptSchema.safeParse(script).success);
  const [a, b] = script.scenes;
  assert.equal(b.id, "s1b");
  assert.equal(a.actions?.length, 1);
  assert.ok(a.actions![0].atMs > 1000 && a.actions![0].atMs < 2000, `dibuka is the 4th word: ${a.actions![0].atMs}`);
  assert.equal(b.actions, undefined);
  assert.equal(b.props![0].state, "open", "second half starts with the umbrella already open");
  assert.equal(a.characters![1].figure, "otis");
  assert.ok(report.notes.some((n) => n.includes('figure preset "otis"')));
});
