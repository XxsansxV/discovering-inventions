# DESIGN_REVIEW.md — Channel Visual & Animation Critique + Redesign Plan

Reviewed against:
- `AGENTS.md` (channel spec & visual identity)
- Full source audit (`src/theme.ts`, `src/VideoComposition.tsx`, `src/components/*`, `src/props/index.tsx`)
- Rendered kit sheets (`out/2026-11-22/kit/01–09`)
- First rendered video (`out/2026-11-22/01-wheel.mp4` and `01-wheel-stills/00–15`)

---

## 1. What Works and Should Stay

1. **Core brand palette & warm editorial DNA.** `#F6EFE3` paper, `#2B2B33` charcoal ink, `#F2A93B` amber, `#2A9D8F` teal, `#E76F51` coral, and `#1F2A44` night are genuinely cohesive, friendly, and distinguishable from generic black-and-neon AI shorts.
2. **Data-driven architecture (`script.json` -> `VideoComposition.tsx`).** Keeping videos purely declarative JSON driven by `voice.wav` and word-level `captions.json` is the right foundation for producing 7–14 videos/day. `calculateMetadata` reading audio duration + 0.5 s tail works cleanly.
3. **Joint-based Stickman rig concept & Host identity.** A single SVG rig driven by pose presets + modular accessories (with the amber-glasses host as audience stand-in) is fast to render, scalable, and recognizable.
4. **Reusable kit & contact sheets (`src/kit/*`).** Having Remotion compositions for visual QA of poses, faces, accessories, backgrounds, FX, and transitions is a huge production superpower.
5. **Audio architecture.** Voice untouched, auto-ducked music track underneath, and scene-triggered SFX (whoosh, pop, ding, thud) are clean and well-balanced.

---

## 2. What Looks Weak, Stiff, Generic, Cluttered, or Inconsistent

### A. Layout & Composition Collisions (Biggest Immediate Problem)
- **Captions slice directly across every character's torso and gesture.** With `groundY = 0.80` (1536 px) and character height ~515 px, the character's chest/waist lives at 60–70% down the frame — the exact height where `Caption` renders (`captionY = 0.64`). In `01-wheel.mp4`, the opaque beige caption pill buries the Mesopotamian potter's apron (`s3a`), cuts the builder's toolbelt in half (`s6b`), hides the dragger's arms (`s5`), and sits over the host's thinking gesture (`s1`).
- **Props float disconnected in mid-air.** Because characters stand low (`y = 0.80`) and captions block `y = 0.64`, props in `script.json` float up around `y = 0.41–0.58`. In `s5`, the dragger reaches into empty air while the rope and crate hover above his hands; in `s7`, the solid wheel levitates above the lifter.
- **Camera zoom moves HUD text too.** `KeyText`, `YearStamp`, and `Callout` sit *inside* the camera transform wrapper (`VideoComposition.tsx`), so headlines drift toward screen edges and safe-zone boundaries during `pushIn`/`pan`.
- **Caption bleed across cuts.** Because `Caption` keeps pages alive for `+180ms` after `endMs`, the final word of `s5` (`"exhausting."`) lingers right into the Eureka reveal of `s6a` (`07-s6a.png`).

### B. Backgrounds: Coloring-Book Wireframes That Fight the Characters
- **Zero tonal separation between background and foreground.** Every background (`workshop`, `street`, `field`, `sea`, `lab`, `home`) draws scenery using the *exact same* high-contrast `#2B2B33` 5–7 px ink strokes on raw `#F6EFE3` paper as the stickman and props. In `street` (`s8`, `s9a`, `s9c`), the host's dark stick limbs get completely tangled in the grid of building outlines and windows. In `workshop` (`s1`, `s3a`), the giant pegboard and window frames collide directly behind the headline text.
- **Flat, unlayered geometry with no depth or parallax.** Every set is one static SVG moving at the same speed as the character. There are no background color washes/tones, no horizon atmosphere, no foreground/midground/background parallax, and no ground contact shadows to anchor characters.
- **Clumsy shapes.** The `field` tree is three raw overlapping circles on a rectangle; the `workshop` workbench runs horizontally right across the stickman's legs/caption band.

