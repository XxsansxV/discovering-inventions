# Production Guide & Agent Playbook

Step-by-step operational playbook for producing weekly short-form Indonesian videos (**5 uploads/week**) to the locked channel standard defined in [AGENTS.md](./AGENTS.md). Follow this checklist for every new video so quality, timing, physics, and safe zones never regress.

---

## 1. Producing a New Video (5-Step Pipeline)

Every new video is **purely data** inside a single canonical folder — **do not duplicate into `src/videos/` and do not edit `src/Root.tsx`**.

```
public/videos/<video-id>/          # folder name == "id" in every JSON file
  draft.json         # ChatGPT DRAFT SCRIPT, saved verbatim. Never edited by tools or agents.
  narration.txt      # The narration exactly as voiced (optional title line first)
  overrides.json     # Optional manual patches: { "script": {...}, "scenes": { "s3": {...} } }
  script.json        # GENERATED render input (draft + timings + layout + overrides)
  voice.wav          # Provided human voiceover (never alter pitch or timing)
  captions.json      # Whisper word-level JSON WITH DTW `timestampMs`
  assets/            # Public-domain / CC0 / CC-BY archival photos (if any)
  credits.json       # written by `npm run image:fetch`: { file, sourceUrl, author, license, title, date, review? }
  captions.log.json  # every caption spelling fix / kept divergence (transcribe + captions:fix)
  .cache/            # derived render mix voice.mix.wav (gitignored)
```

### Step 1 — Transcribe `voice.wav` with Whisper DTW enabled (Indonesian default)
- **Any audio format accepted:** If the human supplies a non-WAV or arbitrarily named recording (e.g. `voice.m4a`, `WhatsApp Audio.opus`, `.ogg`, `.mp3`, `.aac`, `.flac`, `.webm`) in `public/videos/<video-id>/`, both `npm run transcribe` and `npm run produce` automatically detect it and convert it to canonical `voice.wav` (48 kHz 16-bit PCM via `ffmpeg`, preserving exact pitch/timing and leaving the original file untouched). Always keep `"voiceFile": "voice.wav"` in `script.json`. (If multiple audio files sit in the folder without `voice.wav`, ask which take to use.)
- Generate `captions.json` via `npm run transcribe -- <video-id>` (several ids, or `--all-pending` for every voiced episode without captions; `--jobs N` runs episodes in parallel, default 2, splitting the CPU threads). Whisper `large-v3-turbo`, `language: "id"` (or `script.lang`), DTW token timestamps, and a vocabulary prompt built from the draft's proper nouns and foreign terms. Each run uses its own temp folder, so parallel runs never clash.
- **Caption policy: captions show what is spoken, with the script's spelling.** After transcription the words are aligned to the narration (`draft.json` / `script.json`). Spelling is normalised to the script for proper nouns, foreign terms and close ASR errors (`Love Machine` → `Laufmaschine`, `velocity` → `velocipede`, `satupun` → `satu pun`), keeping the DTW timings. Wording differences, numbers and long divergences are **kept** as spoken (the voice may legitimately deviate) and printed as `KEPT` for review. Every change goes to `captions.log.json` and into `convert-report.md` → "Captions".
- **Manual caption fix:** `npm run captions:fix -- <video-id> "<as heard>" "<correct>" [--nth N]` rewrites one phrase in `captions.json` (timings kept) and logs it. Never hand-edit `captions.json`.
- **Why DTW is mandatory:** `whisper.cpp`'s raw `startMs`/`endMs` (`offsets.from`/`offsets.to`) linearly smear words across trailing inter-sentence silences, causing subtitles to drift **+300–560 ms late** by the end of sentences. `Caption.tsx` and `VideoComposition.tsx` run `normalizeCaptionTimings()` automatically on `timestampMs` to lock subtitles, Stickman mouth animation, and music auto-ducking within **±20–60 ms** of real speech.
- If a specific voiceover still needs a tiny global shift, add optional `"captionsOffsetMs": -40` (negative = earlier, positive = later) to `script.json` instead of editing component code.

### File roles & validation

