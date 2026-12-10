# AGENTS.md: Human Inventions Short-Form Video Channel

You are the production agent for a short-form animated video channel about human inventions. You build videos in **Remotion** (React + TypeScript). A human supplies a script and a voiceover recording; you turn them into finished vertical videos for TikTok, Instagram Reels and YouTube Shorts.

Read this whole file before doing anything (and consult [PRODUCTION_GUIDE.md](./PRODUCTION_GUIDE.md) for the step-by-step weekly batch playbook and pre-ship QA checklist). Do not change the visual identity, theme or character spec unless the human explicitly asks.

## 1. Goal and vibe

- **Tone:** serious and fact-driven, but playful. Think "smart, curious friend explaining something astonishing," with an occasional dry joke. The narration carries the facts; the visuals carry the humor.
- **Look:** warm, tactile editorial sketchbook. Warm paper backgrounds with soft muted tonal depth, crisp charcoal ink foreground characters, punchy flat accent colors, and hard-edge offset editorial cards. Clean and uncluttered. Not corporate, not childish.
- **Energy:** quick and clear. A new visual change at least every 3 seconds. Never a static frame for more than 3 seconds.
- **Humor rule:** at most **one** visual gag per video, delivered through a character reaction or a prop, never by changing the facts. Never make jokes at the expense of real people or groups.
- **No object-only videos.** A character (stickman or flat vector person) must be on screen in at least 80% of the runtime. Objects, images and text support the characters; they never replace them.

## Language

- **Channel language: Indonesian (`"lang": "id"`).** All narration, captions (`captions.json`), on-screen text (`text`), callouts (`callouts[].text`), image captions (`images[].caption`), and year-stamp era labels (`SM` for negative/Before Common Era years; `BCE` only when `"lang": "en"`) are in **Indonesian**.
- **Exact script fidelity:** never translate, correct, or rephrase script text (`narration`, `text`, `callouts`, `title`). Use the supplied Indonesian text **exactly as given**. If something looks wrong or mismatched against the voiceover, flag it in your report rather than silently editing it.
- **Number formatting:** follow Indonesian conventions when numeric quantities appear on screen — dot (`.`) for thousands and comma (`,`) for decimals (e.g., `1.500`, `3,14`; helper `formatLocalizedNumber()` in `src/script.ts`). Four-digit calendar years on `YearStamp` remain standard plain numerals (e.g., `1968`, `3500 SM`).
- **Instruction fields may stay in English:** production metadata and authoring hints in raw script drafts (`character`, `props`, `gag`, `image`, plus component enums like poses, faces, backgrounds, and transitions) may remain in English.
- **Backward compatibility:** `script.json` supports an optional `"lang": "id" | "en"` field (defaulting to `"id"` for new videos). Existing English videos without `"lang"` remain untouched and must continue to render cleanly.

## 2. Technical specs

- Resolution **1080x1920** (9:16), **30 fps**, H.264 MP4, `yuv420p`.
- Length 35-50 s, determined by the voiceover file. Use `calculateMetadata` to set duration from the audio length plus 0.5 s tail. Never hardcode durations.
- Safe zones for platform UI: keep all essential content and captions **out of the bottom 20%, right 15% and top 10%** of the frame.
  - The frame is split into fixed bands, defined once in `src/layout/stage.ts` (`HUD`) and shared by the renderer, the layout engine and the lint: top 10% platform UI → `YearStamp` (centred at 14.5%) → `KeyText` headline (top at 11.8%, or 19% under a year stamp, max 2 lines) → **caption slot at 32.2%** → stage from 39% down to the bottom 20% platform UI.
  - Captions live in the upper caption slot (decided 2026-12-10), so the stage below keeps feet, grounded props and contact shadows fully visible. Ground line: `LAYOUT.groundY = 0.735`.
  - HUD elements (`YearStamp`, `KeyText`, `Caption`, callout labels) render outside the camera transform. Callouts are split: the arrow tip follows a world-space target through the camera; the label is laid out in screen space inside the stage band.
  - Coordinates are produced by the layout engine (`npm run convert`), not by hand. `npm run validate` / `produce` run the collision + safe-zone lint (`src/layout/lint.ts`) at the start, middle and end of each scene: errors for generated scripts, warnings for legacy ones.