### C. Stickman Rig, Poses & Animation: Robotic and Frozen
- **Frozen after 0.6 seconds.** On scene entry, the stickman springs from `fromPose` to `pose` over 18 frames, then sits nearly motionless for the remaining 2.5–4 seconds (the `0.45°` sine breath is invisible on a phone). There is no anticipation, no squash-and-stretch, no reaction hop on surprise/eureka, no speaking/gesturing life, and no pose-specific loops beyond `walk`/`run`.
- **Disconnected head & rigid straight spine.** `HEAD_OFFSET = 62` with `HEAD_RADIUS = 46` leaves a 16 px empty gap between neck and head — the head looks detached (`01-stickman-sheet.png`). The torso is a rigid `<line>` with zero spinal curve, so poses lack weight and line-of-action.
- **Indistinguishable or broken poses.**
  - `shrug`, `surprised`, and `celebrate` all share the exact same "arms in a V" silhouette (`01-stickman-sheet.png` cells 06–08).
  - `run` bends the near elbow backward (`[-60, -100]`, cell 03).
  - `idle` glues arms and legs into a stiff narrow pencil.
  - `carry` and `build` stick both arms straight out like a sleepwalker.
  - `point` is a rigid 90° horizontal ruler.
- **Host glasses collide with eyebrows.** Glasses (`r = 13` at `y = -8`) touch and crowd the eyebrows (`y = -24`), making the host's reactions look cramped.
- **Faces lack phone-scale punch.** `happy` and `eureka` look nearly identical; `neutral`, `thinking`, and `smug` barely differentiate on a small screen. No dynamic gaze darts, no cheek/sparkle cues, no mouth animation on beats.
- **Clunky accessories.** `labCoat` and `apron` are stiff white geometric boxes; `goggles` use solid opaque amber circles that completely cover the eyes and kill expression; `wig` is five disconnected bubbles. Accessories have no real spring lag/follow-through.
- **Zero hand-drawn organic feel.** `@remotion/noise` is installed in `package.json` and mentioned in `AGENTS.md` §4, but never used anywhere — every stroke is sterile CAD geometry.

### D. FlatPerson (Historical Figures)
- **Stiff "Lego minifig" silhouette (`06-flat-person.png`).** Two identical straight black rectangles for legs, pancake feet, boxy trapezoid torso, and flat dots without brows make all four face states look almost identical. Needs relaxed stance/knee bend, subtle waist/shoulder shaping, minimal expressive brows, and breathing/weight shift while keeping the clean modular flat style.

### E. Captions: Low Contrast & Zero Kinetic Energy
- **Amber text on cream paper is muddy.** `#F2A93B` with a `1.5px` ink stroke on `#F6EFE3` vibrates and loses readability at phone size.
- **Zero motion.** Words snap rigidly to `scale(1.04)` with no spring pop, and caption pages cut in/out without bounce.

### F. KeyText & YearStamp: Generic Web-App Cards
- **KeyText** is a bland rounded beige rectangle with a blurry CSS shadow and a flat orange div line. On `s1` (the critical 3-second hook!), `"Not originally for transport?"` looks like a PowerPoint subtitle instead of a scroll-stopping visual hook.
- **YearStamp** looks like a generic form box with a thin orange top strip rather than a tactile mechanical flip-clock or archival date stamp. When paired with `KeyText` (`s3a`, `s6a`, `s8`), two big white boxes stack clumsily over the upper third of the background.

### G. Props: Buggy Entrances, Frozen Motion, Uneven Strokes
- **Delay bug (`src/props/index.tsx`):** `scale = enter === "popIn" ? 0.8 + 0.2 * clamped : 1` renders delayed props at **80% scale on frame 0** before their `delay` even arrives, then awkwardly nudges them to 100%!
- **Fake `drawIn`:** Uses a harsh CSS `clipPath: inset(...)` wipe instead of real vector stroke draw-on (`evolvePath`) or spring reveal.
- **Zero ambient/functional animation:** `pottersWheel` doesn't spin, `gear` doesn't turn, `lightbulb` doesn't radiate/pulse, `wheel` doesn't roll, `questionMark` doesn't bob, and the gag crate in `s5` doesn't strain/rattle.
- **Inconsistent stroke weights:** A hardcoded `strokeWidth: 2.4` inside `viewBox="0 0 100 100"` scales wildly depending on `size` (`135px` vs `255px`).

