# Human Inventions — Short-Form Animated Video Channel (Remotion)

Data-driven Remotion pipeline for producing **1080×1920 (9:16), 30 fps, H.264** short-form animated videos (35–50 s) about human inventions for TikTok, Instagram Reels, and YouTube Shorts.

## Required Reading for Agents & Contributors

1. **[AGENTS.md](./AGENTS.md)** — Single source of truth for the visual identity, Indonesian (`lang: "id"`) channel rules, curved-spine Stickman rig, Foot-Lock Leg IK + Arm IK, Pose → Hold → Accent Beat animation rules, grounded stage physics, `200×200` hero prop authoring standard, Whisper DTW subtitle sync, `script.json` schema, and production workflow. Read this in full before making any edits.
2. **[PRODUCTION_GUIDE.md](./PRODUCTION_GUIDE.md)** — Actionable 5-step batch production playbook, ChatGPT-draft conversion steps, full reusable asset catalog (10 backgrounds, 14 poses, 8 faces, 11 accessories, 25 props, 9 music tracks), hard-won craft rules, and 10-point Pre-Ship QA Gate checklist.
3. **[CHATGPT_PROMPT.md](./CHATGPT_PROMPT.md)** — Canonical Indonesian ChatGPT scriptwriting prompt with auto-synced `KATALOG` block (`npm run catalog` / `npm run catalog -- --check`).
4. **[EPISODES.md](./EPISODES.md)** — Episode ownership, production status, and background music rotation log.
5. **[DESIGN_REVIEW.md](./DESIGN_REVIEW.md)** — Critique of the original handoff, redesign rationale, and post-review iterations.
6. **[PLAN.md](./PLAN.md)** — Month-one Indonesian content plan (5 uploads/week), weekly batch workflow, and QC checklist.
7. **[public/music/licenses.md](./public/music/licenses.md)** — Music, SFX, and self-hosted font attribution/license ledger.

*(Thin pointer files in `CLAUDE.md`, `.github/copilot-instructions.md`, and `.cursor/rules/channel.mdc` automatically direct Claude Code, Copilot, and Cursor to `AGENTS.md` and `PRODUCTION_GUIDE.md`.)*

## New Teammate Setup (5 Minutes)

Prerequisites: **Node.js 22+** (see `.nvmrc`), **`ffmpeg` / `ffprobe`** on `PATH`, and a C++ build toolchain (`cmake` + `make` / Xcode CLT) for first-time `whisper.cpp` compilation.

```bash
# 1. Clone & install dependencies
git clone <repo-url>
cd discovering-inventions
npm install

# 2. One-time Whisper.cpp + large-v3-turbo (Indonesian DTW) setup (~1.6 GB cached locally in .whisper-cpp/)
npm run transcribe -- --setup-only

# 3. Run environment preflight check
npm run doctor

# 4. Verify lint + offline QA storyboard render (works even without local voice.wav)
npm run lint
npm run produce -- d01-v02-roda --qa
```

### What Is Shared in Git vs. Kept Local

| Tracked & Shared in Git | Kept Local (`.gitignore`) |
|---|---|
| All code (`src/`, `scripts/`), configs, and docs (`AGENTS.md`, `PRODUCTION_GUIDE.md`, `EPISODES.md`) | `public/videos/**/*.{wav,m4a,mp3,opus,ogg,aac,flac,webm}` (raw/normalized voiceovers in any format — auto-converted to `voice.wav` locally) |
| Shared assets: `public/fonts/` (self-hosted `.woff2`), `public/music/` (9 licensed tracks + 8 CC0 SFX + `licenses.md`) | `out/` (rendered MP4s & QA storyboards) |
| Lightweight per-episode metadata: `public/videos/<id>/{script.json,captions.json,credits.json,assets/*}` | `.whisper-cpp/` (`~1.6 GB` local Whisper binary & model), `brand-kit/`, `node_modules/` |

## Key Commands