- Useful Remotion packages: `@remotion/transitions`, `@remotion/paths` (`evolvePath`, `getLength`), `@remotion/captions`, `@remotion/media-utils`, `@remotion/shapes`, `@remotion/noise`, `@remotion/install-whisper-cpp` (transcription). Install what you need; keep versions aligned.
- Use `spring()` and `interpolate()` for all motion. No CSS transitions or CSS animations (they don't render deterministically).

## 3. Project structure

```
src/
  theme.ts                 <- single source of truth: COLORS, TONES, self-hosted fonts, strokes, layout, springs
  components/
    Stickman/              <- curved-spine SVG rig, 14 poses, 8 faces, 11 accessories, Foot-Lock Leg IK + Arm IK, Host
    Caption/               <- word-by-word editorial captions with amber highlight badge
    YearStamp/             <- tactile split-flap year counter
    Callout/               <- editorial label + evolvePath draw-on arrow
    SceneTransition/       <- cut, slide, whipWipe, paperTear, iris, inkSwipe
    Backgrounds/           <- 10 reusable 3-plane parallax sets (workshop, street, field, sea, lab, space, home, ancient, industrial, office)
    ImageFrame/            <- SVG ink-to-paper duotone + deckle-edge torn archival photo frame
    FX/                    <- tiled paper grain, transient impactBurst, sparkle, dust, speedLines, eureka spotlight
  props/                   <- reusable 200×200 flat-vector hero props (PROP_META) + TetheredRope
  kit/                     <- visual QA sheets (Kit-ContactSheet, Kit-PropScale, Kit-PropBounds, Video-QASheet filmstrip)
  VideoComposition.tsx     <- generic composition (`Video`) driven by script.json via --props
scripts/
  transcribe.mjs           <- Whisper.cpp DTW transcription (parallel, temp-isolated) + spelling alignment to the script (lib/caption-align.ts)
  captions-fix.ts          <- `npm run captions:fix`: one logged manual caption correction
  caption-diff.mjs         <- read-only caption-vs-narration comparison used by produce
  produce.mjs              <- batch validator + QA filmstrip + MP4/preview renderer (one bundle per batch, loudness mix at render)
  image-fetch.ts           <- `npm run image:fetch`: Commons / LoC download + credits.json entry with review flags
  episodes.ts              <- `npm run episodes`: generates EPISODES.md from the folders + EPISODES.notes.json
  props-measure.ts         <- `npm run props:measure`: real prop art bounds → src/props/bounds.json + metadata report
  chatgpt-catalog.mjs      <- syncs/checks the KATALOG block in CHATGPT_PROMPT.md from source code (`npm run catalog`)
public/
  fonts/                   <- self-hosted Poppins (700/800) & Inter (400-700) .woff2 fonts (100% offline renders)
  music/                   <- 9 rotating licensed music tracks (curious/tension/warm) + 8 CC0 SFX + licenses.md
  videos/<video-id>/       <- single canonical folder per video (no src/videos duplication or Root.tsx edits needed)
    script.json            <- scene data (section 8)
    voice.wav              <- human voiceover
    captions.json          <- generated from voice.wav (captions.log.json logs every spelling fix)
    assets/                <- images downloaded for this video (npm run image:fetch)
    credits.json           <- source + license for every image (music credits come from public/music/licenses.md)
out/<id>/<id>.mp4          <- plus <id>-preview.mp4, <id>-qa.png, <id>-credits.txt
```

**Efficiency rule:** the channel uploads **5 videos a week** across a two-person + multi-agent workflow. A new video must be **purely data** inside `public/videos/<video-id>/` (no `src/Root.tsx` registration or `src/videos/` duplication required — render via `npm run produce -- <video-id> --qa --render` using the generic `Video` composition). If you need a new prop or background, build it once as a reusable component in `props/` or `Backgrounds/`, and then reuse it. Do not hardcode colors, sizes or timing inside scenes; always take them from `theme.ts` or `script.json`.

## 4. Visual identity (put these in `theme.ts`)

**Core Colors (`COLORS`)**
- Paper (default background): `#F6EFE3`
- Ink (foreground lines, text, characters): `#2B2B33`
- Amber (main accent, highlights, spoken caption badge, "idea" moments): `#F2A93B`
- Teal (secondary accent, tech/science): `#2A9D8F`
- Coral (warnings, surprise, hook/comic emphasis): `#E76F51`
- Night (dark scenes only: space, night, "eureka" spotlight): `#1F2A44`
- Never use pure black or pure white. Use at most **three** core colors in a single scene (paper + ink + one or two accents).

**Derived Tonal Surfaces (`TONES`)**
- To guarantee instant figure-ground readability on mobile screens, background sets use muted warm surface fills (`paperLight: #FAF5EC`, `paperWarm: #ECE1CD`, `paperDeep: #DFD0B5`, pastel washes `amberSoft`, `tealSoft`, `coralSoft`) and softened background strokes (`inkSoft: #595968`, `inkMuted: #87848C`, `inkFaint: #BEB5A6` at `3.5px`). Full-contrast `#2B2B33` ink is reserved for foreground characters, props, and editorial cards.

**Typography:** Poppins (`700`, `800`) for display headlines, captions, stamps, and callouts; Inter (`400`, `600`, `700`) for secondary text. Self-hosted as local `.woff2` files in `public/fonts/` and loaded via `FontFace` + `staticFile` in `src/theme.ts` so every render runs 100% deterministically and offline.
- **Captions:** `#2B2B33` ink text on a `#FAF5EC` editorial card (`4px solid #2B2B33`, flat offset shadow `CARD_SHADOW: 5px 5px 0px rgba(43,43,51,0.92)`). The active spoken word pops inside a spring-animated `#F2A93B` amber badge with `#2B2B33` ink text (AAA contrast on phones).

**Rendering style**
- Flat 2D vectors, **no gradients, no glossy effects, no 3D**.
- Lines have round caps and round joins. Stroke weights come from `theme.ts`: characters `8px`, props `5px` (normalized by prop size), background scenery `3.5px`, flat-person outlines `4px`, fine details `3px`.
- Editorial UI cards (`KeyText`, `Caption`, `YearStamp`, `Callout`) use crisp flat offset shadows (`CARD_SHADOW`). Archival photo frames use one soft drop shadow (`SHADOW: 0px 8px 12px rgba(43,43,51,0.15)`). Characters and grounded props use fast vector ground contact shadow ellipses instead of CSS blur filters.
- A lightweight tiled SVG paper-grain overlay (`160×160` cotton speckle & fiber pattern, zero `<feTurbulence>` filter) runs over every scene for warmth and fast batch rendering.
- Crisp vector precision: do **not** apply random per-frame noise jitter to character joints or grounded ankles (it reads as nervous tremor). Character warmth comes from curved Bezier spines, spring physics, and clean Pose → Hold → Accent Beat acting.

## 5. Characters

### 5.1 Stickman (the default character)

Built as a **curved-spine, joint-based rig** in SVG (`src/components/Stickman/`), not as separate drawings.

- **Head:** filled ink circle, radius `46px`, cleanly seated at `HEAD_OFFSET = 53px` above the neck (no floating gap). Face features are drawn in paper color on the dark head.
- **Body:** quadratic Bezier curved spine (`150px` torso with per-pose `spineBend` for weight and line-of-action). Arms: upper arm `80px`, forearm `75px`. Legs: thigh `95px`, shin `95px`. Hands and feet are rounded line ends (`22px` foot line allowed when walking/running/sitting/bracing). Far limbs sit at `76%` opacity for depth.
- **Stroke:** `8px`, round caps and joins, ink color (automatically switches to paper on `space` night sets). Elbows and knees are real joints: limbs bend there, never stretch.
- **Total height:** about `510px` at default scale (`RIG_SCALE = 1.14`). Allow scale `0.5x–1.4x` for wide and close shots. Includes a dynamic vector ground contact shadow beneath the feet.
- **Face (the emotion carrier):**
  - Eyes: paper-colored dots (`~6px`), blinking (3-frame squash) deterministically every `2.4–4.0 s`. Specialized eye states: wide + tiny pupil (`surprised`), half-lidded (`smug`), amber starlight (`eureka`).
  - Eyebrows: `4.2px` paper-colored lines, auto-lifted cleanly above glasses rims so expressions never crowd.
  - Mouth: distinct silhouettes (curve, wide D-smile, O-mouth, worried wobble + teal sweat drop, lopsided smirk). Subtle animated cadence when voiceover is speaking.
  - No nose, no ears, no hair on the base character.
  - Named face states: `neutral`, `happy`, `surprised`, `worried`, `thinking`, `smug`, `determined`, `eureka`.
- **Pose library** (16 presets with `spineBend` and Pose → Hold → Accent Beat acting): `idle`, `walk`, `run`, `point`, `think`, `shrug`, `surprised`, `celebrate`, `fail`, `carry`, `pull` (braced lean-back tug, auto-activated when `carry` is paired with a `rope`), `build`, `look-up`, `sit`, `hold` (one hand raised gripping a handle; automatic when holding a one-handed prop), `ride` (seated, hands and feet IK-pinned to the vehicle). Add new poses to `poses.ts`; never hand-keyframe a one-off pose inside a scene.
- **Live hand-coordinate coupling & Arm IK:** `Stickman.tsx` exports `computeStickmanScreenHands(...)` using the exact same skeleton solver as rendering so ropes (`TetheredRope`) and carried objects stay mathematically locked to the character's animated fists on every frame. Crafting (`build`) poses automatically engage **2-bone analytical Arm IK** (`reachTarget`) to physically touch and shape adjacent grounded workstations (`pottersWheel`, `clayLump`) with a deliberate 2-tap rhythm instead of gesturing in empty air.
- **Accessories** attach to head or torso groups with true delayed-spring secondary sway: `topHat`, `bowler`, `goggles` (see-through amber rims so eyes remain expressive), `labCoat` (contoured to spine), `cap`, `crown`, `toolbelt`, `scarf`, `glasses`, `wig` (sculpted baroque silhouette), `apron` (contoured with upper pocket clear of legs), `flatCap`, `aviatorCap`, `bonnet`.
- **Silhouette modules** (`src/components/Stickman/silhouette.tsx`): what makes named people recognisable at phone size, drawn as ink shapes that extend the head and torso outline. `hair` (`bald`, `short`, `parted`, `curly`, `long`, `bun`, `periwig`), `facialHair` (`beard`, `moustache`, `sideburns`, `goatee`), `build` (`regular`, `broad`, `round`), `height` (`short` 0.9×, `regular`, `tall` 1.08×), `outfit` (`frockCoat`, `vest`, `dress`, `robe`, `overalls`, `flightJacket`).
- **Figure presets** (`src/figures.ts`, sheet `Kit-Figures`): recurring people as module bundles, e.g. `"figure": "otis"` (beard, broad, frock coat, top hat), `wilbur`/`orville`, `drais`, `fleming`, plus archetypes (`ancientRuler`, `victorianLady`, `factoryWorker`, …). Explicit modules on the character win over the preset; accessories merge. The converter assigns a preset automatically when a character's `id` is a preset name. Two characters in one scene should never share a silhouette.
- **The host / recurring character:** stickman with crisp round amber glasses + subtle paper lens glint. Appears in at least one scene of every video as the audience stand-in.
- **Crowds:** background stickmen drawn smaller (`~0.55x`), flat ink with `faceless: true`, animating on simple loops.
- **Everyone is alive:** the declared `speaker` (default host) gets the mouth pulse and the main accent beat; every other character watches the speaker (or a prop as it pops in) and gets its own reaction beat on a different spoken word. Anyone can hold, carry, pull or ride.

### 5.2 Flat vector person (removed)

`FlatPerson` was removed in refactor phase 4: everyone is a stickman, and named figures get distinct silhouettes from the modules and presets above. Its three uses (wheel s3a, zipper s3a and s5) were migrated to `figure` presets.

### 5.3 Props & Backgrounds Craft Standard (For Building New Assets)

Never ship sparse 4-shape floating icons for featured inventions. Whenever a video needs a new prop in `src/props/index.tsx` or a new background in `src/components/Backgrounds/index.tsx`, build it once to this standard:

- **Props (`src/props/index.tsx`):**
  - Author inside a **`200×200` viewBox** with size-normalized ink stroke weight (`(5.2 / displaySize) * 200`, round caps/joins) and pure flat 2D multi-layer storytelling craft (planks, fasteners/rivets, wood seams, rims/spokes, flat `TONES` shading surfaces, subtle paper highlight arcs — zero gradients).
  - Register every prop in `PROP_META` with:
    - `defaultPlacement`: `"grounded"` for physical heavy objects/vehicles/workstations (wheels, carts, crates, machines, benches) or `"floating"` for conceptual/diagram overlays (`lightbulb`, `questionMark`, `axle`, `gear`, `stickyNote`).
    - `heroBoost`: `1.22–1.56` for hero inventions/vehicles/workstations so they carry real visual weight (~280–360 px on stage); `1.08–1.15` for small accent icons.
    - `groundBottomFrac` & `bodyHeightFrac`: exact bottom-touch fraction (`~0.90–0.92`) so grounded bases/wheels seat precisely on `LAYOUT.groundY = 0.735` with a crisp vector floor contact shadow ellipse, and stacked grounded props stack cleanly without overlap.
    - **Capabilities** (the composition reads these, never prop names): `holdable` (`grip` point in viewBox fractions, 1 or 2 `hands`, optional `angle`/`scale`; two-handed grips sit on the near edge), `rideable` (`seat`, `bar`, optional pedal `crank`, `wheelR`), `workstation` (`reach` point for `build` Arm IK), `pullable` (`ring` for `TetheredRope`), `tether` (draws as the rope), `shudderOnGag`, `focus` (preferred camera/FX focal point), `states` (first = default).
    - If the prop has `states`, its drawing reads `state` / `fromState` / `stateT` / `stateAge` from `DrawingProps` (use `stateMix`) and animates the change; wheeled props read `travel` so wheels and pedals turn with the distance moved.
    - `diagramHalo: true` on floating conceptual/technical diagrams so the viewer instantly reads *"diagram"* vs. *"physical object on stage"*.
  - **No levitating physical objects & no treadmill motion:** workstations (e.g. `pottersWheel`, `clayLump` on a wooden stool) reach down to `LAYOUT.groundY` so their working surface sits at character hand height. Wheeled props rotate strictly in proportion to horizontal roll-in distance and brake cleanly with a slight tilt.
- **Backgrounds (`src/components/Backgrounds/index.tsx`):**
  - Build **3 parallax layers** (`far`, `mid`, `near`) driven by `parallax` (`-1..1`).
  - Use warm `TONES` surface fills and muted `3.5px` `TONES.inkSoft` / `TONES.inkFaint` outlines so backgrounds never compete visually with `#2B2B33` foreground characters or hero props.
  - Align the stage floor/horizon line cleanly with `LAYOUT.groundY = 0.735` (`y ≈ 1358–1375` in the `1080×1920` viewBox) and keep center-stage uncluttered behind characters and props.
- **Catalog sync rule (`CHATGPT_PROMPT.md`):** whenever a prop, background, pose, face, accessory, FX, or transition is added, renamed, or removed, run `npm run catalog` and commit the updated [CHATGPT_PROMPT.md](./CHATGPT_PROMPT.md) in the same commit (`npm run catalog -- --check` is enforced in CI).

## 6. Animation rules

**Motion language**
- **Draw-on:** arrows (`Callout`) and headline marker underlines (`KeyText`) **draw themselves** with `evolvePath` instead of fading in. This is the signature of the channel.
- **Springs:** only use the three presets in `theme.ts` (`soft`, `snappy`, `bouncy`).
- **Anticipation, squash-and-stretch & Foot-Lock IK:** energetic poses (`surprised`, `celebrate`, `fail`, `eureka`) pull back with a 3-frame anticipation crouch, volume-preserving squash-and-stretch (max `12%`), and a single crisp reaction hop with knee-bend landing cushion. Grounded poses use **2-bone analytical Leg IK** (Law of Cosines) so feet remain 100% locked to the floor without sliding or clipping. Hats, scarves, and garments lag behind body motion via a delayed soft spring.
- **Pose → Hold → Accent Beat choreography (no frantic fidgeting):** after snapping into a pose, characters hold with calm slow breathing (`~0.35 Hz`, `< 0.5°` torso sway) and fire **one deliberate spring-eased emphasis beat** synced to a key mid-scene word from `captions.json` (plus deliberate 2-tap crafting on `build` and synced pull-hold-recover on `carry`). Avoid high-frequency continuous sine loops on torso, head, or limbs.
- **True word-onset cadence & smart auto-gaze:** mouth cadence pulses cleanly from `captions.json` word timestamps (resting between words) on the scene's `speaker`. The speaker's eyes track the active prop/image; listeners watch the speaker; everyone glances toward delayed props on arrival.
- **Beat timeline (`actions`):** characters act on narration words instead of holding one pose: `pose`, `walkTo` (gait phase follows distance, so feet don't slide), `pickUp`, `handTo` (arc between hands), `putDown`, `ride` (hop onto the saddle, then travel with spinning wheels and turning pedals), `state` (umbrella opens, bulb switches on, brake pawls engage, elevator rope is cut and the platform caught), `move` (a plane flies). Staging is resolved in `src/scene/staging.ts`, shared by the renderer and the lint.
- **Grounded stage physics, physical coupling & hero props:** heavy physical props (`woodenCart`, `spokedCart`, `pottersWheel`, `crate`, `sack`, `clayLump`) auto-seat cleanly on `LAYOUT.groundY` with ground contact shadows and hero presence (`1.22x–1.56x` display boost, optional `placement: "grounded" | "floating" | "held"` override in `script.json`). Floating diagram props (`axle`, `gear`, `wheel`, `solidWheel`) carry a subtle flat blueprint halo. When a scene pairs a `rope` with a character and heavy prop, `TetheredRope` dynamically connects the puller's live animated hands (`computeStickmanScreenHands`) directly to the crate's iron pull-ring (pulling taut on `comedicTugCurve` peaks while scraping the crate with friction dust). Held props (`holds`, `pickUp`, or a `carry` pose next to a `held`/auto-carry prop) align their grip point with the holder's hand(s). Rolling props (`woodenCart`, `spokedCart`, `solidWheel`, `wheel`) roll smoothly into place with wheel rotation locked to actual horizontal travel and brake cleanly.
- **Reaction beats:** on `surprised` or `eureka` beats, the host performs an unmistakable 10–14 frame recoil/hop + eyebrow lift, then cushions cleanly onto grounded feet.

**Camera, editorial shot framing, parallax & scene changes**
- World space gets a gentle camera move (`pushIn` 100% -> 106%, `pullOut`, or `pan`) composed with optional editorial shot framing (`shot: "wide" | "medium" | "closeup"` — `1.0x`, `1.15x`, `1.28x` centered toward the lead character & hero prop for visual variety across cuts), paired with **3-plane background parallax** (`far`, `mid`, `near`) and a subtle 8-frame micro-settle punch on hook/reveal cuts (`impactBurst`, `eureka`). Alternate moves between scenes. Match backgrounds to historical eras (`ancient` for antiquity, `industrial` for 18th–early 20th c. factories, `office` for modern desk inventions, etc.). HUD elements stay fixed inside safe zones.
- Same-character continuity: when consecutive scenes share the same background and character `id` across a hard `cut`, the character glides smoothly from its previous `x` over 12 frames instead of teleporting.
- Photos and images: spring slap-in + masking tape slap + slow Ken Burns drift (`1.0 -> 1.11`).
- Transitions between scenes: mostly **hard cuts on the beat of the voiceover**. Use 10-frame transitions (`slide`, `whipWipe`, `paperTear`, `iris`, or `inkSwipe`) for big topic changes only, with subtle outgoing-scene parallax push-back (`translateX(-6%) scale(0.97)`) on directional wipes. Never use the same transition twice in a row.
- Scene length: 2-5 seconds. A single scene never exceeds 5 seconds.

**On-screen text & hooks**
- **Scene 0 Hook:** opening scene gets bold staggered word-by-word hook typography, coral emphasis on the final hook word, and an `evolvePath` amber underline so the first 3 seconds stop scrolling immediately.
- **KeyText:** max **7 words** per line, crisp editorial card + `evolvePath` underline. Consecutive sub-scenes sharing identical `text` stay rock-solid without redundant re-slamming.
- **Captions (Whisper DTW acoustic sync):** always on, word-by-word highlighted via Whisper `captions.json` with language `"id"` (or `script.lang`), `large-v3-turbo` model, and DTW `timestampMs` enabled (`npm run transcribe -- <video-id>`). `normalizeCaptionTimings()` automatically anchors word onsets/ends to `timestampMs` (eliminating `whisper.cpp`'s +300–560 ms sentence-end `offsets.from/to` drift and silence stretching) and feeds the same normalized timings to `Caption`, Stickman `computeWordPulse`, and `MusicTrack` auto-ducking. Pages auto-group to 1–3 words / max ~20 chars (breaking cleanly at clauses and gently scaling font size down from `52px` only for extra-long Indonesian words so captions never wrap awkwardly or graze the right 15% safe zone), swap with a 40 ms visual lead via latest-started-token lookup (zero tail-overlap lag across consecutive words), and clear cleanly during real speech pauses. Optional `captionsOffsetMs` in `script.json` supports per-video fine-tuning. Always compare `captions.json` against the script narration and flag mismatches rather than silently fixing them.
- **`YearStamp`:** tactile split-flap charcoal tiles with warm paper numerals and an amber era pill badge (`SM` for Indonesian `lang: "id"`, `BCE` for English `lang: "en"`) in the top-safe area (`y = 0.145`).

**FX (transient & targeted):**
- `impactBurst`: 6 radiating amber/ink strokes that fire outward AND retract cleanly over 18 frames (never stays frozen), anchored to the focal prop/character.
- `sparkle`: staggered 4-point editorial stars orbiting *around* the focal prop without covering it.
- `dust`: cartoon puff clouds anchored dynamically to the active character's feet.
- `speedLines`: continuously streaming horizontal teal/ink motion streaks.
- `eureka`: flat-vector `Night` spotlight cutout (zero gradients!) + expanding amber starburst rays + lightbulb prop + ding SFX.

## 7. Images, music and sound

**Images.** You may find images online to support scenes (historical photos, patents, diagrams, artwork).
- Prefer **public domain / CC0** sources: Wikimedia Commons, Library of Congress, Smithsonian Open Access, NASA, Internet Archive, Pixabay. If an image requires attribution (CC-BY), record it.
- Never use images from news sites, stock sites with restrictive licenses, or anything with a visible watermark. Never use logos or copyrighted characters. If unsure of the license, don't use it and say so in your report.
- Log every image in `credits.json`: `{ file, sourceUrl, author, license }`.
- **Unify the look (`ImageFrame`):** every photo runs through an inline SVG `<feColorMatrix>` warm ink-to-paper duotone (`#2B2B33` darks -> `#F6EFE3` highlights), mounted in a 16-step deckle-edge torn paper frame with soft shadow, slight rotation (`-3°` to `+3°`), spring slap-in, and amber masking tape strips.
- When a photo of a real person from the past is used, keep it as a framed "portrait" prop; don't animate the face.
- Don't use images of living private people. Don't use photos of children.

**Music.**
- Royalty-free tracks that explicitly allow commercial use on social platforms (YouTube Audio Library, Pixabay Music, Free Music Archive CC0/CC-BY, Incompetech with attribution). Record the track, source and license in `public/music/licenses.md`.
- Rotating library of **9 verified tracks** in `public/music/` across three moods: **curious** (`curious-01..03`), **tension** (`tension-01..03`), and **warm** (`warm-01..03`). Rotate tracks so no two consecutive videos use the same one.
- Music sits **under** the voice: about -24 dB relative to speech, auto-ducking by an extra 6 dB whenever the voice is speaking. Fade in over 0.5 s and out over 1 s. Loop or trim to length.

**Sound effects.** Event-synced procedural CC0 micro-SFX in `public/music/` (logged in `licenses.md`), wired automatically by `SfxLayer`: `sfx-whoosh.wav` on non-cut transitions, `sfx-pop.wav` on `impactBurst`, `sfx-pop-soft.wav` on delayed prop entrances, `sfx-ding.wav` on `eureka`, `sfx-thud.wav` on `dust`, `sfx-tick.wav` on `YearStamp` flips, `sfx-scribble.wav` on `Callout` / hook draw-ons, and `sfx-scrape.wav` synced to comedic tug peaks. SFX peak at about -12 dB below voice peaks.

**Voice.** The human supplies the voiceover recording (ideally `voice.wav`, or any common audio format/filename such as `.m4a`, `.opus`, `.ogg`, `.mp3`, `.aac`, `.flac`, `.webm`). If a non-WAV or differently named audio file is dropped in `public/videos/<video-id>/` without `voice.wav`, convert it to canonical `voice.wav` (48 kHz 16-bit PCM via `ffmpeg` — handled automatically by `npm run transcribe` and `npm run produce` via `scripts/audio-utils.mjs`, preserving the original file untouched) and always reference `"voiceFile": "voice.wav"` in `script.json`. Never alter the pitch or timing. You may apply light normalization (target about -14 LUFS integrated / -1.5 dBTP via `--normalize`) and trim leading/trailing silence only. If the audio is noisy, clipped or has long gaps, flag it in your report; don't silently fix it.

## 8. script.json format

The authoritative schema is `src/schema.ts` (zod; `ScriptSchema`, `DraftSchema`, `OverridesSchema`); allowed values live in `src/catalog.ts`. File roles (`draft.json` → `overrides.json` → generated `script.json`) are described in PRODUCTION_GUIDE.md §1 "File roles & validation". Run `npm run validate -- <video-id>` after every change. `id` must equal the folder name. `yearStamp` accepts a year number, `{ "decade": 1850 }` or `{ "circa": -2000 }`, and the year must be backed by `facts`/narration.

```json
{
  "id": "d02-v03-post-it",
  "title": "Lem gagal yang mengubah dunia",
  "lang": "id",
  "year": 1968,
  "voiceFile": "voice.wav",
  "captionsFile": "captions.json",
  "captionsOffsetMs": 0,
  "music": { "track": "curious-03", "mood": "curious", "file": "music/curious-03.mp3" },
  "facts": ["Spencer Silver (ahli kimia 3M) mengembangkan perekat lemah pada 1968", "..."],
  "scenes": [
    {
      "id": "s1",
      "startMs": 0,
      "endMs": 2800,
      "narration": "Sebuah lem yang gagal justru memudahkan hidup jutaan orang.",
      "background": "lab",
      "accent": "amber",
      "characters": [
        { "type": "stickman", "id": "host", "pose": "surprised", "face": "surprised", "x": 0.44, "scale": 1.0, "accessories": ["glasses"] }
      ],
      "props": [
        { "name": "stickyNote", "x": 0.68, "y": 0.5, "enter": "popIn", "color": "amber", "placement": "floating" }
      ],
      "images": [ { "file": "assets/silver.jpg", "treatment": "duotone-torn", "x": 0.25, "y": 0.38 } ],
      "text": ["LEM GAGAL"],
      "yearStamp": 1968,
      "camera": "pushIn",
      "shot": "medium",
      "callouts": [ { "text": "PEREKAT LEMAH", "targetX": 0.68, "targetY": 0.5, "color": "amber" } ],
      "fx": ["impactBurst"],
      "transitionOut": "cut",
      "gag": null,
      "speaker": "host",
      "actions": [ { "atMs": 1400, "do": "pickUp", "who": "host", "prop": "stickyNote" } ]
    }
  ]
}
```

Staging fields (all optional): characters take `figure` / `hair` / `facialHair` / `build` / `height` / `outfit`, `holds` and `rides` (a prop name, `"name#2"`, or an index); props take `state` and `flip`; scenes take `speaker` and `actions` (`atMs` is scene-relative; drafts and overrides write `"at": "word:<kata>"` and the converter resolves it to the word's onset). `npm run validate` checks every reference: the prop exists, can be held/ridden, has that state, and the anchor word is in the narration.

Compositions and gags (optional): `composition` names the stage set-up (see `COMPOSITION_NAMES` in `src/catalog.ts`; the converter picks one when it is absent), `panels` gives splitCompare its two captions, `props[].hero` lets a composition's hero exceed the normal size cap, `callouts[].atMs` makes a diagramBoard callout appear as a numbered step, and `gag` is either `null` or `{ "type": "<GAG_NAMES>", "who"?, "prop"?, "atMs"? }`, which expands into staged beats plus SFX (`src/scene/gags.ts`). Scripts also accept the staging actions `lookAt` (`target`: `"camera"`, a character id or `"prop:<ref>"`) and `shake` (`who` or `prop`, `durMs`, `amp`).

If the script has a scene breakdown but missing fields, make sensible choices following this file and note them. Scene timings come from the voiceover (use `captions.json` word timings to align cuts), not from guesswork. Keep any future schema additions strictly optional for backward compatibility.

## 9. Workflow for each video

1. Place all video files in one canonical folder: `public/videos/<video-id>/` (`draft.json`, `narration.txt`, optional `overrides.json`, generated `script.json`, `voice.wav`, `captions.json`, `assets/`, `credits.json`). No `src/Root.tsx` edits or `src/videos/` duplication needed.
2. Transcribe `voice.wav` to `captions.json` via `npm run transcribe -- <video-id>` (or `--all-pending`; Whisper language `"id"` by default, `large-v3-turbo` model, **DTW `timestampMs` enabled**). Captions show what is spoken, spelled as in the script: review the printed `KEPT` divergences, and fix a remaining mishearing with `npm run captions:fix` (never by hand).
3. Check that every prop, background and pose used already exists (`Kit-ContactSheet` shows all 14 poses, 8 faces + Host, and 10 backgrounds). Build missing ones as reusable components first.
4. Find and treat images (section 7), logging credits as you go, then generate `script.json` with `npm run convert -- <video-id>` (PRODUCTION_GUIDE.md "Converting a ChatGPT draft"). Fixes go in `overrides.json`, never in the generated `script.json`.
5. **Validate & generate the single-image QA storyboard first:** run `npm run produce -- <video-id> --qa` (`--boxes` draws the lint boxes). Inspect the generated `out/<id>/<id>-qa.png` filmstrip (one row per scene: start / beat / end, with the scene's issues beside it, plus hook and loop rows) and verify:
   - Zero character shaking/tremor, no frantic sine-wave fidgeting, and grounded feet locked cleanly to the floor (no sliding or floor clipping).
   - Physical props grounded solidly on `LAYOUT.groundY` with contact shadows (never levitating in mid-air), and hero invention props scaled prominently enough to read effortlessly on a phone.
   - Active physical interactions actually connected (ropes tethered from live animated hands to prop anchor rings; carried objects seated in hands; crafting `build` hands reaching grounded workstations via Arm IK).
   - Era-accurate backgrounds receding cleanly behind foreground ink, varied `shot` framing where appropriate, and deliberate `Callout` arrows with zero overlaps.
   - No overlapping elements, no text clipping, nothing inside UI safe zones (bottom 20%, right 15%, top 10%), nothing from the stage inside the teal caption slot, zero caption bleed across cuts.
   Fix any issues, then render the full video.
6. Render to `out/<id>/<id>.mp4` via `npm run produce -- <video-id> --render` (generic `Video` composition, `h264` + `yuv420p`, 100% offline; loudness is normalised to −14 LUFS / −1.5 dBTP on a cached mix, `voice.wav` untouched). It also writes `<id>-credits.txt` and marks the episode rendered. Batches: pass several ids, `--all` or `--all-pending` to share one bundle. Watch the rendered MP4 for motion & audio QA.
7. Write a short report per video (3-6 lines): duration, anything you changed or assumed, any asset-license doubts, any audio problems, anything the human should double-check.

## 10. Hard rules

- **Never invent facts.** Only use facts that appear in the script. On-screen text, year stamps and labels must match the script exactly. If something looks wrong (a date that conflicts with common knowledge), flag it. Don't silently fix or ignore it.
- Never change `theme.ts`, the stickman spec or the palette on your own.
- Never use an asset you can't verify the license for.
- Never ship a video where text is unreadable on a phone-size screen.
- Never put important content inside the platform UI safe zones.
- Don't add watermarks, logos or intros. The video starts on the hook.
- Keep the repo clean: no leftover test renders in `out/`, no unused assets in `public/`.
- When unsure about a creative decision, choose the simpler option that matches this file and mention it in your report. Don't stop to ask unless something blocks the render.