- `draft.json` is the source of truth for story and visual choices. If it is wrong, get a corrected draft from ChatGPT instead of editing it.
- `overrides.json` holds any manual fixes (moved props, changed poses, …) so they survive re-conversion. Arrays in a scene patch replace the whole array.
- `script.json` is generated. Episodes produced before 2026-12-10 have no `draft.json`; their `script.json` counts as already converted.
- `npm run validate -- <id>` (or `--all`) checks every file present against the zod schemas in `src/schema.ts`. Allowed values live in `src/catalog.ts`. Errors name the scene and field and suggest the closest valid value, e.g. `scenes[s11].characters[host].pose: invalid value "open"`.
- Rejected: values outside the catalog, unknown fields, placeholder ids or ids that differ from the folder name, unknown props not declared in `newAssets`, year stamps not backed by `facts`/narration (in `draft.json`; a warning in legacy `script.json`), and narration that does not match `narration.txt`.
- `yearStamp` takes an exact year (`1893`, negative = SM), `{ "decade": 1850 }` (shows "1850-AN" / "1850s") or `{ "circa": -2000 }` (shows "± 2000 SM").

### Converting a ChatGPT draft into `script.json`

`script.json` is generated: never write or hand-edit it for an episode that has a `draft.json`.

1. **Validate the draft:** `npm run validate -- <video-id>`. Fix content problems by getting a corrected draft from ChatGPT, or record the correction in `overrides.json` (e.g. `"scenes": { "s11": { "characters": { "host": { "pose": "point" } } } }`).
2. **Build `newAssets` props first:** add each name to `PROP_NAMES` in `src/catalog.ts` and its layout data to `src/props/meta.ts`, implement the drawing (`200×200` flat-2D craft standard, Section 2), then run `npm run catalog`.
3. **Find & log archival images:** for each draft image `search` hint, source a verified public-domain / CC0 / CC-BY image into `assets/`, fetch it with `npm run image:fetch -- <video-id> "File:Name.jpg"` (Wikimedia Commons) or `npm run image:fetch -- <video-id> <loc.gov item url>` (`--as name` to rename): it downloads a ≤1200 px copy into `assets/` and writes the `credits.json` entry from the source metadata. Entries with a `review` list (unknown author, created after 1930, a reproduction, a non-free licence, unsigned-looking artwork) must be checked by a person, who then deletes `review` and adds `"reviewedBy": "<name>"`; `validate` warns until then. Map the image and map it in `overrides.json` → `"scenes": { "s8": { "images": [{ "file": "assets/x.jpg" }] } }` (layout defaults and the draft caption are filled in). Use `"images": []` if no licensable image can be verified, and mention it in your report.
4. **Transcribe** (Step 1), then **convert:** `npm run convert -- <video-id>`. It aligns narration to the Whisper words, cuts scenes at DTW onsets, splits scenes over 5 s, lays out characters/props/callouts, picks the music track (`overrides.json` → track already in `script.json` → next track of the mood in rotation over earlier episodes in id order), and writes `script.json` plus `convert-report.md` listing every automatic decision and audit issue.
5. **Iterate in `overrides.json`, not `script.json`:** after the QA storyboard (Step 3), put every fix (pose, background, fx, transitions, coordinates via keyed `characters` / `props` patches, `"props": []` to drop props, a split half like `"s4b"`) in `overrides.json` and re-run `npm run convert`. Re-running with unchanged inputs is a no-op; CI runs `npm run convert -- --all --check` and fails if a committed `script.json` is stale.
6. **Exact wording fidelity:** never edit, translate, or rephrase `narration`, `text`, or `callouts[].text` from the draft.

### Step 2 — Rules the converter applies (and legacy `script.json` editing)
Align scene cuts to sentence/clause breaks from `captions.json` (each scene **2–5 s**, never > `5000 ms`, new visual change at least every 3 s, characters on screen **≥ 80%** of runtime, max **1** visual gag, max **7 words** per `text` line).

| Category | Available Values |
|---|---|
| **Backgrounds (10)** | `workshop`, `street`, `field`, `sea`, `lab`, `space` *(night)*, `home`, `ancient`, `industrial`, `office` |
| **Stickman Poses (14)** | `idle`, `walk`, `run`, `point`, `think`, `shrug`, `surprised`, `celebrate`, `fail`, `carry`, `pull`, `build`, `look-up`, `sit` |
| **Stickman Faces (8)** | `neutral`, `happy`, `surprised`, `worried`, `thinking`, `smug`, `determined`, `eureka` |
| **Accessories (11)** | `glasses` *(Host)*, `topHat`, `bowler`, `goggles`, `labCoat`, `cap`, `crown`, `toolbelt`, `scarf`, `wig`, `apron` |
| **Props** | See `PROP_NAMES` in `src/catalog.ts` (or the KATALOG block in `CHATGPT_PROMPT.md`). Placement metadata lives in `PROP_META` in `src/props/meta.ts`. |
| **Transitions (6)** | `cut` *(default)*, `slide`, `whipWipe`, `paperTear`, `iris`, `inkSwipe` *(never repeat a non-cut transition twice in a row)* |
| **FX (5)** | `impactBurst`, `sparkle`, `dust`, `speedLines`, `eureka` |
| **Shot Framing** | `"wide"` *(default, 1.0×)*, `"medium"` *(1.15×)*, `"closeup"` *(1.28×)* |
| **Camera Moves** | `"pushIn"`, `"pullOut"`, `"pan"`, `"static"` *(alternate between scenes)* |
| **Music Library (9)** | `music/curious-01..03.mp3`, `music/tension-01..03.mp3`, `music/warm-01..03.mp3` *(rotate so no two consecutive videos repeat a track)* |