### H. FX, Image Treatment & Transitions
- **Frozen FX:** `ImpactBurst` (`s1`, `s9c`) shoots out over 14 frames and then **stays frozen in the middle of the screen for the entire scene** like a broken asterisk! `SpeedLines` (`s8`) also sit stuck instead of streaming kinetically.
- **Muddy `EurekaFlash` (`07-s6a.png`):** Overlaying `COLORS.night` at 52% opacity over cream paper turns the whole frame into dull battleship gray instead of an electric "aha!" moment.
- **Untargeted `DustPuff`:** Always fires at `x = 0.5, y = 0.8` even when the character is at `x = 0.27` (`s5`).
- **Heavy `PaperGrain`:** Full-screen `1080×1920` SVG `<feTurbulence>` + `mixBlendMode: "multiply"` is slow to rasterize per frame in headless Chrome.
- **Raw `ImageFrame`:** 7-step polygon looks jagged/trapezoidal, `grayscale(1) sepia(0.38)` leaves crushed pitch-black shadows (`09-s7.png`), and images appear with zero entrance motion.
- **Basic Transitions:** `paperTear` has only 10 coarse zigzags; `iris` has no ink ring/snap; transitions lack an energetic channel-signature polish (e.g., paper fiber edge + crisp shadow + subtle outgoing parallax).

---

## 3. Redesign Proposal — "Tactile Editorial Sketchbook"

Our goal is to keep the warm, smart, hand-crafted DNA of `AGENTS.md`, while elevating it to a **stop-scrolling, phone-native editorial animation look** (think warm risograph zine meets Kurzgesagt/Vox clarity and expressive stickman comedy).

### Palette Refinement (Backward Compatible, Zero New Loud Hues)
Keep all 6 core colors (`paper`, `ink`, `amber`, `teal`, `coral`, `night`) untouched so every existing reference works identically, and add **derived tonal surface tokens** in `theme.ts` so backgrounds recede cleanly behind foreground actors:
- `paperWarm: "#ECE2CE"` — warm shadowed paper for background walls, hills, and midground fills
- `paperDeep: "#DFD1B7"` — deeper craft-paper tone for ground planes, floors, and secondary depth layers
- `inkSoft: "#585866"` — muted slate-ink for background line art (3–4 px) so scenery *never* fights the `#2B2B33` foreground characters
- `inkFaint: "#B5AC9D"` — subtle pencil-sketch line color for distant horizons, pegboard grids, and floorboards
- `amberSoft: "#FBE5B8"`, `tealSoft: "#C7E4DE"`, `coralSoft: "#F7CFC3"` — flat pastel paper tints (no gradients!) for subtle sky washes, light cones, and prop surface accents.

### 1. Stage Hierarchy & Safe-Zone Architecture (Fixes Collisions Globally)
- **Raise default `groundY` from `0.80` -> `0.735`** (feet at ~1411 px). Characters now stand solidly in the center-lower stage where their hands (`y ≈ 0.52–0.58`) naturally connect with props (`y ≈ 0.45–0.58`) instead of standing below floating clipart.
- **Anchor Captions in a dedicated lower band (`bottom: 20.5%`, i.e., `y ≈ 0.71–0.795`)** strictly above the 20% platform UI zone. Now captions sit cleanly near the character's feet/ground line and **never cover faces, torsos, gestures, aprons, or toolbelts**.
- **Separate World Space vs. HUD Space** in `VideoComposition.tsx`: camera push/pan/pull and multi-plane parallax move the *world* (background layers, images, props, characters, world FX), while `YearStamp`, `KeyText`, and `Caption` stay locked cleanly inside safe zones.

