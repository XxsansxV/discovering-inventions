# REFACTOR_NOTES.md: Refactor Brief for the Production Agent

> **Status 2026-12-10: finished and archived.** All eight items in §4 are done; each has a "Done" note listing what was built and what was not. Current rules and workflow: [AGENTS.md](../../AGENTS.md), [PRODUCTION_GUIDE.md](../../PRODUCTION_GUIDE.md), [REFERENCE.md](../../REFERENCE.md); this brief is the plan, not the rules. Code comments cite its item ids (W1–W19, V1–V17).

**Audience:** the agent that will refactor this repository.
**Source:** problems actually hit while producing the 2026-12-10 batch (6 episodes: `d05-v01-kancing`, `d11-v01-payung`, `d11-v02-garpu`, `d12-v01-sepeda`, `d12-v02-pesawatterbang`, `d12-v03-rempengamanlift`), plus a skim of the key source files (`src/VideoComposition.tsx`, `src/props/*`, `src/script.ts`, `scripts/produce.mjs`, `scripts/transcribe.mjs`, `scripts/caption-diff.mjs`, `CHATGPT_PROMPT.md`, the docs).
**Mandate from the owner:** fix the workflow problems and substantially improve the visuals. **The visual identity is open**: palette, stickman spec, paper look, caption style and `theme.ts` may all change. Each item below gives the problem, the evidence, and the ideal fix. Where a fix needs a judgement call, the trade-off is named.

System/environment issues (for example `/tmp` being a small tmpfs) are out of scope, except where the code makes them worse (see W10).

---

## 0. TL;DR: the five things that hurt most

1. **No draft → script converter in the repo.** Every episode is hand-converted: timings, coordinates, layout, music, credits. For this batch I wrote a throwaway Python converter outside the repo (algorithm in Appendix A). This should be a first-class, tested `npm run convert`.
2. **No schema.** Drafts arrive with invalid enums (`"pose": "open"`, `"pose": "determined"`), placeholder ids (`dXX-vYY-payung`), and prop names that don't exist yet. Nothing validates enums: an unknown prop renders as *nothing* (`Prop` returns `null`), silently.
3. **Layout is manual and collision-blind.** Every `x/y/size/labelX/labelY` is hand-picked. The only check is eyeballing a storyboard PNG. Callouts zoom with the camera and collide with the headline. Captions cover feet and wheels.
4. **The scene model can't express action.** One pose per character per scene. Only the "lead" character animates or holds things. Prop behaviour is special-cased by prop *name* in `VideoComposition.tsx`. `gag` is a free-text string with no effect except shaking crates. So the visuals default to *"stickman stands next to a floating icon"* in almost every scene.
5. **Docs are sprawling, overlapping and partly aspirational.** `AGENTS.md`, `PRODUCTION_GUIDE.md`, `PLAN.md`, `DESIGN_REVIEW.md`, `README.md`, `CLAUDE.md` and `CHATGPT_PROMPT.md` restate each other with contradictions and describe features that don't fully exist (gags, "smart" coupling for arbitrary props).

---

## 1. Workflow & tooling problems

Each item: **Problem**, then **Evidence** (what happened), then **Ideal fix**, then **Done when**.

### W1. Draft → `script.json` conversion is entirely manual
- **Problem:** `PRODUCTION_GUIDE.md` describes conversion as six prose steps. No code does it.
- **Evidence:** for 6 episodes (~80 scenes) I had to:
  - align draft scene narration to Whisper tokens;
  - derive `startMs/endMs`;
  - split scenes over 5 s;
  - assign every coordinate;
  - fix invalid poses;
  - pick music by rotation;
  - write `credits.json`;
  - set `id` to the folder name.

  The throwaway converter took several QA iterations (prop too small, callout in the safe zone, accent prop hidden behind a label, sprawled `fail` pose in the safe zone).
- **Ideal fix:** `npm run convert -- <video-id>` (TypeScript, in `scripts/`), deterministic and idempotent:
  - It reads `draft.json` + `captions.json` + `voice.wav` duration.
  - It writes `script.json`, then applies an optional `overrides.json` (scene-level patches a human or agent can edit without touching generated output).
  - It reports every auto-decision (pose substitutions, splits, year-stamp changes) in a `convert-report.md` next to the script.
  - Use Appendix A as the starting algorithm.
- **Done when:** converting all six batch drafts reproduces QA-clean scripts with zero hand edits, and re-running is a no-op.

### W2. No single schema for draft / script; no enum validation
- **Problem:** types live in `src/script.ts` (TS only). `produce.mjs` checks durations, word counts and character time, but **not** poses, faces, props, backgrounds, fx, transitions, accessories or colors.
- **Evidence:**
  - Drafts used `"pose": "open"` (payung s11) and `"pose": "determined"` (pesawat s7): a face name used as a pose.
  - Draft ids were placeholders (`dXX-vYY-…`, `d01-v05-button` in folder `d05-v01-kancing`).
  - New props (`button`, `umbrella`, `bicycle`…) were used without an `ASET BARU` section.
  - `Prop` silently returns `null` for unknown names (`src/props/index.tsx`, `if (!Drawing) return null`).
- **Ideal fix:**
  - One `zod` schema module (for example `src/schema.ts`) that exports both TS types and runtime validators, used by the composition, `produce`, `convert` and the catalog generator.
  - Two levels: `DraftSchema` (no timings or coords; strict enums) and `ScriptSchema`.
  - Validation errors must name the scene and field, and suggest the nearest valid value.
  - Unknown props fail validation; at render time they draw a loud placeholder in dev and throw in `--render`.
  - `id` must equal the folder name (auto-fixed by `convert`).
- **Done when:** `npm run validate -- <id>` rejects each of the cases above with a precise message.

### W3. Draft and final script share one filename
- **Problem:** the draft is dropped in as `script.json` and then overwritten by the converted version. The original draft is lost, so re-conversion after a fix is impossible without a backup.
- **Ideal fix:** fixed file roles per episode folder:
  - `draft.json` (from ChatGPT, never edited by tools);
  - `overrides.json` (optional manual patches);
  - `script.json` (generated);
  - `captions.json`, `credits.json`, `narration.txt`.

  Update `CHATGPT_PROMPT.md` / `PRODUCTION_GUIDE.md` accordingly, and migrate existing episodes by treating today's `script.json` as an already-converted script (no draft).