### Step 3 — Validate & Generate the QA Storyboard (Offline, ~10 s)
```bash
npm run lint
npm run produce -- <video-id> --qa
```
This runs in a single command (100% offline using self-hosted `public/fonts/`):
- Validates `script.json` against the schema (catalog values, field names, id = folder, year-stamp evidence) plus rules (durations, gaps/overlaps, word counts, ≥80% character time, transition repeats, gag count, asset existence, DTW `timestampMs` presence).
- Audits credits (shared with `validate`): every image in `assets/` needs a complete `credits.json` entry, `review` flags must be resolved, the music track must be listed in `public/music/licenses.md`.
- Reports `voice.wav` loudness, peaks and silences > 1.5 s. **Loudness is always fixed at render:** `produce` builds `.cache/voice.mix.wav` (80 Hz high-pass, closed-loop gain to **−14 LUFS**, 4×-oversampled limiter at **−1.5 dBTP**) and renders from it. `voice.wav` itself is never modified; `--normalize` is gone.
- Runs the layout lint (overlaps between characters, props, images and callout labels; anything rising into the caption/headline band; safe-zone breaches) and the readability lint (scene outside 1.5–5 s, a prop under 90 px, a headline line over 30 characters), sampled with the real camera.
- Renders the **QA filmstrip** `out/<id>/<id>-qa.png`: one row per scene with three tiles (start, the first beat, end) beside a panel listing background, composition, shot, camera, transition, gag, narration, beats and every issue for that scene; plus a HOOK row (frames 0/12/30) and a LOOP row (last frame next to frame 0). Coral dashed lines are the UI safe zones, teal the caption slot. Add `--boxes` to draw the lint boxes (characters, props, images, labels).

**Batches:** `npm run produce -- <id> <id> …`, `--all`, or `--all-pending` (episodes whose outputs are older than `script.json`, `voice.wav` or `captions.json`). One Remotion bundle is shared by the whole batch; an episode that fails its audit or render is reported and skipped, the rest continue. `--preview` renders a fast half-resolution `out/<id>/<id>-preview.mp4`; `--concurrency N` sets Remotion's per-render threads. Set `TMPDIR` to a folder on disk for big batches (Remotion bundles fill a small `/tmp`).

### Step 4 — Inspect the QA Storyboard & Fix Layout Before Rendering MP4
Open `out/<id>/<id>-qa.png` and check every row against the QA Gate in Section 3 below. Fix any overlap, safe-zone graze, or floating prop in `overrides.json`, re-run `npm run convert`, and re-run `--qa` until every row is clean.

### Step 5 — Render Final H.264 MP4 & Watch End-to-End
```bash
npm run produce -- <video-id> --render
```
Outputs `out/<id>/<id>.mp4` (`1080×1920`, `30 fps`, H.264, `yuv420p`) via the generic `Video` composition, plus `out/<id>/<id>-credits.txt` (image and music credits for the upload description), and marks the episode rendered in `EPISODES.notes.json` / `EPISODES.md`. Watch the rendered video to verify motion, audio levels, micro-SFX, and subtitle-to-voice sync, then write a concise 3–6 line report.

---

## 2. Non-Negotiable Craft Rules (Hard-Won Lessons)

