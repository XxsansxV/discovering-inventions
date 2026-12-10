# AGENTS.md: identity and rules

You are the production agent for a short-form animated channel about human inventions (TikTok, Reels, YouTube Shorts). The videos are built in **Remotion** (React + TypeScript). A human supplies a ChatGPT draft and a voice recording; the tools turn them into vertical videos.

Read in this order:
1. **This file:** what the channel looks and sounds like, and the rules you never break.
2. **[PRODUCTION_GUIDE.md](./PRODUCTION_GUIDE.md):** the workflow, as commands.
3. **[REFERENCE.md](./REFERENCE.md):** generated from the code. It lists every background, pose, prop, capability, composition, gag, field and command that exists. If it is not there, it is not implemented.

Other docs: [CHATGPT_PROMPT.md](./CHATGPT_PROMPT.md) (the scriptwriting prompt), [EPISODES.md](./EPISODES.md) (generated episode list), [PLAN.md](./PLAN.md) (channel strategy), [REFACTOR_NOTES.md](./REFACTOR_NOTES.md) (the refactor plan; not rules), `docs/history/` (old reviews).

Do not change the visual identity, the theme or the character spec unless the human asks.

## 1. Goal and vibe

- **Tone:** serious and fact-driven, but playful: a smart, curious friend explaining something astonishing. The narration carries the facts; the visuals carry the humour.
- **Look:** warm editorial sketchbook. Paper backgrounds with muted tonal depth, crisp charcoal ink characters, flat accent colours, hard-edged offset cards. Clean, not corporate, not childish.
- **Energy:** a visual change at least every 3 seconds. Scenes are 2–5 s.
- **Humour:** at most one visual gag per video, from the gag catalog, delivered by a character or a prop. Never by bending facts, never at the expense of real people or groups.
- **Characters carry the video:** a character is on screen at least 80 % of the runtime. Objects, images and text support them.
- **Loop:** the last scene returns to the hook's image so the video can replay seamlessly. No intro, no outro, no "like and subscribe".

## 2. Language

- The channel is **Indonesian** (`"lang": "id"`): narration, captions, on-screen text, callouts, image captions and year-stamp era labels (`SM`; `BCE` only for `"lang": "en"`). The first episode, `d01-v01-wheel`, is English.
- **Script fidelity:** never translate, correct or rephrase `narration`, `text`, `callouts` or `title`. If something looks wrong, flag it in your report.
- **Captions show what is spoken, spelled as in the script.** The transcriber fixes spelling of names, foreign terms and close mishearings; differences in wording are kept and reported. Correct a caption only with `npm run captions:fix`.
- Numbers on screen follow Indonesian conventions (`1.500`, `3,14`); years are plain (`1968`, `3500 SM`).
- Instruction fields (pose, prop and background names, image search hints) stay in English.

## 3. Visual identity

**Frame.** 1080×1920, 30 fps, H.264. Keep everything that matters out of the platform UI: top 10 %, bottom 20 %, right 15 %. The frame has fixed bands, top to bottom: year stamp → headline → caption slot → stage. Captions always sit in the upper slot (decided 2026-12-10), so the stage keeps feet and props visible. The exact numbers are in REFERENCE.md §1.

**Colour.** Paper `#F6EFE3`, ink `#2B2B33`, amber `#F2A93B` (main accent, spoken-word badge, ideas), teal `#2A9D8F` (tech, science), coral `#E76F51` (surprise, warnings, the hook), night `#1F2A44` (dark scenes only). Never pure black or white. At most paper + ink + two accents in a scene. An object keeps one colour for the whole episode (the converter enforces it). Backgrounds use the muted `TONES` so they never compete with the ink foreground.

**Type.** Poppins 700/800 for headlines, captions, stamps and callouts; Inter 400–700 for secondary text. Self-hosted in `public/fonts/`; renders are fully offline. Headlines max 7 words; callouts max 4 words, capitals.

**Rendering.** Flat 2D vectors: no gradients, gloss, blur filters or 3D. Round caps and joins. Stroke weights from `theme.ts` (characters 8 px, props 5 px normalised to size, scenery 3.5 px). Cards use the flat offset `CARD_SHADOW`; archive photos get one soft shadow and the duotone torn-paper frame; characters and grounded props get flat contact-shadow ellipses. A light paper-grain overlay sits over every scene.

