# Month-One Plan: "Human Inventions" Short-Form Channel

Goal for month one: **gather an audience**, not monetize. Everything below serves that.

## 1. Assumptions (change any of these and the plan adjusts)

- Language: English, global general audience.
- Format: vertical 9:16, 1080x1920, 30fps, **35-50 seconds** per video (about 90-120 spoken words).
- Same video goes to TikTok, Instagram Reels and YouTube Shorts. One account per platform, same handle everywhere.
- Scripts: ChatGPT. Voice: you. Animation: OpenCode + Remotion. Music and images: found online, license-checked.
- Characters: stickmen (default) and flat vector characters. No object-only motion graphics.

## 2. Volume: what I recommend

You said 7-14 videos/day is feasible. That is 210-420 videos in 30 days, which is a lot of data to learn from, so I'd use it. Two cautions:

- **Start at 7/day, not 14.** Posting 14/day to one account on each platform can dilute performance (each video competes with your own) and platforms are increasingly strict about repetitive, mass-produced content. Scale to 10-14 only once the retention numbers hold at 7.
- **Make every video visibly different.** Different hook, different gag, different scene set, different music track. Same *look*, different *content*. Never reuse the same script skeleton word-for-word.

Spread the 7 posts across the day (roughly every 3 hours) instead of posting all at once. For the first 10 days, rotate the posting windows evenly. After that, shift more posts into the windows that earned the most views.

If you scale to 14/day, the "bonus 7" slot for each day is: "Myth or true?" and "What if X never existed?" videos on that day's theme. They reuse the same research, so they cost little extra.

## 3. Video structure (every video)

| Time | Beat | Notes |
|---|---|---|
| 0-3s | **Hook** | A question, a surprising claim, or a visual shock. Starts mid-action. No intro, no logo. |
| 3-12s | Setup | Who needed this, and what was the problem? |
| 12-30s | Story | Failed attempts, the breakthrough, one funny reaction beat. |
| 30-42s | Twist / impact | The surprising part, or how it changed the world. |
| Last 3s | **Loop line** | Final sentence flows back into the hook, so viewers rewatch. Optional tiny "next: ..." teaser. |

Rules: a visual change at least every 3 seconds, burned-in word-by-word captions, one visual gag per video, a year stamp when the story is historical.

## 4. ChatGPT script prompt (paste and fill the invention)

```
Write a 35-50 second voiceover script (90-120 words) about: [INVENTION].
Audience: general. Tone: serious and fact-driven, playful, with at most one light joke.
Structure: Hook (max 12 words, a surprising question or claim) -> setup -> problem ->
attempts/failures -> breakthrough -> twist or global impact -> a final line that loops
back to the hook.
Then output: (1) a numbered list of every factual claim (names, dates, places) so I can
verify them; (2) a scene breakdown with one line per scene: narration, what the stickman
does, what image or prop appears, and any year stamp. Do not invent quotes. If a popular
story about this invention is disputed, say so instead of presenting it as fact.
```

**Fact-check rule:** ChatGPT misattributes inventions and repeats myths. Check every dates/names list from step (1) against a second source before recording. Wrong facts are the fastest way to lose trust (and get corrected in the comments).

## 5. Daily workflow (built for batches)

1. **Evening before:** generate the next day's 7 scripts in one ChatGPT session, fact-check them.
2. **Morning:** record all 7 voiceovers in one sitting (same mic, same distance, same room, so they sound consistent). Export as WAV.
3. **Hand to the production agent:** one canonical folder per video in `public/videos/<video-id>/` (`script.json` + `voice.wav`). The agent transcribes with Whisper DTW (`timestampMs`), runs `npm run produce -- <video-id> --qa` to validate scripts/credits/loudness and inspect the single-image QA storyboard (with safe-zone overlays), then renders offline with `--render` via the generic `Video` composition (see [PRODUCTION_GUIDE.md](./PRODUCTION_GUIDE.md)).
4. **Review (about 2 min/video):** watch each render at full speed on your phone. Use the QC checklist below. Send fixes back as short notes.
5. **Post:** upload natively to each platform (no TikTok-watermarked exports on Reels/Shorts; the render should be the clean master). Write a short caption plus 3-5 relevant hashtags per platform.

**QC checklist:** hook lands in 3 seconds (bold staggered headline + underline + host reaction + hero prop); era-accurate backgrounds and varied `shot` framing; zero character shaking/tremor, feet planted via Foot-Lock Leg IK, and crafting `build` hands touching workstations via Arm IK; physical props grounded on `LAYOUT.groundY` at hero scale (never tiny floating clipart) and interactive scenes physically connected (ropes tethered to live hands & prop rings, carried items seated in hands); captions sit cleanly below character torsos and lock tightly to speech via Whisper DTW `timestampMs` (clearing cleanly during pauses, zero bleed across cuts); nothing sits in platform UI safe zones (bottom 20%, right 15%, top 10%); voice is clear (~-14 LUFS) over ducked rotating music and event-synced micro-SFX; facts match the verified list; image/music licenses logged; ends on the loop line.

## 6. Month timeline

- **Days 1-7, "Find the hooks":** 7 themes, 49 videos. Goal: learn which hook styles hold viewers. Log the first-3-seconds hold rate for every video.
- **Days 8-14, "Double down":** keep what worked. Rewrite hooks that underperformed. Start naming recurring series from the themes that overperform.
- **Days 15-21, "Make it a show":** audiences follow *series*. Put the winning themes under recurring names and consistent thumbnails/cover frames. Pin the best videos on each profile.
- **Days 22-30, "Lean into winners":** about 60% of videos go to proven formats, 40% to experiments. Days 29-30 are countdowns and audience-driven content to convert viewers into followers.