### Characters & Animation
- **No shaking / no jitter:** Never add per-frame `noise2D` joint boil or high-frequency (>1.5 Hz) continuous sine loops on torso, head, or limbs. Use calm slow breathing (`~0.35 Hz`, `< 0.5°`) + **Pose → Hold → Accent Beat** synced to `captions.json`.
- **Foot-Lock Leg IK:** Grounded poses pin feet cleanly to `LAYOUT.groundY = 0.735`. Don't override `y` on normal standing characters (only background `faceless` crowds use a slight depth offset like `y: 0.77`).
- **Arm IK for Crafting (`build`):** When a Stickman uses `"pose": "build"` next to a prop with the `workstation` capability (`pottersWheel`, `clayLump`), place the character within `~0.18–0.24` frame width of the prop (e.g., character `x: 0.41–0.43`, workstation `x: 0.63–0.65`) so 2-bone analytical Arm IK reaches and physically touches the clay/turntable instead of gesturing in air.
- **Physical Rope & Carry Coupling** (any character, not just the lead):
  - A `carry` pose in a scene with a `tether` prop (`rope`) and a `pullable` prop (`crate`, `sack`, `boulder`) becomes the braced `pull` pose, and `TetheredRope` runs from the puller's animated fists to the ring (with synced `sfx-scrape.wav` when `gag` is set).
  - `"holds": "<prop>"` puts a `holdable` prop in a character's hand(s) by its grip; one-handed props switch an idle character to `hold`, two-handed ones to `carry`. The converter turns a `carry` pose with nothing to carry into `holds` of the nearest free holdable prop, or `idle` if there is none.
  - `"rides": "<prop>"` (or a `ride` action) seats a character on a `rideable` prop with hands on the bar and feet on the pedals (bicycle) or kicking the ground (draisine).
- **Show how it works with `actions`:** add beats in `overrides.json` (`"actions": [{ "at": "word:buka", "do": "state", "prop": "umbrella", "state": "open" }]`) or ask for them in the draft. Prefer one beat that demonstrates the mechanism over decoration. Moving beats (`walkTo`, `ride` with `toX`, `move`) are linted at their start and end, so a ride that ends in the right safe zone fails validation; shorten it.
- **Named people:** use a `figure` preset (`Kit-Figures` sheet) or set silhouette modules; give each person in a scene a different silhouette.

### Props, Backgrounds & Composition
- **Layout is generated:** `npm run convert` seeds positions from the rules below and then searches for the arrangement with zero lint overlaps (it may slide or slightly shrink characters, move/shrink props and images, place callout labels, and widen a zoomed shot as a last resort; every such change is listed in `convert-report.md`). The rules below describe what it optimises for; for a legacy `script.json` they are still the manual checklist.
- **Compositions:** every converted scene gets a named `composition` (hook, heroObjectCloseup, diagramBoard, archivalReveal, loopEnd, …) that decides framing, hero size and any furniture (blueprint board, split panels, timeline strip). Set `composition` in the draft or `overrides.json` only to force one (`splitCompare` needs two props and `panels`; `timelineStrip` and `crowd` are never picked automatically). Use catalog gags (`gag.type`), never free text; one or two per video.
- **No levitating physical objects:** Floor objects that default to `"floating"` (such as `clayPot`) MUST include `"placement": "grounded"` when placed beside a character on the floor so they sit on `LAYOUT.groundY` with a ground contact shadow.
- **Match historical eras:** Use `ancient` for antiquity (e.g. Mesopotamia, chariots, early tools), `industrial` for 18th–early 20th c. factories/machinery, `office` for modern desk inventions, `lab` for chemistry/science, `sea` for maritime, `space` for astronomy/rockets.
- **Safe-zone framing on zoomed shots (`"shot": "medium"` / `"closeup"`):** World space zooms `1.15×–1.28×` around the focal subject (HUD stays locked in safe zones). Keep hero props within `x: 0.20–0.66` on `medium`/`closeup` scenes so zoomed objects never drift past the right 15% safe margin.
- **Callout + ImageFrame separation:** When a scene has both a `Callout` and an `ImageFrame`, place them on opposite sides (e.g. `Callout` at `labelX: 0.25`, `ImageFrame` at `x: 0.65, width: 320`) so there is clean daylight between cards.
- **Building new reusable assets:** Add new props into the appropriate category module under `src/props/` (`vehicles.tsx`, `workstations.tsx`, `editorial.tsx`, `wearables.tsx`, or a new category file) and register them in `src/props/index.tsx` (`PropName`, `PROP_NAMES`, `PROP_META`, `DRAWINGS`). Every prop MUST use a `200×200` viewBox, size-normalized stroke weight, flat 2D multi-layer craft (zero gradients), and a complete `PROP_META` entry (`defaultPlacement`, `heroBoost`, `groundBottomFrac`, `bodyHeightFrac`, plus capabilities such as `holdable`, `rideable`, `workstation`, `pullable`, `states`, or `diagramHalo` where applicable; see AGENTS.md §5.3); verify visually with `npx remotion still Kit-Props out/kit/props-sheet.png`. Any new background in `src/components/Backgrounds/index.tsx` MUST have 3 parallax planes, `TONES` muted surfaces, `3.5px` `inkSoft`/`inkFaint` outlines, and floor aligned to `y ≈ 1358`.
- **Prop sizing check (W18):** after adding or redrawing a prop run `npm run props:measure`. It renders `Kit-PropBounds`, writes the real art bounds to `src/props/bounds.json` (`--check` verifies it locally; needs ImageMagick) and lists `PROP_META` `groundBottomFrac` / `bodyHeightFrac` values that disagree with the drawing; fix them. Then look at `Kit-PropScale` (every prop at its layout seed size beside the host) to confirm it reads at a believable size next to a person. Wide art (`wrightFlyer`, `airplane`, `bicycle`, `draisine`) seeds at 290 px; the normal display cap is 480 px. When space is tight the layout engine tries shrinking objects before people, and keeps whichever costs less.
- **Keep `CHATGPT_PROMPT.md` synced:** Whenever any prop, background, pose, face, accessory, FX, or transition is added, renamed, or removed, run `npm run catalog` and commit the updated [CHATGPT_PROMPT.md](./CHATGPT_PROMPT.md) in the same commit (`npm run catalog -- --check` runs in CI).