```bash
# Environment preflight check (Node, ffmpeg, fonts, music, Whisper)
npm run doctor

# Open Remotion Studio preview
npm run dev

# TypeScript + ESLint verification (must pass before every render)
npm run lint

# Sync or verify CHATGPT_PROMPT.md KATALOG block after adding/editing reusable assets
npm run catalog
npm run catalog -- --check

# Transcribe (Whisper large-v3-turbo + DTW), aligning spelling to the script; parallel with --jobs
npm run transcribe -- <video-id>
npm run transcribe -- --all-pending
# Correct one misheard caption phrase (timings kept, logged in captions.log.json)
npm run captions:fix -- <video-id> "as heard" "correct"

# Download an archival image and write its credits.json entry (Commons file or loc.gov item)
npm run image:fetch -- <video-id> "File:First flight2.jpg"

# Validate draft/script, layout, credits
npm run validate -- <video-id>

# QA filmstrip (one row per scene: start / beat / end + issues) → out/<id>/<id>-qa.png
npm run produce -- <video-id> --qa

# Render out/<id>/<id>.mp4 (+ -credits.txt); loudness is normalised to -14 LUFS / -1.5 dBTP at render
npm run produce -- <video-id> --qa --render
# Batch with one shared bundle; fast half-res previews
npm run produce -- --all-pending --render
npm run produce -- <id> <id> --preview

# EPISODES.md is generated from the folders + EPISODES.notes.json
npm run episodes

# Re-measure prop art after adding or redrawing a prop
npm run props:measure

# Render visual QA contact sheets (poses/faces/backgrounds + all 25 reusable props)
npx remotion still Kit-ContactSheet out/kit/contact-sheet.png
npx remotion still Kit-Props out/kit/props-sheet.png
```

## Project Layout

- `src/theme.ts` — Core `COLORS`, derived `TONES`, self-hosted fonts (`public/fonts/` Poppins + Inter), strokes, safe zones (`groundY: 0.735`), shadows, and spring presets.
- `src/components/Stickman/` — Curved-spine SVG rig, 14 poses (incl. `pull`), 8 faces, 11 accessories, Foot-Lock Leg IK, 2-bone crafting Arm IK (`reachTarget`), and live `computeStickmanScreenHands(...)`.
- `src/figures.ts` + `src/components/Stickman/silhouette.tsx` — figure presets and silhouette modules for named historical figures.
- `src/scene/staging.ts` — beat timeline, holding/riding and prop states (shared by renderer and lint).
- `src/components/Backgrounds/` — 10 reusable 3-plane parallax sets (`workshop`, `street`, `field`, `sea`, `lab`, `space`, `home`, `ancient`, `industrial`, `office`).
- `src/props/` — Modular ground-aware `200×200` hero invention props (`vehicles.tsx`, `workstations.tsx`, `editorial.tsx`, `wearables.tsx`, `shared.tsx`, `index.tsx` registry + `PROP_META` + live `TetheredRope`).
- `src/components/{Caption,YearStamp,Callout,ImageFrame,FX,SceneTransition}/` — Editorial HUD, duotone archival photos, transient targeted FX, tiled cotton paper grain, and topic-change transitions.
- `src/VideoComposition.tsx` — Generic data-driven composition (`Video`) supporting `shot` framing, optional `tailSec` loop timing, event-synced micro-SFX, and Whisper `captions.json`.
- `src/kit/` — Visual QA contact sheets (`Kit-ContactSheet`, `Kit-Props`, `Kit-PropScale`, `Kit-PropBounds`, `Video-QASheet`, plus individual component sheets).
- `.github/workflows/ci.yml` — Automated GitHub Actions CI running `npm run doctor`, `npm run lint`, and `npm run validate` across every shared episode on push/PR.
- `scripts/produce.mjs` — Batch validator, QA filmstrip and MP4/preview renderer (one bundle per batch, loudness mix at render).
- `public/fonts/` — Self-hosted `.woff2` Poppins & Inter fonts for 100% offline renders.
- `public/music/` — 9 rotating licensed tracks (`curious`, `tension`, `warm`) + 8 procedural CC0 micro-SFX + `licenses.md`.
- `public/videos/<video-id>/` — Single canonical per-video folder (`script.json`, `voice.wav`, `captions.json`, `assets/`, `credits.json`).