### W4. Layout is hand-coordinates with no collision detection
- **Problem:** every scene needs `x, y, size, labelX, labelY, targetX, targetY` chosen by hand, and the HUD constants are undocumented magic numbers:
  - KeyText top is `0.118`, or `0.215` when a year stamp is present (`VideoComposition.tsx` ~L234);
  - captions sit at `bottom: 21.2%`;
  - `groundY = 0.735`;
  - prop display size caps at 370 px.
- **Evidence (all from this batch):**
  - Callouts collided with the headline whenever a year stamp pushed KeyText down.
  - A second floating prop landed tiny in a corner.
  - A gear accent prop sat behind a callout label.
  - A sprawled `fail` pose crossed the right safe zone.
  - Two-callout labels crossed the right safe zone on a closeup.
  - Captions overlap every grounded prop's bottom edge and every character's feet (the caption band at ~71–79 % straddles `groundY` at 73.5 %).
- **Ideal fix:** a **layout engine** that turns semantic intent into coordinates:
  - Scene authoring says *who is on stage, what is the hero object, what interacts with what* (for example `"focus": "umbrella"`, `"heldBy": "host"`).
  - The engine assigns positions from a small set of named **stage compositions** (see V1), computes real bounding boxes (character pose bounds, prop art bounds, text card sizes), and resolves overlaps.
  - A **collision/safe-zone checker** in `produce --validate` reports overlaps between characters, props, callouts, KeyText, YearStamp, Caption and ImageFrame, and safe-zone breaches, with scene ids and pixel amounts. It checks several frames per scene, not one.
  - Coordinates stay overridable for edge cases.
- **Done when:** the six batch episodes lay out with zero overlap warnings and no hand coordinates.

### W5. Callouts live in world space and zoom with the camera
- **Problem:** `Callout` renders inside the camera-transformed `AbsoluteFill`, so `medium`/`closeup` shots scale and shift the label. The label then collides with the HUD headline or drifts into the right safe zone. My workaround was to force `closeup` → `medium` whenever a scene had callouts.
- **Ideal fix:** split the callout into a **world-space anchor** (target point, transformed by the camera) and a **HUD-space label** (laid out in screen space by the layout engine). Draw the connecting arrow in screen space between the projected target and the label.