### Subtitles, Sound & Integrity
- **Facts only from the script:** Never invent dates, names, labels, or callout text that aren't backed by `script.json` `facts`/`narration`.
- **Flat 2D purity:** Zero CSS/SVG gradients, zero glossy effects, zero 3D, zero pure `#000000`/`#FFFFFF`, zero `<feTurbulence>` filters.
- **Licenses logged:** Every image in `credits.json`, every music/SFX/font in `public/music/licenses.md`. Never use watermarked or unverified assets.

---

## 3. Pre-Ship QA Gate Checklist

Before delivering any video, verify all 10 items on `<slug>-qa.png` and `<slug>.mp4`:

1. [ ] **Hook (< 3 s):** Staggered hook headline + `evolvePath` underline + expressive Host + hero prop stop scrolling immediately.
2. [ ] **Safe zones:** Zero headlines, year stamps, captions, callouts, faces, or hero props inside the top 10%, right 15%, or bottom 20% dashed guides.
3. [ ] **Zero overlaps:** No collisions between `KeyText`, `YearStamp`, `Callout`, `ImageFrame`, characters, props, or `Caption`.
4. [ ] **Clean character motion:** Zero shaking/tremor, feet locked cleanly to floor, Arm IK touching workstations on `build` scenes, smooth glide on same-character cuts.
5. [ ] **Grounded stage physics:** All physical objects grounded with shadows at hero scale; ropes and carried items physically coupled to animated hands.
6. [ ] **Era & visual variety:** Era-appropriate backgrounds, varied `shot`/`camera` framing, visual change at least every 3 s, no repeated non-cut transitions.
7. [ ] **Locked subtitle sync:** Whisper DTW `timestampMs` present (`0` warnings from `produce.mjs`), amber highlight hits on the spoken beat, captions clear during real pauses, mouth cadence rests during pauses.
8. [ ] **Balanced audio:** Voice clear (`~-14 LUFS`, no clipping), music ducking smoothly underneath, micro-SFX crisp and unobtrusive, no pitch/timing edits.
9. [ ] **Factual & license compliance:** All text/dates/callouts match verified script facts; every asset logged in `credits.json` and `public/music/licenses.md`.
10. [ ] **Clean repo & lint:** `npm run lint` passes with 0 errors; no leftover test renders or unused assets in `public/` or `out/`.

---

## 4. Team Collaboration & Handoff Protocol

- **Claim before building:** `EPISODES.md` is **generated** (`npm run episodes`; CI runs `--check`): status comes from the files (`drafted` → `captioned` → `scripted`, then `rendered` / `posted` from the sidecar), music from `script.json`. Hand-entered facts (owner, notes, rendered/posted dates) live in `EPISODES.notes.json`: add your name as owner there before starting so nobody duplicates work.
- **Branch per episode or batch:** Work on a short-lived branch (e.g. `vid/d01-v04-peniti` or `batch/2026-12-01`), pass `npm run lint` and `npm run produce -- <id> --qa`, then merge to `main`.
- **Keep shared engine changes separate:** If you add a reusable prop (`src/props/index.tsx`), background (`src/components/Backgrounds/`), or core fix (`src/VideoComposition.tsx`), merge it cleanly to `main` (or keep it clearly scoped) so teammates can rebase without conflicts.
- **Never commit local binaries:** `voice.wav`, `voice.raw.wav`, `.cache/`, `out/`, `brand-kit/`, and `.whisper-cpp/` are gitignored by design. Commit only code, shared `public/music/` & `public/fonts/`, docs, and lightweight `public/videos/<id>/{draft.json,narration.txt,overrides.json,script.json,convert-report.md,captions.json,captions.log.json,credits.json,assets/*}`.