### 2. Stickman Rig v2 — Alive, Curved, Expressive (Highest Viewer-Time Priority)
- **Curved spine (quadratic Bezier torso):** Every pose carries a `spineBend` value (slump forward when worried/carrying, proud arch when celebrating, recoil back when surprised). Instantly gives weight, attitude, and line-of-action.
- **Clean neck & proportion polish:** Bring `HEAD_OFFSET` from 62 -> 53 so the head sits naturally above the shoulders instead of floating in mid-air; add a soft ground **contact shadow** ellipse that scales dynamically when the character jumps/bounces.
- **Squash-and-stretch + anticipation + follow-through:**
  - Scene entrance & pose transitions include subtle vertical squash-and-stretch (max 10–12%, volume-preserving `scaleX = 1 / scaleY`) and 3-frame anticipation before big pose shifts (`surprised`, `celebrate`, `fail`).
  - **Reaction beats:** `surprised` and `eureka` trigger an unmistakable snappy recoil/hop (8–12 frames) so viewers feel the emotional punch in the first 0.5 seconds.
  - **Continuous scene-long life (no frozen statues!):** Every pose gets tailored subtle ongoing motion — talking/explaining hand cadence on `point`/`shrug`/`idle`, chin-rub & eye-dart on `think`, rhythmic crafting bounce on `build`, strain tremor & lean on `carry`, triumphant bounce on `celebrate`, proper counter-swing gait on `walk`/`run`.
  - **True secondary lag** on hats, scarves, and loose accessories using delayed spring phase.
  - **Hand-drawn ink micro-life:** Subtle 1–1.5 px organic wobble via `@remotion/noise` stepped at 6–8 fps (classic hand-drawn "animated on fours" boil feel) — crisp, warm, zero jitter.
- **Redesigned Poses & Faces:**
  - Distinct, unmistakable silhouettes for all 13 poses (`shrug` = tucked elbows + open palms; `surprised` = startled recoil + hands near chest; `celebrate` = asymmetric joyful leap; `think` = hand on hip + hand at chin; `carry` = braced lean; `run` = anatomically crisp forward sprint).
  - Bolder, phone-readable faces for all 8 states: crescent/open smile for `happy`, star-bright eyes + open grin for `eureka`, half-lidded smirk for `smug`, sweat-drop + trembling brow for `worried`, quirked brow + side gaze for `thinking`, crisp V-brows for `determined`.
  - **Refined Host Glasses:** Slightly cleaner amber round frames positioned cleanly below the eyebrows with subtle diagonal paper glint — the host looks iconic, charismatic, and 100% expressive.
  - **Upgraded Accessories:** Contoured `labCoat`/`apron` that flex with the torso, see-through rimmed `goggles` (eyes stay visible!), and a proper sculpted historical `wig`.
- **Upgraded FlatPerson:** Subtle hip/knee stance, rounded shoulders, gentle torso sway, minimal expressive eyebrows, and consistent ground contact shadow so historical figures belong seamlessly next to the stickman host.

### 3. Captions v2 — Phone-Native, High-Contrast, Snappy
- **Tactile Editorial Card + Highlighter Pill:** Warm `#F6EFE3` paper card with a crisp `3.5px` `#2B2B33` ink border and flat offset editorial shadow (`5px 5px 0 #2B2B33`, zero muddy CSS blur).
- **Spoken word pops inside a spring-animated `#F2A93B` Amber highlighter pill** with crisp `#2B2B33` ink text (8.2:1 AAA contrast — instant legibility on any phone screen!). Each spoken word gets a subtle bouncy upward kick (`-4px`, `scale(1.06)`) and micro-tilt.
- **Page entrance pop** (6-frame bouncy spring) and **tight end-of-page trim** (`+40ms` instead of `+180ms`) so captions never bleed into the next scene.
- **Smart word grouping:** Auto-caps at 1–3 words or ~18 chars per page so captions stay punchy, single-line where possible, and never bloat vertically.

