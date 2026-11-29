# Human Inventions — Short-Form Animated Video Channel (Remotion)

Data-driven Remotion pipeline for producing **1080×1920 (9:16), 30 fps, H.264** short-form animated videos (35–50 s) about human inventions for TikTok, Instagram Reels, and YouTube Shorts.

## Required Reading for Agents & Contributors

1. **[AGENTS.md](./AGENTS.md)** — Single source of truth for the visual identity, curved-spine Stickman rig, Foot-Lock IK, Pose → Hold → Accent Beat animation rules, grounded stage physics, `200×200` hero prop authoring standard, `script.json` schema, and production workflow. Read this in full before making any edits.
2. **[DESIGN_REVIEW.md](./DESIGN_REVIEW.md)** — Critique of the original handoff, redesign rationale, and post-review iterations (anti-shake IK & acting polish, grounded hero props, and live hand-to-object coupling).
3. **[PLAN.md](./PLAN.md)** — Month-one content plan, script structure, daily batch workflow, and QC checklist.
4. **[public/music/licenses.md](./public/music/licenses.md)** — Music and SFX attribution/license ledger.

## Key Commands

```bash
# Install dependencies
npm install

# Open Remotion Studio preview
npm run dev

# TypeScript + ESLint verification (must pass before every render)
npm run lint

# Render master visual QA contact sheet (all 14 poses, 8 faces + Host, 7 backgrounds)
npx remotion still Kit-ContactSheet out/kit/contact-sheet.png

# Render a still from a specific video composition
npx remotion still d01-v01-wheel out/test-still.png --frame=52

# Render a finished vertical video (1080x1920, 30fps, H.264 yuv420p)
npx remotion render d01-v01-wheel out/<YYYY-MM-DD>/<NN>-<slug>.mp4 --codec=h264 --pixel-format=yuv420p
```

## Project Layout

- `src/theme.ts` — Core `COLORS`, derived `TONES`, fonts (`Poppins` + `Inter`), strokes, safe zones (`groundY: 0.735`), shadows, and spring presets.
- `src/components/Stickman/` — Curved-spine SVG rig, 14 poses (incl. `pull`), 8 faces, 11 accessories, Foot-Lock IK, and live `computeStickmanScreenHands(...)`.
- `src/components/FlatPerson/` — Modular flat vector character for named historical figures.
- `src/components/Backgrounds/` — 7 reusable 3-plane parallax sets (`workshop`, `street`, `field`, `sea`, `lab`, `space`, `home`).
- `src/props/index.tsx` — Ground-aware `200×200` hero invention props (`PROP_META`) + live `TetheredRope`.
- `src/components/{Caption,YearStamp,Callout,ImageFrame,FX,SceneTransition}/` — Editorial HUD, duotone archival photos, transient targeted FX, tiled cotton paper grain, and topic-change transitions.
- `src/VideoComposition.tsx` — Generic data-driven composition wired to `script.json`, `voice.wav`, and Whisper `captions.json`.
- `src/kit/` — Visual QA contact sheets (`Kit-ContactSheet`, `Kit-Stickman`, `Kit-Accessories`, `Kit-Backgrounds`, `Kit-Transitions`, `Kit-FX`, `Kit-FlatPerson`, `Kit-Caption`, `Kit-YearStamp`, `Kit-Callout`).
- `src/videos/<video-id>/` — Per-video `script.json`, `voice.wav`, `captions.json`, `assets/`, and `credits.json`.