## 7. What to measure

Check daily (5 minutes), decide weekly. Rules of thumb, not guarantees:

- **Hold at 3 seconds** (viewed vs. swiped away): the hook's score. Aim for 70%+.
- **Average % watched / completion:** the story's score. Aim for 70%+ on 40-second videos. Above 100% means people loop it.
- **Shares and saves per 1,000 views:** best predictor of spread.
- **Follows per 1,000 views:** the actual goal this month.

**Weekly decisions (days 7, 14, 21):** top 20% of videos by watch time, what do they share (theme, hook style, music, length)? Make more of that. Bottom 20%, what do they share? Stop that.

## 8. Risks to manage

- **Copyright:** use only images and music with a license that allows reuse and monetization. Public-domain and CC0 first (Wikimedia Commons, Library of Congress, Smithsonian Open Access, Pixabay, YouTube Audio Library). The agent logs the source and license of every asset in `credits.json`.
- **Repetition flags:** vary scenes, gags, music and pacing (see section 2).
- **Burnout:** 7 voiceovers a day is real work. Plan a lighter day each week; a few videos can use pre-recorded batches.
- **Accuracy:** see the fact-check rule.

## 9. Day-by-day topics (7 per day, 210 total)

Each topic is one video. Days 27-28 deliberately take fresh angles on earlier inventions, so they're not repeats.

| Day | Theme | Videos |
|---|---|---|
| 1 | Everyday objects | wheel, zipper, paper clip, safety pin, button, scissors, toothbrush |
| 2 | Happy accidents | microwave, penicillin, Post-it notes, Velcro, potato chips, Teflon, artificial sweetener (saccharin) |
| 3 | Light & power | lightbulb, battery, electric generator, solar cell, Fresnel lens, electric motor, power grid |
| 4 | Writing & information | paper, printing press, pencil, ballpoint pen, typewriter, alphabet, the book (codex) |
| 5 | Time & measurement | sundial, water clock, mechanical clock, wristwatch, calendar, thermometer, metric system |
| 6 | Medicine | vaccine, stethoscope, X-ray, handwashing/antiseptics, anesthesia, insulin, defibrillator |
| 7 | Ideas people mocked | umbrella, fork, bicycle, telephone, airplane, elevator safety brake, parachute |
| 8 | On the road | steam locomotive, automobile, assembly line, traffic light, seat belt, airbag, pneumatic tire |
| 9 | The sea | sail, compass, marine chronometer, lighthouse, propeller, life jacket, sonar |
| 10 | Sky & space | hot air balloon, helicopter, jet engine, rocket, satellite, GPS, radar |
| 11 | Kitchen | canning, refrigerator, gas stove, pressure cooker, blender, dishwasher, can opener |
| 12 | Home comforts | flush toilet, plumbing, air conditioning, window glass, lock, soap, vacuum cleaner |
| 13 | Communication | telegraph, radio, television, mobile phone, email, Wi-Fi, fiber optics |
| 14 | Computing | abacus, Analytical Engine, transistor, integrated circuit, personal computer, computer mouse, World Wide Web |
| 15 | Safety | fire extinguisher, smoke detector, hard hat, bulletproof vest, safety glass, bike helmet, lightning rod |
| 16 | Farming & food | plow, irrigation, seed drill, cotton gin, tractor, synthetic fertilizer (Haber-Bosch), combine harvester |
| 17 | Music & entertainment | piano, phonograph, photography, motion picture camera, electric guitar, video games (Pong), headphones |
| 18 | Materials | glass, steel, concrete, plastic (Bakelite), vulcanized rubber, aluminum, nylon |
| 19 | Ancient genius | Antikythera mechanism, aqueduct, Archimedes screw, pulley, Roman arch, hypocaust, cuneiform |
| 20 | Toys & play | roller skates, skateboard, trampoline, frisbee, LEGO, yo-yo, Rubik's Cube |
| 21 | What we wear | eyeglasses, contact lenses, denim jeans, sewing machine, safety razor, sunscreen, sneakers |
| 22 | Money & trade | coins, paper money, credit card, ATM, barcode, cash register, QR code |
| 23 | Science tools | microscope, telescope, barometer, seismograph, periodic table, Geiger counter, laser |
| 24 | Modern marvels | LED, lithium-ion battery, touchscreen, 3D printer, drone, CRISPR, smartphone |
| 25 | Copying nature | bullet-train nose, shark-skin swimsuit, humpback-fin wind turbine, gecko tape, lotus-effect coatings, Eastgate Centre (termite-style cooling), Wright brothers' wing warping |
| 26 | Unlikely inventors | Hedy Lamarr's frequency hopping, windshield wiper, Kevlar, paper bag machine, Braille, popsicle, earmuffs |
| 27 | Inventions that backfired | leaded gasoline, CFCs, asbestos, DDT, Segway, Google Glass, Betamax |
| 28 | Invention races | telephone (Bell vs. Gray), lightbulb (Edison vs. Swan), AC vs. DC, Wright brothers vs. Langley, radio (Marconi vs. Tesla), photography (Daguerre vs. Talbot), telegraph (Morse vs. Cooke) |
| 29 | Countdowns | 7 ranked lists built from days 1-28: Top 7 happy accidents, most-mocked inventions, everyday items, medical breakthroughs, world-changers, biggest backfires, ancient inventions |
| 30 | Audience day | 3 viewer-requested topics from comments, "Guess the invention" quiz, "Which invention would you un-invent?" poll, best-of-the-month supercut, next-month preview |

Before day 1, shortlist 20 spare topics (e.g. dynamite, pasteurization, the stirrup, the screw, the chimney) so a bad batch can be swapped fast.