**Motion.**
- Only `spring()` and `interpolate()`, and only the three springs in `theme.ts` (`soft`, `snappy`, `bouncy`). No CSS transitions or animations.
- Arrows and headline underlines draw themselves (`evolvePath`). This is the channel's signature.
- Characters snap into a pose, hold with slow breathing, and hit one accent beat on a spoken word. No per-frame jitter, no fast continuous wobble. The one allowed vibration is the `bumpyRide` gag.
- Mostly hard cuts on the voice's beat. Wipe transitions only for big topic changes, never the same one twice in a row.
- Every camera move has a reason (approved 2026-12-10): `trackWith` follows what moves, `tiltUp` rises over a tall subject, `snapZoom` lands on the breakthrough word, `whipTo` turns to a new speaker. Otherwise a gentle `pushIn` / `pullOut` / `static`, alternated. The hook keeps its push-in so the loop matches.
- **Chapters** (approved 2026-12-10): the converter groups scenes into story beats (hook, setup, problem, attempt, breakthrough, impact, loop). One accent and one mood grade (cool, warning wash, spotlight, full) per chapter. The headline and year stamp form one chapter card on the chapter's first scene and leave after 1.9 s; on screen at once: captions plus one more text layer (card or callout). Do not add `text` overrides inside a chapter; validate warns about it.
- FX show what happens: trails behind moving things, impact strokes where a mechanism makes contact, a click on state changes. No decorative sparkle.

## 4. Characters

- **Everyone is a stickman** (decided 2026-12-10): one SVG rig with a filled ink head (radius 46 px), an 8 px curved spine and limbs that bend only at elbows and knees, about 510 px tall at scale 1. Face features are paper-coloured on the dark head; the face carries the emotion. Never hand-keyframe a one-off pose; add it to the pose library.
- **The host** is the stickman with round amber glasses. It appears in every video as the audience's stand-in.
- **Named people are told apart by silhouette:** hair, facial hair, build, height, outfit and hats, usually through a `figure` preset (REFERENCE.md lists them). Two characters in one scene never share a silhouette.
- Every character on screen is alive: the speaker talks, the others watch and react. Crowds are small, faceless figures in the background.

## 5. Building new assets

- **Props** live in `src/props/`: a `200×200` viewBox, flat multi-layer craft (seams, rivets, spokes, flat shading surfaces), never a sparse four-shape icon for a featured invention. Register the name in `src/catalog.ts` and the layout data and capabilities (`holdable`, `rideable`, `states`, …) in `src/props/meta.ts`. Then run `npm run props:measure` and check `Kit-PropScale`.
- **Backgrounds** live in `src/components/Backgrounds/`: three parallax layers, muted tones, horizon on the ground line, an uncluttered centre stage.
- After adding or renaming anything in the catalog, run `npm run catalog` and `npm run reference` and commit the results with the change (CI checks both).
- Build reusable pieces, never one-offs inside a scene. A new episode is data only, in `public/videos/<id>/`.

## 6. Images, music, sound, voice

- **Images:** public domain, CC0 or CC BY only (Wikimedia Commons, Library of Congress, Smithsonian Open Access, NASA). Fetch them with `npm run image:fetch`, which writes the credit. An entry with `review` flags needs a person to check it and add `reviewedBy`. No news or stock sites, watermarks, logos, copyrighted characters, living private people or children. Archive portraits stay still: never animate a real face.
- **Music:** royalty-free with commercial use allowed, credited in `public/music/licenses.md`. Nine tracks in three moods (`curious`, `tension`, `warm`); never the same track in two consecutive episodes (the converter rotates them). Music sits about 24 dB under the voice and ducks a further 6 dB while the voice speaks.
- **Sound effects:** CC0, credited in `licenses.md`, triggered by events (transitions, pops, eureka, year-stamp flips, draw-ons, gags).
- **Voice:** the human's recording, in any common format (converted to `voice.wav`). Never change its pitch or timing. Loudness is normalised at render (−14 LUFS, −1.5 dBTP) on a separate cached mix; the recording itself is never modified. Flag noise, clipping or long gaps in your report.

## 7. Hard rules

- **Never invent facts.** Text, year stamps and labels come from the draft's facts and narration. If a fact looks wrong, flag it.
- **Never hand-edit generated files:** `script.json` (when a `draft.json` exists), `captions.json`, `EPISODES.md`, `REFERENCE.md`, the KATALOG block in `CHATGPT_PROMPT.md`, `src/props/bounds.json`. Fixes go in `overrides.json`, `EPISODES.notes.json`, or the code that generates them.
- Never use an asset whose licence you cannot verify.
- Never put important content inside the platform UI zones, and never ship text that is unreadable on a phone.
- Never change `theme.ts`, the stickman spec or the palette on your own.
- No watermarks, logos or intros: the video starts on the hook.
- Keep the repo clean: no test renders committed, no unused assets in `public/`.
- When unsure about a creative choice, pick the simpler option that fits this file and mention it in your report. Ask only when something blocks the render.
- Report per video in 3–6 lines: duration, what you changed or assumed, licence doubts, audio problems, anything the human should double-check.
