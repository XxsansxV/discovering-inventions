# Human Inventions: short-form animated video channel (Remotion)

A data-driven Remotion pipeline that turns a ChatGPT draft and a voice recording into a 1080×1920, 30 fps, 35–50 s animated video about a human invention, for TikTok, Instagram Reels and YouTube Shorts. The channel is in Indonesian.

## Docs

| Doc | What it is |
|---|---|
| [AGENTS.md](./AGENTS.md) | Identity and hard rules: tone, language, palette, type, motion, characters, licences. Read first. |
| [PRODUCTION_GUIDE.md](./PRODUCTION_GUIDE.md) | The workflow, step by step, as commands. |
| [REFERENCE.md](./REFERENCE.md) | **Generated** from the code: every value, capability, field and command that exists. |
| [CHATGPT_PROMPT.md](./CHATGPT_PROMPT.md) | The scriptwriting prompt (its KATALOG block is generated). |
| [EPISODES.md](./EPISODES.md) | **Generated** episode list: status, music, owner. Hand-entered data lives in `EPISODES.notes.json`. |
| [PLAN.md](./PLAN.md) | Channel strategy: cadence, structure, metrics, topic backlog. |
| [public/music/licenses.md](./public/music/licenses.md) | Music, sound-effect and font licences. |
| [docs/history/REFACTOR_NOTES.md](./docs/history/REFACTOR_NOTES.md) | The finished refactor brief: problems W1–W19 / V1–V17 and the eight-phase plan (all done). Code comments cite its ids. |
| [docs/history/](./docs/history/) | Finished planning documents (the first design review). |

`CLAUDE.md`, `.github/copilot-instructions.md` and `.cursor/rules/channel.mdc` point coding agents at these docs.

## Setup

Prerequisites: Node.js 22+ (`.nvmrc`), `ffmpeg`/`ffprobe` on `PATH`, `cmake` + a C++ toolchain (first `whisper.cpp` build), and ImageMagick for `npm run props:measure`.

```bash
npm ci
npm run transcribe -- --setup-only   # whisper.cpp + large-v3-turbo, ~1.6 GB in .whisper-cpp/
npm run doctor                       # environment check
npm run lint && npm test
npm run produce -- d12-v01-sepeda --qa   # QA filmstrip → out/d12-v01-sepeda/
npm run dev                          # Remotion Studio (episodes and Kit-* sheets)
```

The full command list is in REFERENCE.md §4; the order to run them in is PRODUCTION_GUIDE.md.

## What is in Git

Tracked: code, docs, `public/fonts/`, `public/music/`, and per-episode data in `public/videos/<id>/` (draft, narration, overrides, generated script and report, captions and their log, credits, images).

Local only (gitignored): voice recordings in any format, `public/videos/**/.cache/` (render mixes), `out/` (renders, QA sheets, credits), `.whisper-cpp/`, `brand-kit/`, `node_modules/`.

## Layout

- `src/catalog.ts`: every allowed value. `src/schema.ts`: zod schemas for draft, overrides and script, plus the audits.
- `src/VideoComposition.tsx`: the generic `Video` composition, driven by `script.json`.
- `src/components/`: Stickman rig and silhouettes, backgrounds, captions, year stamp, callouts, image frame, FX, transitions, composition furniture.
- `src/props/`: prop drawings (`200×200`), `meta.ts` (layout data, capabilities and real-world size `worldCm`), `bounds.ts` (measured art), `sizing.ts` (real size → on-screen size).
- `src/scene/`: staging (holds, rides, beat timeline, prop states) and gags. `src/layout/`: shared stage geometry, compositions, collision and readability lint.
- `src/kit/`: QA sheets (`Kit-ContactSheet`, `Kit-Props`, `Kit-PropScale`, `Kit-Figures`, `Video-QASheet`, …).
- `scripts/`: the CLI tools (`convert`, `validate`, `transcribe`, `produce`, `image-fetch`, `episodes`, `reference`, `props-measure`, …); shared logic in `scripts/lib/`.
- `tests/`: `npm test` (schema, converter goldens, layout, captions, tooling).
- `.github/workflows/ci.yml`: lint, tests, validation and every `--check`.
