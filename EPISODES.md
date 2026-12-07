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
