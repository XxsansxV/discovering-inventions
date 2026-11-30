# Month-One Plan: "Human Inventions" Short-Form Channel (Bahasa Indonesia)

Goal for month one: **build a loyal Indonesian audience**, not monetize yet. Everything below serves retention, clarity, and sustainable weekly output.

## 1. Assumptions (change any of these and the plan adjusts)

- **Language:** **Indonesian exclusively (`"lang": "id"`)**, general Indonesian audience. All narration, word-by-word captions, on-screen text, callouts, era stamps (`SM`), and platform captions are in natural Bahasa Indonesia. *(Production metadata/hints in drafts and code enums stay in English.)*
- **Upload cadence:** **5 uploads per week** (~20 videos in Month 1, e.g. Mon–Fri, 1 video/day on weekdays).
- **Format:** vertical 9:16, `1080×1920`, `30 fps`, H.264 (`yuv420p`), **35–50 seconds** per video (~90–120 spoken Indonesian words).
- **Platforms:** same clean master goes natively to TikTok, Instagram Reels, and YouTube Shorts (one account per platform, same handle everywhere).
- **Production setup:** two-person team + AI coding agents + Remotion (shared Git repo with `EPISODES.md` handoff, GitHub Actions CI, self-hosted offline fonts, local Whisper `large-v3-turbo` Indonesian DTW transcription, and auto-conversion from any dropped voice format `.wav`/`.m4a`/`.opus`/`.mp3`/etc. to `voice.wav`).
- **Characters:** stickmen (default, including the glasses-wearing Host) and flat vector characters only for recognizable historical figures. No object-only motion graphics.

## 2. Cadence & Variety (5 Uploads / Week)

Posting **5 videos/week** (~20/month) gives enough volume to test hooks and themes rapidly while keeping craft high and burnout low:

- **Consistency beats spam:** aim for a steady weekday rhythm (e.g., Mon–Fri) instead of dumping multiple uploads back-to-back where videos cannibalize each other.
- **Post in Indonesian peak windows (WIB):** test lunch (`12:00–13:00 WIB`) and evening (`18:30–21:00 WIB`) slots during Weeks 1–2, then lock into the best-performing window in Weeks 3–4.
- **Make every video visibly distinct:** vary the hook angle, visual gag (max 1 per video), era background (10 reusable sets), shot framing (`wide`/`medium`/`closeup`), and background music track (rotate the 9 tracks in `public/music/` via `EPISODES.md` so no two consecutive uploads repeat a track). Never reuse the same script skeleton word-for-word.

## 3. Video Structure (Every Video)

| Time | Beat | Notes |
|---|---|---|
| 0–3 s | **Hook** | A surprising question, counterintuitive claim, or visual shock. Starts mid-action. No intro, no logo. |
| 3–12 s | Setup | Who needed this, and what everyday problem did they face? |
| 12–30 s | Story | Failed attempts, the breakthrough, one funny character/prop reaction beat. |
| 30–42 s | Twist / impact | The surprising twist, or how it reshaped modern life. |
| Last 3 s | **Loop line** | Final sentence flows smoothly back into the hook so viewers rewatch (use optional `"tailSec": 0.15` for tight loops). |

Rules: a visual change at least every 3 seconds, burned-in Indonesian word-by-word captions, at most one visual gag per video, and a `YearStamp` (`SM` for BCE) whenever the story is historical.

## 4. Script Prompt (Bahasa Indonesia — Paste & Fill the Invention)

```
Tulis naskah voiceover 35-50 detik (90-120 kata dalam Bahasa Indonesia yang natural,
mengalir, dan enak dibacakan — bukan gaya kaku/terjemahan) tentang penemuan: [NAMA PENEMUAN].
Audiens: umum Indonesia. Nada: serius dan berbasis fakta, tapi ringan seperti teman pintar
yang penasaran menjelaskan sesuatu yang mengejutkan, dengan maksimal satu lelucon ringan.
Struktur: Hook (maks 12 kata, pertanyaan atau klaim mengejutkan) -> latar belakang -> masalah ->
percobaan/kegagalan -> terobosan -> fakta mengejutkan/dampak -> kalimat penutup yang nyambung
kembali ke hook (loop).
Lalu keluarkan:
(1) daftar bernomor semua klaim faktual (nama tokoh, tahun, tempat) agar bisa diverifikasi;
(2) breakdown per adegan (masing-masing 2-5 detik): narasi Bahasa Indonesia persis, aksi stickman,
prop atau gambar arsip yang muncul, dan yearStamp jika historis (gunakan "SM" untuk Sebelum Masehi).
Jangan mengarang kutipan. Jika kisah populer tentang penemuan ini masih diperdebatkan sejarawan,
katakan apa adanya alih-alih menyajikannya sebagai fakta pasti.
```

**Fact-check rule:** AI models misattribute inventions and repeat popular myths. Verify every date, name, and claim from step (1) against a second reliable source before recording. Wrong facts are the fastest way to lose credibility (and get called out in comments).