### W6. Prop behaviour is hard-coded by prop *name* in the composition
- **Problem:** `VideoComposition.tsx` special-cases `crate`, `sack`, `claspLocker` (shudder), `rope`, `pottersWheel`, `clayLump` (Arm IK), and `wheel`, `solidWheel` (auto-held). New props get none of these behaviours unless someone edits the composition.
- **Evidence:** `umbrella` and `fork` could only be "held" via an explicit `placement: "held"`, which is centred on the grip with a fixed offset. An umbrella held that way puts its canopy over the character's face, so I left it floating in every scene. Bicycles can't be ridden; the draisine can't be straddled.
- **Ideal fix:** move behaviour into **prop capabilities** in `PROP_META`:
  - `holdable: { grip: {x,y}, angle }` (the grip point in the prop's own 200×200 space, so held props align by handle, not by centre);
  - `wearable`;
  - `rideable: { seat, handlebar, pedals }`;
  - `workstation: { reachPoint }`;
  - `pullable: { ring }`;
  - `rolling`;
  - `shudderOnGag`;
  - `states` (see V5).

  The composition reads capabilities only, never names.

### W7. Only the "lead" character is alive
- **Problem:** `wordPulse`, `accentFrame`, `lookTarget`, `reachTarget` and held props are passed **only** to the lead character (`isLead`). Everyone else is a frozen pose with blinking eyes. `carry` on a non-lead character renders empty hands, so I had to remap those to `idle`/`walk`.
- **Ideal fix:**
  - Every character gets gaze, an accent beat, and optional held props.
  - The speaking/mouth pulse goes to a declared `speaker` (default host).
  - Secondary characters get reaction beats keyed to caption words (see V4).

### W8. Caption correction is limited and the policy is unclear
- **Problem:**
  - `--align-script` only fixes single tokens within edit distance ≤ 2.
  - Whisper mangles foreign proper nouns: *Laufmaschine* became "Love Machine", *velocipede* "philosophy", *boneshaker* "Bonesaker", *Drais* "Drey"; earlier episodes had "Fleury" for Florey and "Raythe Range" for Radarange.
  - Multi-token merges ("Love Machine," → "Laufmaschine,") need hand-editing JSON. I wrote a throwaway `capfix.py`.
  - The docs say "flag, never silently fix" but don't say whether captions should show **what was spoken** or **what the script says** when they differ legitimately ("2000 sebelum Masehi" vs script "dua ribu SM"; "tersebut" vs "itu").
- **Ideal fix:**
  1. Feed Whisper an **initial prompt / vocabulary** built from `facts` + narration proper nouns (whisper.cpp supports `--prompt`). This prevents most errors at the source.
  2. Replace edit-distance alignment with **sequence alignment** (Needleman–Wunsch / difflib opcodes) over the whole narration. It must support 1↔N and N↔1 token replacements, keep DTW timing (merge = first start, last end), and emit a reviewable diff.
  3. A `npm run captions:fix -- <id> "<from>" "<to>"` command for manual corrections, logged into `convert-report.md`.
  4. **Written policy:** captions show what is *spoken*. Spelling is normalised to the script for proper nouns and obvious ASR errors. Genuine wording differences (synonyms, numbers read aloud) keep the spoken words and are reported, not "fixed".

### W9. Transcription is slow, serial, and writes into the repo root
- **Evidence:** ~110–145 s per episode (`large-v3-turbo`, `-t 4`); six episodes ≈ 12+ minutes serial. `whisper-cli` writes `--output-file <repo>/tmp` (seen as `…/discovering-inventions/tmp.json` in logs). Two parallel transcriptions would clobber each other.
- **Ideal fix:**
  - Unique temp paths under the OS temp dir / a job dir.
  - Thread count from `os.cpus()`.
  - `npm run transcribe -- --all-pending` (episodes with a voice file but no `captions.json`).
  - Optional parallelism with a concurrency limit.

### W10. `produce.mjs`: one id per call, re-bundles every time, leaks bundles
- **Problem:** each `produce` call runs `bundle()` (~270 MB in the OS temp dir) and never removes it. QA plus render for N episodes bundles 2N times. Batch QA is the common case, but the CLI accepts one id.
- **Ideal fix:**
  - `npm run produce -- <id...> | --all-pending [--qa] [--render]`;
  - bundle **once** per invocation and reuse the `serveUrl`;
  - remove the bundle dir in a `finally`;
  - allow `--concurrency`.

### W11. Output naming is ambiguous and collides
- **Problem:** `AGENTS.md` says `out/<YYYY-MM-DD>/<NN>-<slug>.mp4`, but `deriveSlug` takes `NN` from the *video number within a day-slot* (`d12-v01` → `01`). Same-day renders therefore collide in meaning: `01-kancing`, `01-payung` and `01-sepeda` all exist. The date is *render* date, not upload date.
- **Ideal fix:** name outputs by episode id: `out/<episode-id>/<episode-id>.mp4` (+ `-qa.png`), or `out/<render-date>/<episode-id>.mp4`. Document what `dNN-vNN` means: `dNN` = planned upload day, `vNN` = order within that day? Make the convention explicit and validated.

### W12. The QA storyboard can't show motion and is hard to read
- **Problem:** `Video-QASheet` renders one mid-scene still per scene at ~270 px tiles. Entrances, gags, transitions, character motion, held-prop alignment and caption sync are invisible. Several issues needed a second render just to see them.
- **Ideal fix:**
  - Per-scene **filmstrip** (start / accent beat / end), larger tiles, scene ids and timing on each.
  - Overlay the computed bounding boxes from the layout engine (W4) in a debug mode.
  - Add an automated **lint pass** (overlaps, safe zones, unreadable text sizes, props < N px on screen, scenes < 1.5 s / > 5 s).
  - Optionally a low-res `--preview` MP4 (540×960, fast) for motion review.

### W13. Year stamps: drafts invent precision; no decade support
- **Evidence:** sepeda s11 `yearStamp: 1885` and lift s4/s5 `1852`, while the facts only say "1880-an" and "1850-an". I changed them to 1880/1850, which still *implies* a precise year.
- **Ideal fix:**
  - `yearStamp` accepts `{ "decade": 1850 }`, rendering "1850-an" (`id`) / "1850s" (`en`), and `{ "circa": -2000 }` for "± 2000 SM".
  - The validator rejects stamp years not present in `facts` or `narration`.
  - The ChatGPT prompt says the same.

### W14. The ChatGPT prompt produces drafts the engine can't express
- **Problems:**
  - The catalog omits `flatPerson` entirely, so named figures (Drais, Otis, the Wright brothers, Fleming) become generic stickmen with hats.
  - There's no vocabulary for holding, riding or interacting.
  - `accent` is chosen per scene, and the draft also picks a prop `color` per scene, so **the hero object changes color between cuts** (the umbrella goes red → amber → teal).
  - Scene splits are by word count and sometimes yield > 5 s or < 1.6 s scenes once voiced.
  - `gag` is free text the engine ignores.
  - `ASET BARU` was skipped by the model.
- **Ideal fix:** regenerate the prompt's catalog from the new schema (W2), including:
  - `flatPerson` presets for named figures;
  - interaction verbs (`holds`, `rides`, `uses`, `points at`);
  - a per-episode **object color registry** (hero prop color fixed for the whole episode);
  - a **gag catalog** (V6) instead of free text;
  - a hard requirement that any non-catalog prop appears in `ASET BARU`.

  Validate drafts on intake (W2) and send a precise "fix your draft" message back.

### W15. Image sourcing and licence verification are manual and error-prone
- **Evidence:** Wikimedia Commons marked the Otis 1854 picture "Public domain, unknown author, old engraving". It is visibly signed "Giesen" and is a 20th-century painting, so I dropped it. The licence check depends on an agent noticing a signature.
- **Ideal fix:**
  - `npm run image:fetch -- <id> <commons-title>`: fetch via the Commons API, store the thumbnail in `assets/`, and write the `credits.json` entry from `extmetadata` (artist, licence, date, source URL).
  - Flag for human review when the author is unknown, the date is missing, `Credit` mentions a "copy of", the creation date is after 1930, or a signature/modern style is suspected.
  - Prefer Library of Congress items with "no known restrictions".

### W16. Bookkeeping that should be derived
- **Problems:**
  - `EPISODES.md` rows, music rotation, and the music entry duplicated into every `credits.json` are all hand-maintained.
  - Mood → track selection is manual.
  - The keripik kentang episode has no `credits.json` at all, and nothing caught it.
- **Ideal fix:**
  - Music credit comes from `public/music/licenses.md` at render time, not per-episode copies.
  - `convert` picks the next track by rotation from episode order.
  - `npm run episodes` regenerates `EPISODES.md` (status derived from files present: draft / voiced / captions / script / rendered), with free-text notes kept in a sidecar.
  - Validation requires `credits.json` whenever images exist.

### W17. Voice loudness policy contradicts itself
- **Problem:** `PLAN.md` says *always* render with `--normalize`. `AGENTS.md`/`PRODUCTION_GUIDE.md` say normalize only when outside −18…−11 LUFS. Five of six voiceovers in this batch peak at 0.0 / −0.1 dBFS. Because they sat within range, they shipped un-normalized and un-limited.
- **Ideal fix:** one rule in one place: **always** apply the non-destructive chain (80 Hz high-pass, −14 LUFS, −1.5 dBTP limiter) at render time. The raw voice stays untouched; the chain lives in the render mix, not by rewriting `voice.wav`.

### W18. Building props: metadata is hand-measured, display size is capped
- **Problem:**
  - `groundBottomFrac`, `bodyHeightFrac`, `heroBoost` and halo radius are guessed per prop.
  - Display size is `min(370, size × heroBoost)`, so thin or wide art (Wright Flyer, airplane, bicycle) can never get bigger and reads small.
  - Stroke width is normalised by display size, so small props get chunky strokes.
- **Ideal fix:**
  - Compute art bounds automatically (render each prop once in the kit and measure, or declare a tight `bbox` per drawing).
  - Size props by **real-world scale relative to the stickman** (`worldHeightCm`) plus a "hero emphasis" factor, instead of a square `size`.
  - Lift the global cap; let the layout engine decide.
  - Add a `Kit-Props` mode showing each prop **next to a stickman at true scale**.

### W19. Docs: too many, overlapping, partly aspirational
- **Problem:** seven agent-facing docs repeat rules with drift:
  - `DESIGN_REVIEW.md` still cites `groundY = 0.80`, "7 sets", "7–14 videos/day";
  - `AGENTS.md` claims engine behaviour in marketing language ("smart", "physically coupled") that holds only for a handful of named props;
  - the normalize rule conflicts (W17).

  An agent can't tell what's implemented from what's aspirational.
- **Ideal fix:**
  - `AGENTS.md` keeps only identity + hard rules (short).
  - `PRODUCTION_GUIDE.md` keeps the workflow (commands only).
  - A **generated** `REFERENCE.md` (from schema + `PROP_META` + poses) documents what's actually supported.
  - Archive `DESIGN_REVIEW.md` into `docs/history/`.
  - `PLAN.md` stays as channel strategy with no technical rules.
  - CI fails if `REFERENCE.md` is stale (like the catalog check).

### W20. No tests around the risky logic
- **Ideal fix:** unit tests for the converter (timing alignment, scene splitting, id/pose fixes), caption alignment, layout collision resolution, and schema validation, plus a golden test that converts a fixture draft and snapshots the resulting `script.json`. Add them to CI.

---

## 2. Visual problems (identity is open)

Observed in this batch's storyboards and frames, and in the composition code.

### V1. Every scene is the same composition
- **Problem:** stickman(s) standing at the left and right edges on one ground line, one prop floating between them, headline on top, caption on the bottom. Scale, depth, camera height and framing barely change: the only variation is a 1.0/1.15/1.28 zoom and a 6 % push. Across 80 scenes this reads as a slideshow.
- **Ideal fix:** a library of ~10 named **stage compositions**, chosen per scene (by the converter, with author hints):
  - `twoShot`, `overTheShoulder`, `heroObjectCloseup` (object fills 50 % of the frame, character small in a corner reacting);
  - `characterCloseup` (head and shoulders, face fills the frame for reactions);
  - `wideEstablishing` (tiny characters, big era set);
  - `splitCompare` (before/after, two panels);
  - `diagramBoard` (object as a blueprint with labelled parts);
  - `crowd`, `walkAndTalk` (characters move across the frame), `timelineStrip` (years laid out horizontally).

  Each composition defines HUD slots, so collisions are solved by design (ties into W4).

### V2. Characters are small and leave the middle of the frame empty
- **Problem:** the stickman is ~510 px tall (~26 % of frame height), feet at 73.5 %. The band between the headline (~15–29 %) and the heads (~47 %) is mostly empty background on almost every frame. On a phone the faces, which carry the emotion, are tiny.
- **Ideal fix:**
  - Bigger default character scale in medium shots.
  - Real `characterCloseup` shots.
  - Move the headline down into the dead band when there is no year stamp.
  - Let compositions crop characters at the waist instead of always showing full bodies.

### V3. Characters can't *do* things (one static pose per scene)
- **Problem:** a scene is one pose (plus a spring from `fromPose`). Nobody walks in, picks something up, hands an object over, opens an umbrella, rides a bike, or falls and gets up. The draft's intent ("rider straddles the Laufmaschine and pushes with his feet", "host opens an umbrella under the sun") cannot be expressed.
- **Ideal fix:**
  - A **beat timeline** inside a scene: `actions: [{ at: "word:keseimbangan" | ms, who, do: "walkTo" | "pickUp" | "handTo" | "ride" | "open" | "pose", args }]`, with keyframes resolved from caption word times.
  - **Character–prop rigs** for common interactions: hold by grip, ride with seat/handlebar/pedal IK, push/pull, sit on, operate.
  - Locomotion along a path with foot-lock.

### V4. Secondary characters are mannequins; nobody interacts
- **Problem:** only the lead lip-syncs, gazes and reacts (W7). Two characters never face each other in conversation, react to each other, or share an object. Crowds are flat repeats.
- **Ideal fix:**
  - Per-character gaze targets (default: look at the speaker or the hero object).
  - Reaction beats (nod, flinch, laugh) on caption keywords.
  - A "conversation" composition with alternating speaker emphasis.
  - Crowds with varied scale, pose offsets and depth.

### V5. Props are icons, not objects with states
- **Problem:** props have one look and a gentle bob. The stories are about *how things work*, but nothing works:
  - the umbrella never opens or folds ("mudah dilipat" is the narration);
  - the safety brake's catch exists only as a one-off 6-frame snap I added;
  - the elevator never falls and catches (the whole point of the 1854 demo);
  - the plane never flies across the frame;
  - pedals never turn;
  - the button never gets sewn or buttoned.
- **Ideal fix:**
  - Props declare **states** (`open/closed`, `folded`, `engaged`, `riding`) and **mechanisms** (wheel spin tied to travel, pedal crank, canopy open spring), driven by scene actions (V3).
  - Hero props get one signature animation each.
  - Make "explain the mechanism" a first-class composition (`diagramBoard`) with step-by-step part highlighting synced to words.

### V6. Gags don't exist in the renderer
- **Problem:** `gag` is a string; the only implemented effect is a crate/sack/claspLocker shudder plus a scrape SFX. All six drafts' gags ("host opens an umbrella under the blazing sun, looks confused"; "European eyes the fork suspiciously"; "boneshaker rider vibrates") rendered as ordinary scenes.
- **Ideal fix:**
  - A small **gag catalog** built from V3 actions + V5 prop states, each with timing and SFX: `doubleTake`, `slowTurnToCamera`, `propMalfunction`, `squintSuspicious`, `bumpyRide` (one controlled vibration exception), `wrongTool`, `faceplantRecover`.
  - Drafts pick from the catalog (W14).

### V7. Backgrounds are generic, pale, and repeat within an episode
- **Problem:** 10 sets, each with one fixed arrangement. "Ancient" is the same arch-and-palm for Egypt, Greece, China and the Indus Valley. Specific places (Kitty Hawk dunes, the Crystal Palace, a Paris guild workshop, a Saratoga restaurant) are unrepresentable. Episodes cycle 2–4 sets, so the same backdrop repeats 5–8 times. Sun and window elements sit right under the headline card.
- **Ideal fix:**
  - **Composable sets:** base terrain + era/culture dressing modules (architecture, flora, signage, interior furniture) + time of day + weather (rain matters for *payung*). Two seeded variations per set so repeats differ.
  - A few **landmark** sets for recurring places.
  - Keep the top 30 % calm (sky/wall) by design so the HUD never fights the art.

### V8. Too many text layers, and the headline repeats the narration
- **Problem:** most scenes show three text layers at once:
  - **KeyText headline:** usually a paraphrase of the spoken line, for example "Pelindung Matahari" while the voice says "melindungi diri dari terik matahari";
  - **word-by-word caption**;
  - often a **callout**.

  The year stamp then shifts the headline down. On a phone this is busy and redundant.
- **Ideal fix:**
  - Headlines appear on **chapter beats only** (hook, era change, reveal), not every scene.
  - Captions carry the narration.
  - Callouts label parts.
  - Merge the year stamp into the headline card as a unified "chapter card".
  - Validate a max of 2 text layers per scene.

### V9. Captions collide with the ground and characters' feet
- **Problem:** the caption band (~71–79 %) overlaps `groundY` (73.5 %). Every grounded prop's base, wheels and contact shadow, and every character's feet, are covered in most frames. (The cause: the caption was moved up to stay above the bottom 20 % platform UI, while the stage ground stayed where it was.)
- **DECIDED (owner, 2026-12-10): move captions into the upper empty band.**
  - Captions become an upper-band element (roughly 25–35 % down the frame, between the headline/chapter card and the characters' heads). They stay clear of the top 10 % safe zone and never overlap faces.
  - The stage keeps the lower part of the frame: characters, feet, grounded props and contact shadows must be fully visible above the bottom 20 % platform UI zone. With captions gone from the bottom, the ground line can be re-tuned for that.
  - The layout engine (W4) reserves the caption band as a fixed HUD slot. Headline/chapter cards (V8), callout labels (W5) and floating props must never enter it.
  - Re-check caption contrast against busier backgrounds and sky elements in that band; V7 already asks for a calm top 30 %.
  - Update `AGENTS.md` safe-zone/caption text, `Caption.tsx`, the QA safe-zone overlay, and the collision lint together.

### V10. Prop color and identity aren't consistent across cuts
- **Problem:** the hero object changes color between scenes because the draft picks `color` per scene: the umbrella goes red → amber → teal → amber, the fork teal → coral → amber. That reads as different objects.
- **Ideal fix:** an episode-level `objects` registry (`{ "umbrella": { "color": "coral" } }`) that scenes reference. The converter enforces continuity; per-scene color is only for deliberate change.

### V11. Hero props read small; thin art suffers most
- **Problem:** the 370 px cap (W18) plus floating placement beside characters means the invention, the subject of the video, is often the third-largest thing on screen. The Wright Flyer, airplane and bicycle read as small icons. Diagram halos make physical objects look like UI badges.
- **Ideal fix:**
  - Scale by world size plus the composition role (hero gets ≥ 35 % frame width in `heroObjectCloseup`).
  - Reserve halos for true diagrams.
  - Give hero props more internal detail at large sizes.

### V12. Images are an afterthought
- **Problem:** at most one small duotone photo per episode, slapped in with tape, mid-frame, competing with the headline and characters.
- **Ideal fix:** an `archivalReveal` composition: the photo fills 60–80 % of the frame, Ken Burns drift, the host small in the foreground pointing, and a caption card. Allow sequences of 2–3 archive images. Allow a "photo → line drawing" morph into the prop.

### V13. Camera language is timid
- **Problem:** pushIn/pullOut of 6 %, a ±1.5 % pan, and a 2.5 % punch. Hard cuts dominate. There are no whip pans to a new subject, no rack-focus-style depth blur substitutes, no tilt up the elevator shaft, no tracking shot alongside a moving bicycle.
- **Ideal fix:**
  - Camera moves tied to compositions and actions: `trackWith(subject)`, `tiltUp`, `whipTo(subject)`, `snapZoom(word)`.
  - Stronger reveal punches on hook and eureka.
  - Depth via parallax scale (foreground elements passing in front).

### V14. The hook isn't visually special, and there's no designed ending
- **Problem:**
  - **Hook:** scene 0 uses the same layout as every other scene, plus an `impactBurst` and coral text.
  - **Ending:** the last frame is just the last scene; the "loop line" has no visual loop.
- **Ideal fix:**
  - A dedicated hook composition: the object huge and mid-action, a character reaction closeup, a 1-second visual question.
  - An end beat that visually matches frame 0 so the loop is seamless (same composition, same object state, reversed).

### V15. Stickman and FlatPerson design (identity open)
- **Problem:**
  - The base stickman is clean but generic.
  - Supporting characters differ only by a hat or accessory, so Drais, Otis, Crum and the Wright brothers are interchangeable.
  - `FlatPerson` exists but isn't in the draft catalog, so it's never used.
  - Expression range depends on 6 px paper dots on a black circle, which is hard to read at phone size when characters are small (V2).
- **DECIDED (owner, 2026-12-10): keep stickmen for everyone, and give them distinct silhouettes.**
  - The host stays the amber-glasses stickman and must remain unmistakable.
  - Named and supporting figures get silhouette-defining modules on the stickman rig:
    - hair shapes (bald, short, long, bun, period wigs);
    - facial hair (full beard, moustache, sideburns, as on Otis, Drais and Fleming);
    - body-width/torso variants (slim, broad, round) and height variants;
    - period clothing shapes (frock coat, dress/skirt, robe/toga, apron, overalls, flight jacket);
    - headwear beyond the current hats.

    These are stroke-and-fill shapes attached to the existing joint groups, with the same secondary-motion springs as accessories.
  - Add `figure` presets for recurring named people (for example `wrightBrother`, `otis`, `drais`), so drafts reference a preset instead of a hat.
  - `FlatPerson` is **not** the path forward. Deprecate it after migrating any episode that uses it, and remove it from docs/catalog.
  - Readability: revisit head size and face-feature scale so expressions read on a phone at medium/closeup scale (ties into V2).
  - Add the new modules to the stickman kit sheet and to the generated catalog/prompt (W14) so drafts can request them.

### V16. Palette use is uniform; scenes lack mood shifts
- **Problem:** `accent` rotates amber/teal/coral almost randomly per scene. Every scene is warm paper at the same brightness. Story beats (problem → failure → breakthrough) aren't reflected in colour or light.
- **Ideal fix:**
  - Map story beats to lighting/mood presets: problem = cooler and desaturated paper, failure = coral warning, breakthrough = amber spotlight, impact = full palette.
  - Keep one accent per *chapter*, not per scene.

### V17. FX are generic and don't explain anything
- **Problem:** `sparkle`, `impactBurst`, `dust` and `speedLines` are used as decoration. I added `speedLines` to plane scenes only to fake motion.
- **Ideal fix:**
  - FX tied to actions and mechanisms: motion trails behind actual movement, impact on actual contacts, "click" marks when a mechanism engages.
  - Drop decorative sparkle as a default.

---

## 3. Suggested target architecture (summary)

```
public/videos/<id>/
  draft.json        # ChatGPT output, validated by DraftSchema, never edited by tools
  overrides.json    # optional manual patches (scene-level, merge-by-id)
  voice.wav         # local only
  captions.json     # Whisper DTW + alignment report
  script.json       # GENERATED by `npm run convert`
  convert-report.md # every automatic decision, for human review
  credits.json      # images only; music credit derived from licenses.md
  assets/

src/schema.ts        # zod: DraftSchema, ScriptSchema, enums → TS types + validators + catalog + REFERENCE.md
src/layout/          # stage compositions, bounding boxes, collision resolver, HUD slots
src/actions/         # scene beat timeline: walkTo, pickUp, handTo, ride, open, gag presets
src/props/<category>.tsx + PROP_META capabilities (holdable/rideable/workstation/pullable/states)
scripts/convert.ts   # draft + captions → script (Appendix A), idempotent
scripts/produce.ts   # multi-id, bundle once, cleanup, collision lint, filmstrip QA, --preview
scripts/transcribe.ts# vocabulary prompt, sequence alignment, unique temp paths, --all-pending
scripts/episodes.ts  # regenerate EPISODES.md from folder state
```

**Backward compatibility:** existing rendered episodes don't need re-rendering, but must keep validating. Provide `npm run migrate` that converts old `script.json` files to the new schema (coordinates kept as overrides) rather than keeping two code paths forever.

## 4. Suggested order of work

1. ✅ **Schema + validation** (W2, W13) and the **file roles** (W3). Everything else builds on these.
   *Done 2026-12-10:* enums in `src/catalog.ts`; zod `DraftSchema` / `ScriptSchema` / `OverridesSchema` + audits in `src/schema.ts` (script types are inferred from it); `npm run validate -- <id>|--all` (`scripts/validate.ts`); `npm test` (`tests/schema.test.ts`, with three real batch drafts as fixtures); `yearStamp` accepts `{decade}` / `{circa}`; unknown props throw at render time and draw a placeholder in Studio. Still open for phase 2: the converter that applies `overrides.json` (the schema exists, nothing consumes it yet). Legacy `script.json` year stamps without evidence are warnings, not errors (gunting, sikatgigi, kancing, kit-demo).
2. ✅ **Converter** (W1) with the timing algorithm from Appendix A, tests (W20), and the convert report.
   *Done 2026-12-10:* `npm run convert -- <id>|--all [--check]` (`scripts/convert.ts`, pure logic in `scripts/lib/convert.ts`, Python-compatible difflib port in `scripts/lib/difflib.ts`); `overrides.json` with keyed character/prop patches, image mapping and split-half patches (`scripts/lib/overrides.ts`; validation checks draft + overrides); prop layout data moved to `src/props/meta.ts`; `convert-report.md` per episode; golden tests reproduce all six batch `script.json` files and CI fails on stale output. Rule drift found: kancing, payung and garpu had been converted before the "callouts force closeup → medium, label y 0.32" rule, so their regenerated scripts differ slightly from the rendered MP4s (callout labels 1 % lower, three kancing scenes medium instead of closeup, kancing s5 stamp now "± 2000 SM"). Layout heuristics are still Appendix A; collision-aware layout is phase 3 (W4/W5).
3. ✅ **Layout engine + collision lint + callout split** (W4, W5), including moving captions into the upper band (V9, decided).
   *Done 2026-12-10:* shared geometry in `src/layout/stage.ts` (HUD bands, camera projection, character/prop/image/label boxes) used by both the renderer and the tools; collision + safe-zone lint in `src/layout/lint.ts` (3 samples per scene, wired into validate / produce / convert); engine in `scripts/lib/layout.ts` (seed + coordinate-descent search, shot widening as a last resort); captions in a fixed upper slot at 32.2 %; callouts split into world anchor + HUD label; teal caption slot in the QA overlay. The six batch episodes lay out with zero lint issues and no hand coordinates (the pesawat photo now gets its position from the engine). Not done: semantic intent (`focus`, `heldBy`) and named stage compositions are V1/phase 5; the 13 legacy episodes keep their hand coordinates and show lint warnings (163) under the new HUD until they are re-laid out.
4. ✅ **Prop capabilities + all-characters-alive** (W6, W7), then **actions/beat timeline** (V3) and **prop states** (V5). Build the stickman silhouette modules (V15, decided) alongside the rig changes.
   *Done 2026-12-10:* capabilities in `PROP_META` (`holdable`, `rideable`, `workstation`, `pullable`, `tether`, `shudderOnGag`, `focus`, `states`); `VideoComposition.tsx` no longer branches on prop names. Staging (`src/scene/staging.ts`) resolves `holds` / `rides` / `speaker` and the `actions` timeline (`pose`, `walkTo`, `pickUp`, `handTo`, `putDown`, `ride`, `state`, `move`) for the renderer and the lint alike; drafts and overrides anchor beats to narration words (`"at": "word:buka"`), the converter resolves them and carries finished beats into split halves. Every character gets gaze, a reaction beat and can hold or ride; the speaker gets the mouth pulse. Rig: `hold` and `ride` poses, distance-driven gait, hand/foot IK targets. States drawn for umbrella (open/closed), lightbulb (on/off), safety brake (idle/engaged) and elevator (cut: fall and catch); bicycle/draisine wheels and pedals turn with travel. Silhouettes: hair, facial hair, build, height, outfit modules, three new hats, 25 figure presets (`Kit-Figures`), auto-assigned by character id; FlatPerson deleted after migrating its three uses. The six batch episodes now hold umbrellas and forks, ride the draisine and bicycle, open/fold the umbrella, engage the brake, cut the 1854 rope and fly the planes, all at zero lint issues. Not done: `diagramBoard` step-by-step mechanism compositions (V5, moves to phase 5 with stage compositions), button sewing/buttoning, face-feature scale for readability (V15/V2), foot-lock during walks is distance-matched rather than truly pinned.
5. ✅ **Stage compositions** (V1, V2, V11, V12, V14) and **gag catalog** (V6).
   *Done 2026-12-10:* `composition` scene field with 14 named compositions (`presenter`, `twoShot`, `overTheShoulder`, `heroObjectCloseup`, `characterCloseup`, `wideEstablishing`, `splitCompare`, `diagramBoard`, `crowd`, `walkAndTalk`, `timelineStrip`, `archivalReveal`, `hook`, `loopEnd`). The converter picks them (authored hints win; hook first, loopEnd last, archive photos → archivalReveal, true diagrams or ≥2 callouts → diagramBoard, first visit to a background → wideEstablishing; no named composition twice in a row; moving/holding scenes and split halves keep the generic framing) and the layout engine seeds each one before the collision search. Shared geometry in `src/layout/compositions.ts`; furniture drawn by `src/components/Composition` (blueprint board, split panels + `panels` captions, background crowd, year timeline strip). V2: headline sits at 0.15 (dead band gone), presenter/twoShot figures grow 6–12 %, characterCloseup is a deliberate knee crop (scale > 1.3 is exempt from the bottom/left lint). V11: `hero` props may grow to 600 px (heroObjectCloseup ≥ 35 % of frame width), halos kept only on true diagrams. V12: archivalReveal photo ~60 % of the frame, static camera with Ken Burns drift, images shown in sequence, small host in front. V14: hook hero is on screen at frame 0; loopEnd brings back the hook's hero (same colour/state) and settles the host into the hook pose for the last beat. diagramBoard callouts take `atMs` (drafts: `"at": "word:…"`) and render numbered steps with a pulse on the part. V6: `gag: { type, who?, prop?, at }` from `GAG_NAMES` expands in `src/scene/gags.ts` into ordinary staging beats (new `lookAt` / `shake` actions, poses, prop states) plus timed SFX; free-text gags still validate but do nothing. Batch: payung s12 slowTurnToCamera, garpu s9 squintSuspicious, sepeda s9 bumpyRide, kancing s6 stepped diagram. Not done: `crowd`/`timelineStrip`/`splitCompare` are only used when authored (no batch scene asks for them yet); the face-feature scale pass and a real end-card remain for the visual identity phase.
6. ✅ Tooling polish: produce batching and naming (W10, W11), QA filmstrip (W12), transcription (W8, W9), image fetcher (W15), derived bookkeeping (W16), loudness rule (W17), prop sizing (W18).
   *Done 2026-12-10:* W10/W11: `produce` takes several ids, `--all`, `--all-pending` (outputs older than script/voice/captions), bundles once per batch into a private folder it removes, skips failed episodes and carries on, `--preview` (half resolution), `--concurrency`; outputs are `out/<id>/<id>{.mp4,-preview.mp4,-qa.png,-credits.txt}`. W12: the QA sheet is a filmstrip, one row per scene (start, first beat, end) with a panel of metadata and every audit/lint/readability issue for that scene, plus hook (f0/f12/f30) and loop (last frame vs f0) rows; `--boxes` draws the lint boxes; new readability lint (scene 1.5–5 s, prop ≥ 90 px, headline line ≤ 30 chars). W8/W9: transcription runs each episode in a worker with its own temp folder (no shared `tmp.json`), `--jobs N` in parallel, `--all-pending`, a Whisper vocabulary prompt from the draft's proper nouns and foreign terms; caption policy "spoken words, script spelling": `scripts/lib/caption-align.ts` fixes spelling, spacing and ASR errors on proper nouns / foreign terms, keeps wording, numbers and long divergences, logs everything to `captions.log.json` (shown in `convert-report.md`); `npm run captions:fix` for manual corrections. W15: `npm run image:fetch` (Commons file or loc.gov item) downloads a ≤ 1200 px copy and writes the credits entry from source metadata, with `review` flags (unknown author, created after 1930, reproduction, non-free licence, unsigned artwork) that need a `reviewedBy`. W16: `EPISODES.md` is generated (`npm run episodes [--check]`) from the folders + `EPISODES.notes.json`; music rotation comes from the episodes' `script.json` in id order; credits audit shared by validate and produce; music credits from `licenses.md`; render marks the episode rendered. W17: loudness is applied at every render on a cached `.cache/voice.mix.wav` (80 Hz high-pass, closed-loop gain to −14 LUFS, 4× oversampled limiter at −1.5 dBTP; measured −14.1 LUFS / −1.5 dBTP), `voice.wav` is never modified, `--normalize` is gone. W18: `npm run props:measure` renders `Kit-PropBounds` and writes real art bounds to `src/props/bounds.json` (11 props had wrong `groundBottomFrac`/`bodyHeightFrac`, now corrected; legacy warnings 163 → 161); `Kit-PropScale` shows every prop at seed size beside the host; display cap 370 → 480 px; wide art (Flyer, airplane, bicycle, draisine) seeds at 290 px and the engine refines objects-first and people-first and keeps the cheaper (pesawat s6/s7: the Wright brothers now stand at equal height). Not done: per-prop real-world height (`worldHeightCm`) and automatic sizing from it; stroke-weight normalisation across props; small floating props (lightbulb, gear, questionMark) still read small next to the host at their 130 px seed; `bounds.json` is measured but not yet used by the layout engine (it still uses the corrected hand metadata).
7. ✅ **Docs consolidation** (W19) and **ChatGPT prompt regeneration** (W14) last, generated from the final schema.
   *Done 2026-12-10:* W14: object colour registry (`colors` in the draft and `overrides.script`; the converter gives every prop one colour per episode: registry, else its first colour, and reports what it unified; all six batch episodes had at least one object changing colour between cuts); the prompt asks for `colors`, makes `newAssets` mandatory for unknown props, and drops per-scene prop colours from its example; `npm run validate -- <id> --message` prints a paste-ready Indonesian "fix your draft" reply built from the raw draft; the KATALOG block was already generated (`npm run catalog`). W19: `REFERENCE.md` generated by `npm run reference` (frame and HUD numbers, catalog, figures, props with capabilities and measured art height, actions, compositions, gags, music credits, field tables with types and JSDoc notes from the zod schemas, the npm commands; CI `--check`), with composition and action labels kept next to their code as `Record<Name, string>` so a missing one is a type error; `AGENTS.md` cut from 275 to ~90 lines of identity and hard rules (engine descriptions and marketing language removed, generated files listed as never hand-edited); `PRODUCTION_GUIDE.md` rewritten as the pipeline in order (setup, folder table, nine steps, an overrides cheat sheet checked against `OverridesSchema`, legacy note); `PLAN.md` reduced to strategy (stale technical rules, `--align-script`, FlatPerson and hand "done" markers removed); README, `CLAUDE.md`, Copilot and Cursor pointers updated; `DESIGN_REVIEW.md` moved to `docs/history/` (this brief stays at the root until item 8 is done). Not done: everything in item 8 below, plus the face-feature scale pass and a real end card left over from phases 4–5.
8. Visual identity pass (V7, V8, V13, V15, V16, V17) once the engine can express it. Prototype on one episode (suggestion: `d12-v03-rempengamanlift`, which needs a fall-and-catch mechanism, a crowd, a landmark set and an archival reveal), then roll out.
   *Done 2026-12-10 (prototype approved by the owner the same day; other episodes not re-rendered by request):* `scripts/lib/identity.ts` runs after compositions and before layout: V16 story beats (authored `beat` wins; else hook/loop by position, problem/attempt cues before the first eureka scene, breakthrough until a new year or a happy/celebrate cue, split halves inherit) → chapters; one accent and `mood` per chapter; V8 headline + year stamp only on chapter starts, rendered as one transient `ChapterCard` (year tiles in an accent tab, out after `CHAPTER_CARD_MS` = 1.9 s), callouts delayed past it, and a lint error when a callout would share the screen with the card; V13 motivated cameras in `src/layout/camera.ts` shared by renderer and lint (`tiltUp`, `trackWith`, `snapZoom` with `cameraAtMs` / draft `cameraAt`, `whipTo` with streaks and whoosh; the layout engine falls back to `static` when a move collides; hook camera kept); V7 `variant` (mirrored set on each revisit), `time: "dusk"`, `weather: "rain"`, landmark `exhibitionHall`; V17 sparkle and still speed lines dropped, motion trails, contact impacts (`contacts` in prop meta) and click marks with tick/thud SFX; V15 face features grow up to 1.25× on small figures. Lift episode: s8–s10 in the exhibition hall, sparkle overrides removed. All six batch scripts are regenerated (CI requires it); only the lift episode is rendered. Rollout: AGENTS.md states the rules as approved; the audit warns when a `text` override puts a headline inside a chapter. V7 calm band: suns ride in the top corner, and windows, boards, pictures, gears and the planet sit on the wall below the text band in all sets (`Kit-Backgrounds` dashes the band); `Kit-BackgroundLooks` shows mirrored, dusk and rain; rain falls only on open-sky sets and hides the sun, interiors get only the grey light. End card: not built, by design: AGENTS.md rules out outros and the designed ending is the `loopEnd` match back to frame 0 (V14).

---

## Appendix A: Timing & layout algorithm used for the 2026-12-10 batch

This worked and should be the baseline for `scripts/convert.ts`:

1. **Word alignment:** tokenize all scene narrations in order (`lowercase`, strip non-word chars), and tokenize `captions.json` the same way. Run `difflib.SequenceMatcher(autojunk=False)` and map each script word to its matched caption index. Unmatched script words inherit `previousMatch + 1`.
2. **Word onset:** mirror `normalizeCaptionTimings()` in `Caption.tsx`:
   - `onset = timestampMs − baseDur(text) × 0.44`, where `baseDur = clamp(90 + letters × 45, 130, 760)`;
   - clamp to `≥ prevTimestamp + 0.35 × (timestamp − prevTimestamp)`.
3. **Scene boundaries:** `start(scene i) = round10(onset(first word of scene i) − 80 ms)`. Scene 0 starts at 0. The last scene ends at `round(voiceDuration × 1000)` (`calculateMetadata` adds the tail).
4. **Split > 5000 ms:** split at the word onset nearest the scene midpoint. Duplicate the visuals, give the second half a different camera (`pushIn↔pullOut`, `pan→pushIn`) and shot, set its props to `enter: "none"`, drop callouts and `gag`, and keep identical `text` (KeyText stays steady). Report scenes < 1500 ms; don't auto-merge them.
5. **Pose sanity:** unknown pose → `point`. Non-lead `carry` → `idle` (until W7 is fixed).
6. **Layout heuristics** (coordinates as frame fractions):
   - **Characters:**
     - 1 character: `x 0.30`, scale 1.0;
     - 2 characters: `0.22 / 0.68` (`0.18 / 0.72` with a grounded prop), scale 0.95, last flipped to face the host;
     - 3 characters: `0.16 / 0.42 / 0.66`, scale 0.88;
     - a non-lead `fail` pose is clamped to `x ≤ 0.5`.
   - **Grounded props:** size 240, `x 0.62` (`0.60` on zoomed shots) when solo, `0.45` between two characters.
   - **Floating hero:**
     - 1 character: `(0.60, 0.46)` size 185; small accents (`questionMark`, `lightbulb`, `gear`, `book`, `speechBubble`) at `(0.66, 0.34)` size 130;
     - 2 characters: `(0.45, 0.50)` size 175;
     - 3 characters: `(0.42, 0.38)` size 190;
     - aircraft size 240 (hits the 370 px cap).
   - **Two floating props:** 1 character: `(0.54, 0.50) s175` + `(0.64, 0.36) s145`. 2 characters: `(0.44, 0.52) s165` + `(0.56, 0.38) s140`.
   - **Floating accent with a grounded hero:** `(0.68, 0.45)` solo or `(0.45, 0.45)`, size 115.
   - **Zoomed shots:** clamp prop `x ≤ 0.62`.
   - **Callouts:** target at the hero prop's computed center, raised by 18 % of its display height. Label `x = clamp(targetX − 0.02, 0.30, 0.56)`; two labels at `0.26` / `0.52` (second one 0.05 lower). Label `y = 0.37` with a year stamp, else `0.32`. Any scene with callouts is forced from `closeup` to `medium`.
   - **Prop entry delays:** `4 + 4 × index` frames.
7. **Music:** next track in rotation (no consecutive repeats), mapped from the draft's `music.mood`.
8. **Caption fixes used:** whole-token-run replacement keeping the first token's start/timestamp and the last token's end.
