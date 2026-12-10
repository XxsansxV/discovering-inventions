# Episode Queue & Music Rotation Log

Shared handoff ledger so teammates (and their agents) never animate the same episode or repeat the same background music track back-to-back.

- **Statuses:** `scripted` → `voiced` → `qa` → `rendered` → `posted`
- **Music rotation rule:** Never use the same `public/music/*.mp3` track on two consecutive videos.
  - Curious: `curious-01.mp3`, `curious-02.mp3`, `curious-03.mp3`
  - Tension: `tension-01.mp3`, `tension-02.mp3`, `tension-03.mp3`
  - Warm: `warm-01.mp3`, `warm-02.mp3`, `warm-03.mp3`
- **Local-only files (not in Git):** `voice.wav` and rendered `out/*.mp4` stay local on the machine producing the render (share raw WAVs / finished MP4s via your team's Drive/chat when handing off).

| Episode ID | Lang | Title | Music Track | Owner | Status | Notes |
| :--- | :---: | :--- | :--- | :---: | :---: | :--- |
| `d01-v01-wheel` | `en` | What if the wheel wasn't invented for transportation? | `curious-01.mp3` | — | `rendered` | Legacy English reference & regression fixture |
| `d01-v02-roda` | `id` | Bayangkan hidup tanpa roda | `curious-02.mp3` | — | `rendered` | First Indonesian episode |
| `d01-v03-zipper` | `id` | Kenapa benda sekecil ini butuh puluhan tahun untuk sempurna? | `curious-03.mp3` | — | `rendered` | Uses zipper, claspLocker, buttonBoot, jacket, patentDoc props |
| `d02-v01-gunting` | `id` | Gunting: Kenapa Dua Bilah Lebih Hebat? | `curious-01.mp3` | — | `rendered` | Uses scissors & springScissors props; review voice-vs-script mismatches (draft s6 absent in voice, 3 Whisper small typos) |
| `d03-v01-paperclip` | `id` | Klip Kertas: Penemuan Kecil, Solusi Besar | `curious-02.mp3` | — | `rendered` | Adds paperClip prop; voice differs from original draft, so narration/text/callouts rewritten to match the recording (user-approved); voice peaks at 0 dBFS (not fixed) |
| `d02-v02-sikatgigi` | `id` | Sikat Gigi: Dari Ranting hingga Nylon | `curious-03.mp3` | — | `rendered` | Adds toothbrush prop; normalized voice (-18.3 to -14.1 LUFS); draft s10 absent in voiceover; review 2 Whisper mismatches ("selera" vs "sudah ada", "ke-15" vs "kelima belas") |
| `d04-v01-peniti` | `id` | Peniti: Utang yang Melahirkan Penemuan | `curious-01.mp3` | — | `rendered` | Adds safetyPin prop & 1849 US Patent 6,281 drawing; voice peaks near clipping (-0.1 dBFS, not modified); 1 Whisper numeric diff ("400" vs "empat ratus") |
| `d05-v02-microwave` | `id` | Microwave: Dari Radar ke Dapur | `curious-02.mp3` | — | `rendered` | Adds microwave & magnetron props; voice peaks near clipping (0.0 dBFS, not modified); review 3 Whisper mismatches ("Insignor" vs "insinyur", "Raythe Range," vs "Radarange,", "dibekercil." vs "diperkecil.") |
| `d07-v01-penisilin` | `id` | Penisilin: Jamur yang Mengubah Dunia Kedokteran | `curious-03.mp3` | — | `rendered` | Adds petriDish, fungus, bacteria, pillBottle props; normalized voice (-19.0 to -16.3 LUFS); review 3 Whisper mismatches ("penuhan" vs "penemuan", "demam produksinya" vs "dan memproduksinya", "Fleury," vs "Florey,") |
| `d09-v01-postit` | `id` | Post-it: Catatan yang Lengket Karena Kesalahan | `curious-01.mp3` | — | `rendered` | Uses stickyNote, questionMark, gear, book, crate props; voice -16.6 LUFS peaks near clipping (0.1 dBFS, not modified); 1 ASR typo aligned ("Frye" -> "Fry", 103/103 match) |
| `d09-v02-Velcro` | `id` | Velcro: Terinspirasi dari Biji yang Menempel | `curious-02.mp3` | — | `rendered` | Adds burdockBurr, fabricLoop, hookLoopFastener props; voice -17.5 LUFS (0 warnings); 5 ASR typos aligned (95/95 match) |
| `d10-v01-keripikkentang` | `id` | Keripik Kentang: Lahir dari Komplain Pelanggan? | `curious-03.mp3` | opencode-agent | `rendered` | Adds potato, potatoChip, knife props; 14-scene draft timed from DTW captions; 4 ASR typos aligned (94/94 match); voice -16.9 LUFS, peaks 0.0 dBFS (flagged) |
| `d05-v01-kancing` | `id` | Kancing: Benda Kecil yang Mengubah Dunia Pakaian | `curious-01.mp3` | — | `rendered` | Adds button prop; s2 split (>5 s); voice -17.7 LUFS; 2 ASR typos aligned + captions fixed ("satupun" -> "satu pun", "sebelum asahi" -> "sebelum Masehi"); voice says "2000 sebelum Masehi" vs script "dua ribu SM" (same meaning) |
| `d11-v01-payung` | `id` | Payung: Penemuan yang Melawan Hujan | `curious-02.mp3` | — | `rendered` | Adds umbrella prop; draft pose "open" -> point; voice -17.7 LUFS, peaks 0.0 dBFS (flagged); 1 ASR typo aligned (84/84 match) |
| `d11-v02-garpu` | `id` | Garpu: Alat Makan yang Pernah Dianggap Aneh | `curious-03.mp3` | — | `rendered` | Adds fork prop; voice -17.8 LUFS (0 warnings); 2 ASR typos aligned (90/90 match) |
| `d12-v01-sepeda` | `id` | Sepeda: Dari Mesin Berjalan Menjadi Kendaraan Populer | `curious-01.mp3` | — | `rendered` | Adds bicycle, draisine props; s11 yearStamp 1885 -> 1880 (facts say 1880-an); 5 ASR typos aligned + 5 proper-noun caption fixes (Drais, Laufmaschine, velocipede, dijuluki, boneshaker); voice -16.9 LUFS, peaks 0.0 dBFS (flagged) |
| `d12-v02-pesawatterbang` | `id` | Pesawat Terbang: Mimpi Manusia Menaklukkan Langit | `curious-02.mp3` | — | `rendered` | Adds airplane, wrightFlyer props + 1903 Daniels first-flight photo (PD, LOC); draft pose "determined" -> point; 2 ASR typos aligned (91/91 match); voice -17.4 LUFS, peaks 0.0 dBFS (flagged) |
| `d12-v03-rempengamanlift` | `id` | Rem Pengaman Lift: Penemuan yang Membuat Lift Lebih Aman | `tension-01.mp3` | — | `rendered` | Adds elevatorPlatform, safetyBrake props; s4/s5 yearStamp 1852 -> 1850 (facts say "1850-an"); Otis 1854 image dropped (signed modern painting, PD status unclear); voice says "tersebut" vs script "itu" (s5, captions keep voice); 1 ASR typo aligned; voice -17.7 LUFS, peaks -0.1 dBFS (flagged) |