## 5. Weekly Batch Workflow (Built for 5 Videos/Week + Team Handoff)

1. **Plan & claim (once or twice a week):** pick the week's 5 topics from Section 9, claim them in [EPISODES.md](./EPISODES.md) with owner and next unused music track, generate & fact-check the Indonesian scripts.
2. **Record voiceovers in a mini-batch (2–5 at once):** record in the same room/mic distance for consistent tone. Any format works (`.wav`, `.m4a`, `.opus`, `.ogg`, `.mp3`, etc.) — drop the audio into `public/videos/<video-id>/` (gitignored, share raw recordings via your team Drive if handing off).
3. **Hand to the production agent (on a short-lived branch):**
   - `npm run transcribe -- <video-id>` (auto-converts non-WAV audio to `voice.wav`, transcribes in Indonesian with Whisper `large-v3-turbo` + DTW `timestampMs`, and diffs against `script.json` narration; use `--align-script` for safe isolated ASR typo fixes if needed).
   - Build any missing reusable props in `src/props/` (check `Kit-Props` first to avoid duplicates) and author `script.json` (`"lang": "id"`, exact Indonesian script fidelity) + `credits.json`.
   - Run `npm run lint` and `npm run produce -- <video-id> --qa` to validate scripts/credits/loudness and inspect the single-image QA storyboard (`out/<date>/<slug>-qa.png` with safe-zone overlays).
   - Once every tile passes, render locally with `npm run produce -- <video-id> --normalize --render` (`-14 LUFS`, `-1.5 dBTP` limiter, offline via generic `Video` composition — see [PRODUCTION_GUIDE.md](./PRODUCTION_GUIDE.md)).
4. **Review (~2 min/video):** watch each render at full speed on a phone using the QC checklist below. Merge the episode branch (`script.json`, `captions.json`, `credits.json`, small `assets/`, `EPISODES.md`, any new reusable props) to `main` — GitHub Actions CI automatically verifies lint & validation.
5. **Post (Mon–Fri):** upload the clean master natively to TikTok, Instagram Reels, and YouTube Shorts (no cross-platform watermarks) with a concise Indonesian caption + 3–5 relevant hashtags.

**QC checklist:** hook lands in 3 seconds (staggered headline + underline + host reaction + hero prop); era-accurate backgrounds and varied `shot` framing; zero character shaking/tremor, feet planted via Foot-Lock Leg IK, and crafting `build` hands touching workstations via Arm IK; physical props grounded on `LAYOUT.groundY` at hero scale and interactive scenes physically connected (ropes tethered to live hands & prop rings, carried items seated in hands); Indonesian captions sit cleanly below character torsos, match the script faithfully, and lock tightly to speech via Whisper DTW `timestampMs` (clearing cleanly during pauses, zero bleed across cuts); nothing sits in platform UI safe zones (bottom 20%, right 15%, top 10%); voice is clear (`-14 LUFS`, no `0.0 dBFS` clipping via `--normalize`) over ducked rotating music and event-synced micro-SFX; facts match the verified list; image/music licenses logged; ends cleanly on the loop line.

## 6. Month-One Timeline (4 Weeks · 20 Videos @ 5/Week)

- **Week 1 (5 videos) — "Cari Hook":** relatable everyday objects (*roda, resleting, klip kertas, peniti, kancing*). Test 5 distinct hook angles and log 3-second hold rates.
- **Week 2 (5 videos) — "Penemuan Tak Sengaja":** high-curiosity accidental inventions (*microwave, penisilin, Post-it, Velcro, keripik kentang*). Compare hold and completion rates against Week 1.
- **Week 3 (5 videos) — "Bangun Seri":** double down on the top-performing hooks/themes from Weeks 1–2 (e.g., *ide yang dulu ditertawakan* or *penemuan kuno*), start consistent series framing, and pin the top 3 videos on each profile.
- **Week 4 (5 videos) — "Perkuat Pemenang & Interaksi":** 3 videos in proven winning formats + 2 experiments (including 1 quick countdown/ranking or 1 viewer-requested topic from Indonesian comments) to drive follows and shares.

## 7. What to Measure

Check briefly each upload day (5 minutes), decide every weekend. Rules of thumb, not guarantees:

- **Hold at 3 seconds** (viewed vs. swiped away): the hook's score. Aim for `70%+`.
- **Average % watched / completion:** the story's score. Aim for `70%+` on 40-second videos (`>100%` means viewers are looping).
- **Shares and saves per 1,000 views:** best predictor of organic spread in Indonesia (especially WhatsApp/IG DM shares).
- **Follows per 1,000 views:** the primary Month-1 goal.

**Weekly review (every weekend):** compare the week's 5 videos — what did the top 2 share (hook type, topic era, pacing, length)? Repeat that next week. What did the bottom 2 share? Fix or drop it.

## 8. Risks to Manage

