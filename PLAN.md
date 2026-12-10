# Month-One Plan: "Human Inventions" Short-Form Channel (Bahasa Indonesia)

Goal for month one: **build a loyal Indonesian audience**, not monetize yet. Everything below serves retention, clarity, and sustainable weekly output.

## 1. Assumptions (change any of these and the plan adjusts)

- **Language:** Indonesian, for a general Indonesian audience: narration, captions, on-screen text and platform captions in natural Bahasa Indonesia.
- **Upload cadence:** **5 uploads per week** (~20 videos in Month 1, e.g. Mon–Fri, 1 video/day on weekdays).
- **Format:** vertical 9:16, **35–50 seconds** per video (**85–105 spoken words**, about 2.2 words/s).
- **Platforms:** same clean master goes natively to TikTok, Instagram Reels, and YouTube Shorts (one account per platform, same handle everywhere).
- **Production setup:** two people plus AI agents, one shared Git repo. How a video is made: [PRODUCTION_GUIDE.md](./PRODUCTION_GUIDE.md); what it must look like: [AGENTS.md](./AGENTS.md).
- **Characters:** stickmen for everyone, with the amber-glasses host in every video and distinct silhouettes for historical figures. No object-only motion graphics.

## 2. Cadence & Variety (5 Uploads / Week)

Posting **5 videos/week** (~20/month) gives enough volume to test hooks and themes rapidly while keeping craft high and burnout low:

- **Consistency beats spam:** aim for a steady weekday rhythm (e.g., Mon–Fri) instead of dumping multiple uploads back-to-back where videos cannibalize each other.
- **Post in Indonesian peak windows (WIB):** test lunch (`12:00–13:00 WIB`) and evening (`18:30–21:00 WIB`) slots during Weeks 1–2, then lock into the best-performing window in Weeks 3–4.
- **Make every video visibly distinct:** vary the hook angle, visual gag (max 1 per video), era background, framing, and music (the tools rotate the nine tracks so no two consecutive uploads share one). Never reuse the same script skeleton word-for-word.

## 3. Video Structure (Every Video)

| Time | Beat | Notes |
|---|---|---|
| 0–3 s | **Hook** | A surprising question, counterintuitive claim, or visual shock. Starts mid-action. No intro, no logo. |
| 3–12 s | Setup | Who needed this, and what everyday problem did they face? |
| 12–30 s | Story | Failed attempts, the breakthrough, one funny character/prop reaction beat. |
| 30–42 s | Twist / impact | The surprising twist, or how it reshaped modern life. |
| Last 3 s | **Loop line** | Final sentence flows back into the hook and the last image matches the first, so viewers rewatch. |

Rules: a visual change at least every 3 seconds, burned-in word-by-word captions, at most one visual gag per video, and a year stamp whenever the story is historical.

## 4. Script Prompt (Bahasa Indonesia)

Use the canonical ChatGPT scriptwriting prompt in **[CHATGPT_PROMPT.md](./CHATGPT_PROMPT.md)** (paste it into a new ChatGPT chat or Project and request one video per message).

**Fact-check rule:** AI models misattribute inventions and repeat popular myths. Verify every `VERIFY`-flagged fact — plus all names, dates, and numbers — against a second reliable source before recording. Wrong facts are the fastest way to lose credibility (and get called out in comments).

## 5. Weekly Rhythm (5 Videos/Week, Two People)

1. **Plan (once or twice a week):** pick the week's five topics from Section 9, get the drafts from ChatGPT, fact-check them, and claim them (owner in `EPISODES.notes.json`).
2. **Record in a mini-batch (2–5 at once):** same room, same mic distance, for a consistent tone. Any audio format works.
3. **Produce:** the agent runs the pipeline in [PRODUCTION_GUIDE.md](./PRODUCTION_GUIDE.md) on a short branch: transcribe, convert, QA filmstrip, render.
4. **Review (~2 min/video):** watch each render at full speed on a phone (checklist below), then merge; CI re-checks everything.
5. **Post (Mon–Fri):** upload the clean master natively to TikTok, Reels and Shorts (no cross-platform watermarks), with a short Indonesian caption, 3–5 hashtags, and the credits from `<id>-credits.txt`.

**Viewer checklist:** the hook lands in 3 seconds; the story is clear without sound and with it; nothing hides under the platform UI; captions match the voice; the voice is clear over the music; facts match the verified list; it loops cleanly.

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

- **Copyright:** only images and music with verified commercial-reuse licences (public domain / CC0 first, CC BY with attribution), every one credited. Images with an unclear author or date get a human check before use.
- **Repetition flags:** vary hooks, era backgrounds, visual gags and music.
- **Consistency / buffer:** at 5/week across two teammates, keep a **3–5 video buffer** scripted/voiced ahead so travel, sick days, or busy weeks never break the schedule.
- **Audio consistency across mics:** every render normalises the voice to the same loudness, so episodes recorded on different days or mics sound alike on phone speakers.
- **Accuracy & Indonesian quality:** follow the fact-check rule and read the transcriber's caption report, so names and phrasing are never mangled on screen.

## 9. Month-One Launch Slate & Topic Backlog

### Month-One Launch Slate (20 Videos · 5/Week)

Which topics are made, and their status: [EPISODES.md](./EPISODES.md).

| Week | Theme | 5 Videos |
|---|---|---|
| **Week 1** | Benda sehari-hari | roda, resleting/zipper, klip kertas, peniti, kancing |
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
