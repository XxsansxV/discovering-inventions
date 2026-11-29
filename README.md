# Human Inventions — Short-Form Animated Video Channel (Remotion)

Data-driven Remotion pipeline for producing **1080×1920 (9:16), 30 fps, H.264** short-form animated videos (35–50 s) about human inventions for TikTok, Instagram Reels, and YouTube Shorts.

## Required Reading for Agents & Contributors

1. **[AGENTS.md](./AGENTS.md)** — Single source of truth for the visual identity, curved-spine Stickman rig, Foot-Lock Leg IK + Arm IK, Pose → Hold → Accent Beat animation rules, grounded stage physics, `200×200` hero prop authoring standard, Whisper DTW subtitle sync, `script.json` schema, and production workflow. Read this in full before making any edits.
2. **[PRODUCTION_GUIDE.md](./PRODUCTION_GUIDE.md)** — Actionable 5-step batch production playbook, full reusable asset catalog (10 backgrounds, 14 poses, 8 faces, 11 accessories, 18 props, 9 music tracks), hard-won craft rules, and 10-point Pre-Ship QA Gate checklist.
3. **[DESIGN_REVIEW.md](./DESIGN_REVIEW.md)** — Critique of the original handoff, redesign rationale, and post-review iterations (Iterations 2–5: anti-shake IK, grounded hero props, era backgrounds & CLI, and Whisper DTW acoustic subtitle sync).
4. **[PLAN.md](./PLAN.md)** — Month-one content plan, script structure, daily batch workflow, and QC checklist.
5. **[public/music/licenses.md](./public/music/licenses.md)** — Music, SFX, and self-hosted font attribution/license ledger.

## Key Commands

```bash
# Install dependencies
npm install

# Open Remotion Studio preview
npm run dev

# TypeScript + ESLint verification (must pass before every render)
npm run lint

# Validate script.json, credits.json, and voice.wav loudness/clipping
npm run validate -- <video-id>

# Generate single-image QA storyboard with safe-zone overlays (fast, ~10s, 100% offline)
npm run produce -- <video-id> --qa

# Render finished 1080x1920 30fps H.264 MP4 via generic `Video` composition (no Root.tsx edits!)
npm run produce -- <video-id> --qa --render

# Optional: normalize voice.wav to -14 LUFS (+ 80Hz high-pass, backs up voice.raw.wav)
npm run produce -- <video-id> --normalize --qa --render

# Render master visual QA contact sheet (14 poses, 8 faces + Host, 10 backgrounds)
npx remotion still Kit-ContactSheet out/kit/contact-sheet.png
```

## Project Layout

- `src/theme.ts` — Core `COLORS`, derived `TONES`, self-hosted fonts (`public/fonts/` Poppins + Inter), strokes, safe zones (`groundY: 0.735`), shadows, and spring presets.
- `src/components/Stickman/` — Curved-spine SVG rig, 14 poses (incl. `pull`), 8 faces, 11 accessories, Foot-Lock Leg IK, 2-bone crafting Arm IK (`reachTarget`), and live `computeStickmanScreenHands(...)`.
- `src/components/FlatPerson/` — Modular flat vector character for named historical figures.
- `src/components/Backgrounds/` — 10 reusable 3-plane parallax sets (`workshop`, `street`, `field`, `sea`, `lab`, `space`, `home`, `ancient`, `industrial`, `office`).
- `src/props/index.tsx` — Ground-aware `200×200` hero invention props (`PROP_META`) + live `TetheredRope`.
- `src/components/{Caption,YearStamp,Callout,ImageFrame,FX,SceneTransition}/` — Editorial HUD, duotone archival photos, transient targeted FX, tiled cotton paper grain, and topic-change transitions.
- `src/VideoComposition.tsx` — Generic data-driven composition (`Video`) supporting `shot` framing, event-synced micro-SFX, and Whisper `captions.json`.
- `src/kit/` — Visual QA contact sheets (`Kit-ContactSheet`, `Video-QASheet`, plus individual component sheets).
- `scripts/produce.mjs` — One-command validator, audio auditor/normalizer, QA storyboard & MP4 renderer.
- `public/fonts/` — Self-hosted `.woff2` Poppins & Inter fonts for 100% offline renders.
- `public/music/` — 9 rotating licensed tracks (`curious`, `tension`, `warm`) + 8 procedural CC0 micro-SFX + `licenses.md`.
- `public/videos/<video-id>/` — Single canonical per-video folder (`script.json`, `voice.wav`, `captions.json`, `assets/`, `credits.json`).