- **Copyright:** use only images and music with verified commercial-reuse licenses (public domain / CC0 first: Wikimedia Commons, Library of Congress, Smithsonian Open Access, NASA, Pixabay; CC-BY with attribution). Log every image in `credits.json` and every shared track in `public/music/licenses.md`.
- **Repetition flags:** vary hooks, era backgrounds, visual gags, and rotating music tracks (never repeat a track consecutively in `EPISODES.md`).
- **Consistency / buffer:** at 5/week across two teammates, keep a **3–5 video buffer** scripted/voiced ahead so travel, sick days, or busy weeks never break the schedule.
- **Audio consistency across mics:** always run `--normalize` (`-14 LUFS`, `-1.5 dBTP` limiter) so episodes recorded on different days or mics sound equally punchy on phone speakers.
- **Accuracy & Indonesian quality:** follow the fact-check rule and review `caption-diff` warnings so historical names and Indonesian phrasing are never mangled on screen.

## 9. Month-One Launch Slate & Topic Backlog

### Month-One Launch Slate (20 Videos · 5/Week)

| Week | Theme | 5 Videos |
|---|---|---|
| **Week 1** | Benda sehari-hari | roda *(done: `d01-v02-roda`)*, resleting/zipper *(done: `d01-v03-zipper`)*, klip kertas, peniti, kancing |
| **Week 2** | Penemuan tak sengaja | microwave, penisilin, Post-it, Velcro, keripik kentang |
| **Week 3** | Ide yang dulu diremehkan | payung, garpu, sepeda, pesawat terbang, rem pengaman lift |
| **Week 4** | Penemuan kuno & pemenang | kertas, mesin cetak, kompas, jam mekanik, *1 permintaan penonton / kompilasi terbaik* |

### Categorized Topic Backlog (Month 2+)

Pull 5 topics per week into [EPISODES.md](./EPISODES.md) as you scale:

| Theme | Topics |
|---|---|
| **Benda sehari-hari** | gunting, sikat gigi, kacamata, lensa kontak, celana jeans, mesin jahit, pisau cukur aman, sepatu kets |
| **Penemuan tak sengaja** | Teflon, pemanis buatan (sakarin), es loli (popsicle), Kevlar, Play-Doh, kaca pengaman |
| **Cahaya & energi** | bola lampu, baterai, generator listrik, panel surya, lensa Fresnel, motor listrik, jaringan listrik |
| **Tulisan & informasi** | pensil, pulpen ballpoint, mesin ketik, alfabet, buku (kodeks), aksara paku (cuneiform), Braille |
| **Waktu & pengukuran** | jam matahari, jam air, jam tangan, kalender, termometer, sistem metrik |
| **Kedokteran** | vaksin, stetoskop, sinar-X, antiseptik/cuci tangan, anestesi, insulin, defibrilator |
| **Transportasi & jalan** | lokomotif uap, mobil, lini perakitan, lampu lalu lintas, sabuk pengaman, airbag, ban pneumatik |
| **Lautan** | layar kapal, kronometer laut, mercusuar, baling-baling, pelampung, sonar |
| **Langit & antariksa** | balon udara, helikopter, mesin jet, roket, satelit, GPS, radar, parasut |
| **Dapur & rumah** | pengalengan makanan, kulkas, kompor gas, panci presto, blender, pembuka kaleng, toilet siram, AC, kunci pintu, sabun, penyedot debu |
| **Komunikasi & komputasi** | telegraf, telepon, radio, televisi, ponsel, email, Wi-Fi, serat optik, sempoa, transistor, IC, komputer pribadi, mouse, World Wide Web |
| **Keselamatan & material** | APAR, detektor asap, helm proyek, rompi antipeluru, penangkal petir, kaca, baja, beton, plastik (Bakelite), karet vulkanisir, aluminium, nilon |
| **Pertanian & hiburan** | bajak, irigasi, traktor, pupuk sintetis (Haber-Bosch), piano, fonograf, fotografi, kamera film, gitar listrik, video game (Pong), headphone |
| **Kejeniusan kuno** | mekanisme Antikythera, akuaduk Romawi, sekrup Archimedes, katrol, lengkungan Romawi, hipokaus |
| **Uang, sains & modern** | koin, uang kertas, kartu kredit, ATM, barcode, QR code, mikroskop, teleskop, barometer, seismograf, tabel periodik, laser, LED, baterai litium-ion, layar sentuh, printer 3D, drone, CRISPR |
| **Meniru alam & kisah unik** | hidung kereta cepat (Shinkansen), baju renang kulit hiu, perekat tokek, pelapis daun teratai, frequency hopping Hedy Lamarr, wiper kaca depan |
| **Penemuan yang berbalik arah** | bensin bertimbal, CFC, asbes, DDT, Segway, Google Glass, Betamax |
| **Perlombaan penemuan** | telepon (Bell vs. Gray), bola lampu (Edison vs. Swan), AC vs. DC, pesawat (Wright vs. Langley), radio (Marconi vs. Tesla), fotografi (Daguerre vs. Talbot), telegraf (Morse vs. Cooke) |