### 4. First-3-Second Hook & Editorial Typography (`KeyText`, `YearStamp`, `Callout`)
- **Scene 0 Hook Treatment:** On the opening hook (`index === 0`), give `KeyText` bolder typographic scale, kinetic staggered word-by-word pop-in, and a **hand-drawn SVG amber brush/marker underline drawn via `evolvePath`**! In the first 0.5 seconds, the eye locks onto the punchy question, the host reacts with a spring bounce, the prop snaps in, and a crisp transient burst accents the reveal.
- **Editorial `KeyText` styling:** Clean high-contrast typographic badge with hard ink offset shadow (matching Captions and YearStamp) and animated `evolvePath` marker underline; skips redundant full-box re-slamming if the text repeats across consecutive sub-scenes (`s3a -> s3b`, `s9a -> s9b -> s9c`) while keeping gentle life!
- **Split-Flap `YearStamp`:** Redesigned as compact, authentic split-flap charcoal-ink tiles (`#2B2B33`) with warm `#F6EFE3` bold numerals, mechanical center split line, crisp amber era pill (`BCE`), and staggered flap-drop animation — reads like an archival timeline artifact and pairs cleanly above `KeyText` without crowding.
- **Upgraded `Callout`:** Hand-drawn curved arrow via `evolvePath` with slight organic curve, crisp arrowhead draw-on, and matching editorial offset-shadow tag.

### 5. Parallax Layered Backgrounds (All 7 Sets Redesigned)
- Every background (`workshop`, `street`, `field`, `sea`, `lab`, `space`, `home`) rebuilt into **3 depth layers** (Far sky/wall wash, Mid architecture/scenery, Near floor/stage) with **parallax offset driven by the scene's camera progress**!
- **Soft tonal fills + muted background strokes (`inkSoft` / `inkFaint`)** so every set looks rich, warm, and illustrated while giving the dark-ink stickman and vibrant props **effortless figure-ground separation**.
- **Subtle living environmental details:** Soft sunlit window beam with drifting dust motes in `workshop`, drifting layered clouds & warm facade silhouettes in `street`, gently swaying trees & soaring birds in `field`, layered undulating waves & lighthouse beam sweep in `sea`, gentle bubbling flasks in `lab`, twinkling multi-depth starfield & drifting ringed planet in `space`, cozy lamp glow & swaying curtains in `home`.

### 6. Living Props, Real Duotone Images, Clean Transient FX & Faster Grain
- **Props v2:**
  - Fix the `delay` visibility bug (`scale(0)` + `opacity: 0` before `delay`, true 0 -> 1.08 -> 1.0 bouncy pop-in!).
  - Real `evolvePath` / crisp draw-on feel and consistent normalized stroke weights regardless of `size`.
  - Add subtle **paper-cutout backing / ground anchor** and **purposeful functional animation**: `pottersWheel` spins smoothly with animated spin arcs; `gear` rotates steadily; `lightbulb` pulses warm rays; `wheel`/`solidWheel` gently rock/roll; `questionMark` bobs curiously; `woodenCart`/`spokedCart` gently jolt along; `crate` shudders subtly when paired with a gag/effort scene!
- **ImageFrame v2:**
  - Real **SVG `<feColorMatrix>` warm ink-to-paper duotone** mapping darks -> `#2B2B33` and lights -> `#F6EFE3` (zero harsh pitch-black patches!).
  - Richer 18-step deckle-edge torn paper frame, crisp translucent masking tape strips that slap on 4 frames after the photo pops in with a tactile spring!
- **FX v2:**
  - `ImpactBurst` **fires AND retracts cleanly over 16 frames** (never stays frozen on screen!), dynamically anchored near the primary prop or character!
  - `EurekaFlash` uses a dramatic radial deep-`Night` vignette + crisp animated amber starburst rays + floating sparkles that cleanly peak and recede without turning paper into gray mud.
  - `DustPuff` dynamically anchors to the active character's feet (`x`, `groundY`)!
  - `SpeedLines` stream dynamically across the frame instead of sitting frozen.
  - **Lightweight `PaperGrain`:** Replace the expensive full-screen `1080×1920` `<feTurbulence>` with a lightweight pre-encoded tiny tileable speckle/fiber SVG background (`160×160` repeat) — crisper paper texture AND faster render times across 7-video batches!
