# PRODUCTION_GUIDE.md: the workflow

How an episode goes from idea to MP4, as commands. Rules and identity: [AGENTS.md](./AGENTS.md). Supported values and fields: [REFERENCE.md](./REFERENCE.md).

## 0. Once per machine

```bash
npm ci
npm run doctor                    # checks node, dependencies, fonts, music, Whisper
npm run transcribe -- --setup-only   # downloads whisper.cpp + large-v3-turbo (~1.6 GB, gitignored)
```

`ffmpeg` is needed for transcription and rendering; ImageMagick (`magick`) only for `npm run props:measure`. For big render batches set `TMPDIR` to a folder on disk: Remotion bundles fill a small `/tmp`.

## 1. The episode folder

Everything for an episode lives in `public/videos/<id>/`, where `<id>` is `dNN-vNN-slug` (planned upload day, order that day). No code changes are needed for a new episode.

| File | Written by | Notes |
|---|---|---|
| `draft.json` | ChatGPT, saved verbatim | Never edited. A wrong draft goes back to ChatGPT. |
| `narration.txt` | ChatGPT | The narration as voiced. |
| `voice.*` → `voice.wav` | the human; converted automatically | Any common format. Never edited. |
| `captions.json` | `npm run transcribe` | Never hand-edited: use `npm run captions:fix`. |
| `captions.log.json` | transcribe, captions:fix | Every caption fix and kept divergence. |
| `assets/`, `credits.json` | `npm run image:fetch` | A person resolves `review` flags. |
| `overrides.json` | you | Every manual fix, so it survives re-conversion. |
| `script.json`, `convert-report.md` | `npm run convert` | Generated render input and the list of its decisions. |
| `.cache/voice.mix.wav` | `npm run produce` | Loudness-normalised render mix (gitignored). |

Outputs go to `out/<id>/`: `<id>.mp4`, `<id>-preview.mp4`, `<id>-qa.png`, `<id>-credits.txt` (gitignored).

## 2. The pipeline

### Step 1: draft

1. In ChatGPT, use the prompt from [CHATGPT_PROMPT.md](./CHATGPT_PROMPT.md); ask for one video per message, with its id.
2. Verify every fact marked `VERIFY` (and names, dates, credits) against a second source before recording.
3. Save the JSON as `draft.json` and the narration as `narration.txt`, then:

```bash
npm run validate -- <id> --message
```

If it fails, paste the printed "message for ChatGPT" back into the same chat, save the corrected draft, and repeat until it passes.

### Step 2: claim

Add yourself as `owner` of the episode in `EPISODES.notes.json`, then `npm run episodes`. `EPISODES.md` is generated: status comes from the files (drafted → captioned → scripted → rendered → posted), music from `script.json`.

### Step 3: build new props (only if the draft lists `newAssets`)

