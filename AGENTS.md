# AGENTS.md: Human Inventions Short-Form Video Channel

You are the production agent for a short-form animated video channel about human inventions. You build videos in **Remotion** (React + TypeScript). A human supplies a script and a voiceover recording; you turn them into finished vertical videos for TikTok, Instagram Reels and YouTube Shorts.

Read this whole file before doing anything. Do not change the visual identity, theme or character spec unless the human explicitly asks.

## 1. Goal and vibe

- **Tone:** serious and fact-driven, but playful. Think "smart, curious friend explaining something astonishing," with an occasional dry joke. The narration carries the facts; the visuals carry the humor.
- **Look:** warm, flat, hand-made feeling. Paper-colored backgrounds, charcoal ink lines, a few punchy accent colors. Clean and uncluttered. Not corporate, not childish.
- **Energy:** quick and clear. A new visual change at least every 3 seconds. Never a static frame for more than 3 seconds.
- **Humor rule:** at most **one** visual gag per video, delivered through a character reaction or a prop, never by changing the facts. Never make jokes at the expense of real people or groups.
- **No object-only videos.** A character (stickman or flat vector person) must be on screen in at least 80% of the runtime. Objects, images and text support the characters; they never replace them.

## 2. Technical specs

- Resolution **1080x1920** (9:16), **30 fps**, H.264 MP4, `yuv420p`.
- Length 35-50 s, determined by the voiceover file. Use `calculateMetadata` to set duration from the audio length plus 0.5 s tail. Never hardcode durations.
- Safe zones for platform UI: keep all essential content and captions **out of the bottom 20%, right 15% and top 10%** of the frame. Captions live around 62-70% down the frame (above the bottom zone).
- Useful Remotion packages: `@remotion/transitions`, `@remotion/paths` (`evolvePath`, `getLength`), `@remotion/captions`, `@remotion/media-utils`, `@remotion/shapes`, `@remotion/noise`, `@remotion/install-whisper-cpp` (transcription). Install what you need; keep versions aligned.
- Use `spring()` and `interpolate()` for all motion. No CSS transitions or CSS animations (they don't render deterministically).

## 3. Project structure

```
src/
  theme.ts                 <- single source of truth: colors, fonts, sizes, spring configs
  components/
    Stickman/              <- rig, poses, faces, accessories
    FlatPerson/            <- modular flat vector person (section 5)
    Caption/               <- word-by-word captions
    YearStamp/             <- big animated year counter
    Callout/               <- label + arrow
    SceneTransition/
    Backgrounds/           <- reusable scene sets (workshop, street, field, sea, lab, space, home)
    FX/                    <- paper grain, sparkle, dust, speed lines, impact burst
  props/                   <- one SVG component per invention/object, built once, reused
  videos/<video-id>/
    script.json            <- scene data (section 8)
    voice.wav              <- human voiceover
    captions.json          <- generated from voice.wav
    assets/                <- images downloaded for this video
    credits.json           <- source + license for every image/music file
  VideoComposition.tsx     <- generic composition driven by script.json
public/music/              <- licensed music tracks + a licenses.md
out/<YYYY-MM-DD>/<NN>-<slug>.mp4
```

**Efficiency rule:** the channel produces 7-14 videos a day. A new video must be **mostly data** (a new `script.json`), not new code. If you need a new prop or background, build it once as a reusable component in `props/` or `Backgrounds/`, and then reuse it. Do not hardcode colors, sizes or timing inside scenes; always take them from `theme.ts` or `script.json`.

## 4. Visual identity (put these in `theme.ts`)

**Colors**
- Paper (default background): `#F6EFE3`
- Ink (lines, text, characters): `#2B2B33`
- Amber (main accent, highlights, "idea" moments): `#F2A93B`
- Teal (secondary accent, tech/science): `#2A9D8F`
- Coral (warnings, surprise, comic emphasis): `#E76F51`
- Night (dark scenes only: space, night, "eureka" flashes): `#1F2A44`
- Never use pure black or pure white. Use at most **three** colors in a single scene (paper + ink + one or two accents).

**Typography:** one heavy, rounded geometric sans for emphasis text (e.g., Poppins ExtraBold or Baloo 2), one clean sans for secondary text (e.g., Inter). Load via `@remotion/google-fonts`. Caption text: ink on a paper-colored rounded pill, or paper text with an ink outline, whichever tests more readable on the scene.

**Rendering style**
- Flat 2D vectors, **no gradients, no glossy effects, no 3D**.
- Lines have round caps and round joins. Stroke weights come from the theme: characters 8px, props 5px, fine details 3px.
- One soft drop shadow level for depth (offset 0/8px, blur 12px, ink at 15% opacity). Nothing heavier.
- A subtle paper-grain overlay (about 6% opacity, static or very slowly drifting) over every scene for warmth.
- Slight imperfection is a feature: very light wobble on hand-drawn strokes (a few px of noise via `@remotion/noise`) is welcome, but keep it consistent.

## 5. Characters

### 5.1 Stickman (the default character)

Build it as a **joint-based rig** in SVG, not as separate drawings.

- **Head:** filled ink circle, radius 46px. Face features are drawn on top in paper color, so they read on the dark head.
- **Body:** one torso line (150px). Arms: upper arm 80px, forearm 75px. Legs: thigh 95px, shin 95px. Hands and feet are rounded line ends, with no fingers and no separate foot shapes (a short 22px foot line is allowed when walking).
- **Stroke:** 8px, round caps and joins, ink color. Elbows and knees are real joints: limbs bend there, never stretch.
- **Total height** about 520px at default scale. Allow scale 0.5x-1.4x for wide and close shots.
- **Face (the emotion carrier):**
  - Eyes: two paper-colored dots, radius 6px. They can blink (a quick 3-frame squash) every 2-4 seconds.
  - Eyebrows: 4px paper-colored lines, the main way to show emotion.
  - Mouth: a quadratic curve. States: neutral, smile, open (surprise), worried wobble, smug one-sided.
  - No nose, no ears, no hair on the base character.
  - Named face states: `neutral`, `happy`, `surprised`, `worried`, `thinking`, `smug`, `determined`, `eureka`.
- **Pose library** (joint-angle presets, interpolated with springs): `idle`, `walk`, `run`, `point`, `think`, `shrug`, `surprised`, `celebrate`, `fail` (collapse), `carry`, `build`, `look-up`, `sit`. Add new poses to the library; never hand-keyframe a one-off pose inside a scene.
- **Accessories signal role and era** and are small, separate SVG pieces attached to a joint: top hat, bowler, goggles, lab coat (a trapezoid over the torso), cap, crown, toolbelt, scarf, glasses, wig, apron. Never add extra body parts. Accessories use the palette; keep them simple (under about 6 shapes each).
- **The host / recurring character:** a stickman with small round glasses in amber. Use as the "audience stand-in" who reacts to the story (surprise, confusion, delight). It appears in at least one scene of every video.
- **Crowds:** background stickmen are drawn smaller (0.5x), flat ink with no face, and animate with a simple shared loop.

### 5.2 Flat vector person (secondary; use sparingly)

Use only when a recognizable historical or named figure needs a silhouette that a stickman can't carry (a beard, a hairstyle, a hat, a dress).

- Build as a modular kit: head shape + hair + facial hair + torso/clothing + accessory, all composed from SVG primitives.
- Same ink outline (4px), same palette, same 1:5 head-to-body ratio as the stickman so the two styles can share a scene.
- Faces: two dot eyes and a small mouth line only. No realistic skin rendering; use a flat warm tone from the palette's extended set (define 4-5 skin tones in `theme.ts`).
- Treat real people respectfully; no caricature.
- Prefer stickmen. If a video mixes both, the host is always the stickman.

## 6. Animation rules

**Motion language**
- **Draw-on:** lines, outlines, arrows and underlines **draw themselves** with `evolvePath` instead of fading in. This is the signature of the channel.
- **Springs:** default spring is slightly bouncy (damping about 12, stiffness about 120, mass 0.8). Define two or three presets in `theme.ts` (soft, snappy, bouncy) and use only those.
- **Anticipation and follow-through:** big movements start with a 3-5 frame anticipation (small pull back) and settle with a small overshoot. Objects landing get a light squash and stretch (max 12%).
- **Secondary motion:** accessories, scarves and loose parts lag behind the character by a few frames.
- **Pop-ins:** props and text scale from 0.8 to 1.0 with overshoot, with an 8-frame spring, not a linear fade.
- **Reaction beats:** when a surprising fact is spoken, cut to or hold on the host reacting (eyebrows up, a small jump or recoil) for 8-15 frames.

**Camera and scene changes**
- Every scene gets a slow camera move on a wrapper `<AbsoluteFill>` transform: push-in (100% -> 108%), pull-out, or a gentle pan. Alternate between scenes. Never leave a scene static.
- Photos and images: slow Ken Burns move (scale 1.0 -> 1.12 plus a small pan).
- Transitions between scenes: mostly **hard cuts on the beat of the voiceover**. Use 8-12 frame transitions (slide, whip wipe, paper-tear or iris) for big topic changes only. Do not use the same transition twice in a row.
- Scene length: 2-5 seconds. A single scene never exceeds 5 seconds.

**On-screen text**
- Key words from the narration pop in synced to speech, large and bold, max **7 words** at once.
- Captions: always on, word-by-word highlighting (the spoken word in amber, others in ink/paper). Generate them from `voice.wav` using Whisper, and store them in `captions.json`. Keep 1-3 words per line group, max 2 lines.
- `YearStamp`: when a scene happens in a specific year, show a large year counter that ticks (like a flip-clock) from the previous year to the new year in the top-safe area.

**FX (use lightly):** small impact bursts (3-5 radiating lines) on big reveals; sparkle for "eureka"; speed lines for fast movement; dust puffs on landings. A "eureka" moment uses the amber lightbulb prop, a brief flash of `Night` background, and a sound effect.

## 7. Images, music and sound

**Images.** You may find images online to support scenes (historical photos, patents, diagrams, artwork).
- Prefer **public domain / CC0** sources: Wikimedia Commons, Library of Congress, Smithsonian Open Access, NASA, Internet Archive, Pixabay. If an image requires attribution (CC-BY), record it.
- Never use images from news sites, stock sites with restrictive licenses, or anything with a visible watermark. Never use logos or copyrighted characters. If unsure of the license, don't use it and say so in your report.
- Log every image in `credits.json`: `{ file, sourceUrl, author, license }`.
- **Unify the look:** run every photo through the same treatment: warm duotone (ink to paper), light halftone or grain, then place it inside a "torn paper" or taped-photo frame with a soft shadow, slightly rotated (-3 to +3 degrees). A stickman should be able to interact with it (point at it, hold it, stand in front of it).
- When a photo of a real person from the past is used, keep it as a framed "portrait" prop; don't animate the face.
- Don't use images of living private people. Don't use photos of children.

**Music.**
- Royalty-free tracks that explicitly allow commercial use on social platforms (YouTube Audio Library, Pixabay Music, Free Music Archive CC0/CC-BY, Incompetech with attribution). Record the track, source and license in `public/music/licenses.md`.
- Keep a small rotating library (aim for 8-10 tracks) in three moods: **curious** (light, plucky, playful), **tension** (building, for problems), **warm** (resolved, for payoffs). Rotate tracks so no two consecutive videos use the same one.
- Music sits **under** the voice: about -24 dB relative to speech, auto-ducking by an extra 6 dB whenever the voice is speaking. Fade in over 0.5 s and out over 1 s. Loop or trim to length.

**Sound effects.** Small and tasteful: whoosh on transitions, pop on text/prop pop-ins, a soft "ding" for eureka, a thud for landings. Use royalty-free SFX with the same license logging. SFX peak at about -12 dB below voice peaks.

**Voice.** `voice.wav` is provided by the human. Do not alter the pitch or timing. You may apply light normalization (target about -14 LUFS integrated for the final mix) and trim leading/trailing silence only. If the audio is noisy, clipped or has long gaps, flag it in your report; don't silently fix it.

## 8. script.json format

```json
{
  "id": "d02-v03-post-it",
  "title": "The glue that failed and made a fortune",
  "year": 1968,
  "voiceFile": "voice.wav",
  "captionsFile": "captions.json",
  "music": { "track": "curious-03", "mood": "curious" },
  "facts": ["Spencer Silver (3M chemist) developed a weak adhesive in 1968", "..."],
  "scenes": [
    {
      "id": "s1",
      "startMs": 0,
      "endMs": 2800,
      "narration": "A failed glue just made millions of people's lives easier.",
      "background": "lab",
      "characters": [
        { "type": "stickman", "id": "host", "pose": "surprised", "face": "surprised", "x": 0.5, "scale": 1.0, "accessories": ["glasses"] }
      ],
      "props": [ { "name": "stickyNote", "x": 0.5, "y": 0.45, "enter": "popIn" } ],
      "images": [ { "file": "assets/silver.jpg", "treatment": "duotone-torn", "x": 0.25, "y": 0.3 } ],
      "text": ["FAILED GLUE"],
      "yearStamp": 1968,
      "camera": "pushIn",
      "fx": ["impactBurst"],
      "transitionOut": "cut",
      "gag": null
    }
  ]
}
```

If the script has a scene breakdown but missing fields, make sensible choices following this file and note them. Scene timings come from the voiceover (use `captions.json` word timings to align cuts), not from guesswork.

## 9. Workflow for each video

1. Read `script.json` (or convert the provided script into it, matching section 8).
2. Transcribe `voice.wav` to `captions.json` (Whisper). Align scene boundaries to sentence or clause breaks.
3. Check that every prop, background and pose used already exists. Build missing ones as reusable components first.
4. Find and treat images (section 7), logging credits as you go.
5. Assemble the composition. Don't write per-video custom code unless unavoidable.
6. **Check before rendering:** render stills (`npx remotion still`) at the middle of each scene, plus the first and last frames. Look for: overlapping elements, text clipping, anything in the UI safe zones, characters cut off, unreadable captions, wrong colors. Fix, then render the full video.
7. Render to `out/<YYYY-MM-DD>/<NN>-<slug>.mp4`. When processing a batch, render videos in parallel within the machine's limits.
8. Write a short report per video (3-6 lines): duration, anything you changed or assumed, any asset-license doubts, any audio problems, anything the human should double-check.

## 10. Hard rules

- **Never invent facts.** Only use facts that appear in the script. On-screen text, year stamps and labels must match the script exactly. If something looks wrong (a date that conflicts with common knowledge), flag it. Don't silently fix or ignore it.
- Never change `theme.ts`, the stickman spec or the palette on your own.
- Never use an asset you can't verify the license for.
- Never ship a video where text is unreadable on a phone-size screen.
- Never put important content inside the platform UI safe zones.
- Don't add watermarks, logos or intros. The video starts on the hook.
- Keep the repo clean: no leftover test renders in `out/`, no unused assets in `public/`.
- When unsure about a creative decision, choose the simpler option that matches this file and mention it in your report. Don't stop to ask unless something blocks the render.