- **Transitions v2:**
  - Upgrade all 4 non-cut transitions (`slide`, `whipWipe`, `paperTear`, `iris`): smooth 32-point fibrous torn-paper edge with double paper-lip + drop shadow on `paperTear`, bold ink-ring iris pop on `iris`, kinetic accent leading-edge ribbon on `whipWipe`, and clean parallax slide on `slide`. Add optional `inkBrush` signature transition (100% backward compatible).

---

## 4. Why These Changes Win the First 3 Seconds on Mobile

1. **Instant figure-ground readability at thumbnail size:** Muted tonal backgrounds + dark-ink curved stickman + high-contrast amber-badge captions mean a viewer understands the scene in < 200 ms even on a small phone screen with sound off.
2. **No buried characters:** Moving captions out of the character's chest and raising the ground line turns every frame into a readable visual story where characters actually interact with props.
3. **Scroll-stopping opening hook:** Kinetic `evolvePath` marker underline + bouncy host reaction + spinning/animated hero prop + transient impact burst give the first 3 seconds unmistakable craft and momentum.
4. **Zero dead frames:** Continuous character life, living props, parallax camera depth, and clean transient FX maintain visual energy from second 0 to second 46 without clutter.
5. **Faster batch rendering:** Removing full-frame `<feTurbulence>` and per-element CSS blur `drop-shadow` filters in favor of crisp vector shadows and tiled grain keeps render times fast for 7–14 videos/day.

---

## 5. Post-Review Iterations & Final Locked Standard (Nov 29)

Reviewing the first redesigned render of `d01-v01-wheel` surfaced two high-impact refinements that are now implemented and locked into `AGENTS.md`:

### Iteration 2 — Eliminating Shaking & Grounding Character Motion
- **Removed joint-level noise jitter & high-frequency sine loops:** The stepped `@remotion/noise` joint wobble proposed in §3.2 and continuous 2+ Hz speaking/activity oscillations read as nervous tremor on screen. All joint jitter and high-frequency torso/head sine waves were removed in favor of calm slow breathing (`~0.35 Hz`, `< 0.5°`).
- **2-Bone Analytical Leg IK (`solveLegIK`):** Grounded poses lock ankles cleanly to `y = 0` via Law of Cosines knee solving, eliminating foot sliding and floor clipping during crouches, leans, and landing cushions.
- **Pose → Hold → Accent Beat acting:** Characters settle crisply into pose, hold cleanly, and fire one deliberate spring-eased emphasis gesture synced to a key mid-scene word from `captions.json`, paired with true word-onset mouth cadence (`computeWordPulse`) and smart auto-gaze toward active/delayed props.
- **Continuity & transitions:** Same-character same-background hard cuts glide smoothly (`fromX -> x` over 12 frames) instead of teleporting; directional transitions push the outgoing scene back (`translateX(-6%) scale(0.97)`); hook/reveal cuts get an 8-frame micro-settle punch.

