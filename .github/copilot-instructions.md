# Copilot Repository Instructions

Before editing code or creating/updating any video episode, read and follow:

1. `AGENTS.md` — Canonical design system, Indonesian (`lang: "id"`) channel rules, Stickman/FlatPerson specs, animation & safe-zone rules, and `script.json` schema.
2. `PRODUCTION_GUIDE.md` — 5-step weekly batch workflow (5 uploads/week), ChatGPT draft conversion, reusable asset catalog, hard-won craft rules, and Pre-Ship QA Gate.
3. `EPISODES.md` — Current episode statuses and music-track rotation tracker.
4. `CHATGPT_PROMPT.md` — Canonical Indonesian scriptwriting prompt (sync its `KATALOG` block with `npm run catalog` whenever assets change).

Never commit `voice.wav`, `out/`, `brand-kit/`, or `.whisper-cpp/`. Always run `npm run lint` and `npm run produce -- <video-id> --qa` before rendering final MP4s.