1. Add the name to `PROP_NAMES` in `src/catalog.ts`, its data and capabilities to `src/props/meta.ts`, and the drawing to a module in `src/props/` (standard: AGENTS.md §5). `worldCm` (the object's longest real dimension in cm; 0 for symbols) is required: the layout sizes every prop from it, so a button is drawn smaller than a bicycle without per-prop tuning. Changeable looks go in `states` (the first is the default).
2. Run:

```bash
npm run catalog          # updates the prompt's KATALOG block
npm run reference        # updates REFERENCE.md
npm run props:measure    # measures the drawing into src/props/bounds.ts, reports wrong groundBottomFrac / bodyHeightFrac
npx remotion studio      # look at Kit-Props and Kit-PropScale (prop beside the host)
```

### Step 4: images

For each `images[].search` hint in the draft, find a public-domain, CC0 or CC BY image, then:

```bash
npm run image:fetch -- <id> "File:Name.jpg"          # Wikimedia Commons
npm run image:fetch -- <id> https://www.loc.gov/item/…  # Library of Congress
```

It downloads a ≤ 1200 px copy into `assets/` (`--as name` to rename) and writes the credit. If the entry has `review` flags (unknown author, created after 1930, a reproduction, a non-free licence, unsigned-looking artwork), a person checks the image, deletes `review` and adds `"reviewedBy": "<name>"`. Map the image to its scene in `overrides.json`:

```json
{ "scenes": { "s8": { "images": [{ "file": "assets/name.jpg" }] } } }
```

No licensable image? Use `"images": []` and say so in your report.

### Step 5: voice and captions

Drop the recording into the folder (any name and common format; with several takes and no `voice.wav`, ask which one). Then:

```bash
npm run transcribe -- <id>            # or several ids, or --all-pending; --jobs N in parallel
```

Captions show what is spoken, spelled as in the script. Names, foreign terms and close mishearings are corrected and printed as `FIXED`. Differences in wording and numbers are kept and printed as `KEPT`: read them. If the voice really said something different, it stays. If Whisper misheard, fix it:

```bash
npm run captions:fix -- <id> "as heard" "correct" [--nth 2]
```

If the whole track is consistently early or late, set `script.captionsOffsetMs` in `overrides.json` (negative = earlier).

### Step 6: convert

```bash
npm run convert -- <id>
```

This aligns the narration to the voice, cuts and splits scenes (2–5 s), picks compositions, lays everything out with zero collisions, fixes one colour per object, picks the music track, and writes `script.json`. Read `convert-report.md`: every automatic decision, caption fix and remaining issue is listed there.

### Step 7: QA

```bash
npm run produce -- <id> --qa          # add --boxes to see the collision boxes
```

Open `out/<id>/<id>-qa.png`. Each scene is one row (start, first beat, end) with its settings and issues beside it. Above them is the hook (frames 0, 12, 30), and the loop row at the bottom puts the last frame next to frame 0. Coral dashed lines are the platform UI zones, teal the caption slot. Check:

- the hook reads in under 3 s: headline, reacting host, hero object on screen from frame 0;
- no overlaps, nothing in the UI zones, nothing from the stage in the caption slot;
- objects are grounded or held, never floating by accident, and big enough to read;
- interactions connect: held things in hands, riders on saddles, ropes from hands to rings;
- backgrounds fit the era and vary;
- the loop row matches.

Fix everything in `overrides.json` (§3), run `npm run convert -- <id>` again, and re-run `--qa` until every row is clean.

### Step 8: render

```bash
npm run produce -- <id> --render      # out/<id>/<id>.mp4 + <id>-credits.txt, marks it rendered
```

Batches share one bundle: `npm run produce -- <id> <id> --render`, `--all`, or `--all-pending` (outputs older than script, voice or captions). `--preview` renders a fast half-resolution MP4; `--concurrency N` sets threads. A failing episode is reported and the rest continue.

Loudness is normalised at render (−14 LUFS, −1.5 dBTP) on the cached mix; `voice.wav` is never modified.

Watch the MP4 on a phone at full speed:
- motion: no jitter, feet planted;
- caption timing: the amber word hits on the beat and clears in pauses;
- audio: clear voice, music under it, quiet sound effects;
- the loop back to the start.

Paste `<id>-credits.txt` into the upload description. Write the 3–6 line report (AGENTS.md §7).

### Step 9: commit

Run the checks CI runs:

```bash
npm run lint && npm test
npm run validate -- --all
npm run convert -- --all --check
npm run catalog -- --check && npm run reference -- --check && npm run episodes -- --check
```

Commit `draft.json`, `narration.txt`, `overrides.json`, `script.json`, `convert-report.md`, `captions.json`, `captions.log.json`, `credits.json`, `assets/`, plus `EPISODES.notes.json` / `EPISODES.md`. Never commit `voice.*`, `.cache/`, `out/` or `.whisper-cpp/` (all gitignored). Work on a short branch per episode or batch; keep engine changes (props, backgrounds, compositions) in their own commits.

## 3. overrides.json cheat sheet

Patches merge into the draft by scene id; characters and props are keyed by id/name; arrays in a patch replace the whole array. A split scene's halves are `s4a` / `s4b`.

```json
{
  "notes": ["why these overrides exist"],
  "script": {
    "music": { "track": "warm-02" },
    "colors": { "umbrella": "teal" },
    "captionsOffsetMs": -40
  },
  "scenes": {
    "s3": {
      "background": "industrial",
      "characters": { "host": { "pose": "point", "face": "eureka" } },
      "props": { "umbrella": { "state": "open" } },
      "actions": [{ "at": "word:buka", "do": "state", "prop": "umbrella", "state": "open" }],
      "composition": "heroObjectCloseup",
      "gag": { "type": "doubleTake", "who": "host", "at": "word:ternyata" }
    },
    "s5": { "props": [] },
    "s8": { "images": [{ "file": "assets/flyer.jpg" }] }
  }
}
```

Coordinates can be patched too (`"props": { "gear": { "x": 0.6 } }`), but prefer changing the content (pose, composition, props) and letting the layout engine place things. Valid values and fields: REFERENCE.md.

## 4. Legacy episodes

Episodes without a `draft.json` (the twelve made before the converter, plus `kit-demo`) are legacy. Their `script.json` is hand-written: edit it directly and keep `npm run validate` free of errors. Their layout warnings are known and listed by `validate --all`.