### Iteration 3 — Grounded Stage Physics, Live Physical Coupling & Hero Props
- **Grounded stage physics (`PROP_META`):** Heavy physical props (`woodenCart`, `spokedCart`, `pottersWheel`, `crate`, `sack`, `clayLump`) auto-seat precisely on `LAYOUT.groundY = 0.735` with ground contact shadows and automatic stacking (plus an optional `placement: "grounded" | "floating" | "held"` override in `script.json`). Floating technical diagrams (`axle`, `gear`, `wheel`, `solidWheel`) carry a subtle flat blueprint halo.
- **Live physical hand-to-object coupling:** `Stickman.tsx` exports `computeStickmanScreenHands(...)` and a braced lean-back `pull` pose (auto-activated when `carry` is paired with a `rope`). `TetheredRope` dynamically connects the stickman's live animated fists straight to the crate's iron pull-ring (pulling taut on `comedicTugCurve` peaks while kicking up friction dust as the crate scrapes, then sagging into a catenary curve on recovery). Direct `carry` scenes without a rope seat held objects right in the character's hands.
- **Hero prop craftsmanship (`200×200` viewBox, `1.22×–1.56×` hero scale):** Rebuilt featured invention props from sparse icons into detailed flat-2D illustrations (8-spoke chariot `spokedCart`, planked cargo `woodenCart`, tall kick-wheel `pottersWheel`, 3-plank battened `solidWheel`, reinforced iron-ring `crate`, grounded `clayLump` on a potter's stool, and 3/4 engineered `axle`), with physics-matched rolling wheels and braking settles.
- **Verified batch performance:** Final `1080×1920`, `30 fps`, `46.8 s` (`1,404` frames) render completed in **70.8 s** (~19.8 fps, `13.5 MB` H.264 `yuv420p`).

### Iteration 4 — Era Backgrounds, Arm IK, Shot Variety, Micro-SFX & Production CLI
- **3 reusable era backgrounds (`ancient`, `industrial`, `office`):** Expanded `src/components/Backgrounds/` from 7 to 10 3-plane parallax sets so ancient Mesopotamia and industrial machinery scenes no longer reuse modern apartments or generic workshops.
- **2-bone analytical Arm IK (`solveArmIK` / `reachTarget`):** Crafting (`build`) characters now physically reach out and touch/shape adjacent grounded workstations (`pottersWheel`, `clayLump`) with a deliberate 2-tap rhythm instead of gesturing in empty air.
- **Editorial `shot` framing & active `Callout` usage:** Added optional `shot?: "wide" | "medium" | "closeup"` world-space framing (HUD stays locked in safe zones) and showcased hand-drawn `Callout` arrows (`SPINNING CLAY`, `LIGHTER SPOKES`) in `d01-v01-wheel`.
- **Event-synced micro-SFX & 9-track rotating music library:** Added 4 procedural CC0 micro-SFX (`sfx-tick`, `sfx-scrape`, `sfx-scribble`, `sfx-pop-soft`) wired to `YearStamp` flips, comedic rope tugs, `Callout` draw-ons, and delayed prop entrances, plus 8 additional verified CC-BY tracks in `public/music/` (9 total across `curious`, `tension`, and `warm`).
- **Offline fonts & batch production pipeline (`scripts/produce.mjs` + `Video-QASheet`):** Self-hosted Poppins (`700`/`800`) and Inter (`400–700`) `.woff2` fonts in `public/fonts/` for 100% offline sandbox renders, added generic `Video` + `Video-QASheet` compositions (eliminating `src/videos/` duplication and `src/Root.tsx` edits for future videos), and shipped a one-command validator/auditor/QA/render CLI (`npm run produce`).

### Iteration 5 — Whisper DTW Acoustic Subtitle Sync & Speech-Locked Mouth/Ducking
- **Root cause diagnosed against `voice.wav` waveform:** `whisper.cpp`'s raw `startMs`/`endMs` (`offsets.from`/`offsets.to`) linearly smear words across trailing inter-sentence silences (drifting `+300–560 ms` late by sentence ends), while `captions.json` already contains DTW `timestampMs` (`t_dtw`) tracking the true spoken vowel center within ~±40 ms. In addition, `Caption.tsx`'s forward `findIndex` had a `+35 ms` tail overlap that delayed every consecutive word transition.
- **Acoustic normalization (`normalizeCaptionTimings`):** Reconstructs tight onset/end windows anchored to `timestampMs` (falling back seamlessly when absent), fixes word highlighting via latest-started-token lookup (`40 ms` visual lead + snappy 5-frame pop), and shares normalized speech windows with Stickman mouth cadence (`computeWordPulse`) and `MusicTrack` auto-ducking so characters rest during real pauses.
- **Guardrails:** Added optional `captionsOffsetMs` in `script.json`, automatic DTW `timestampMs` verification in `scripts/produce.mjs`, and consolidated all daily batch rules into [PRODUCTION_GUIDE.md](../../PRODUCTION_GUIDE.md).



