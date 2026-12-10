/**
 * Voice loudness policy (REFACTOR_NOTES W17), the one rule in one place:
 *
 *   Every render mixes the voice through 80 Hz high-pass → gain to −14 LUFS (closed loop) →
 *   4x-oversampled limiter with a −1.5 dBTP ceiling. The raw voice.wav is never rewritten; the processed copy is a
 *   derived, gitignored cache at public/videos/<id>/.cache/voice.mix.wav, rebuilt whenever
 *   voice.wav changes.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";

export const TARGET_LUFS = -14;
export const TARGET_TP = -1.5;
export const MIX_DIR = ".cache";
export const MIX_FILE = "voice.mix.wav";

/** Integrated loudness, true peak and long-silence count of an audio file (null when ffmpeg is missing). */
export function measureVoice(file) {
  const run = spawnSync(
    "ffmpeg",
    ["-hide_banner", "-i", file, "-af", "ebur128=peak=true,silencedetect=noise=-40dB:d=1.5", "-f", "null", "-"],
    { encoding: "utf8" },
  );
  if (run.error) return null;
  const log = run.stderr || "";
  const last = (re) => {
    const m = [...log.matchAll(re)];
    return m.length ? parseFloat(m[m.length - 1][1]) : null;
  };
  return {
    lufs: last(/I:\s*(-?\d+(?:\.\d+)?)\s*LUFS/g),
    truePeak: last(/Peak:\s*(-?\d+(?:\.\d+)?)\s*dBFS/g),
    longSilences: [...log.matchAll(/silence_duration:\s*(\d+(?:\.\d+)?)/g)].length,
  };
}

/**
 * Build (or reuse) the render mix for a voice file. Returns the mix path, whether it was rebuilt,
 * and the measured loudness of the result.
 */
export function ensureVoiceMix(voicePath) {
  const dir = path.join(path.dirname(voicePath), MIX_DIR);
  const mixPath = path.join(dir, MIX_FILE);
  const fresh = fs.existsSync(mixPath) && fs.statSync(mixPath).mtimeMs >= fs.statSync(voicePath).mtimeMs;
  if (!fresh) {
    fs.mkdirSync(dir, { recursive: true });
    // Closed loop: gain → 4x-oversampled limiter (so the ceiling holds between samples) → measure,
    // then correct the gain for what the limiter took away. Converges in 2–3 passes.
    const raw = measureVoice(voicePath);
    if (!raw || raw.lufs === null) throw new Error("ffmpeg is required for the voice mix (W17)");
    const ceiling = Math.pow(10, TARGET_TP / 20).toFixed(4);
    const tmp = `${mixPath}.tmp.wav`;
    let gainDb = TARGET_LUFS - raw.lufs;
    for (let pass = 0; pass < 4; pass++) {
      const chain =
        `highpass=f=80,volume=${gainDb.toFixed(2)}dB,aresample=192000,` +
        `alimiter=limit=${ceiling}:attack=2:release=80:level=disabled,aresample=48000`;
      execFileSync("ffmpeg", ["-y", "-hide_banner", "-i", voicePath, "-af", chain, "-c:a", "pcm_s16le", tmp], { stdio: "pipe" });
      const got = measureVoice(tmp);
      const miss = TARGET_LUFS - (got?.lufs ?? TARGET_LUFS);
      if (Math.abs(miss) <= 0.3) break;
      gainDb += miss;
    }
    fs.renameSync(tmp, mixPath);
  }
  return { mixPath, rebuilt: !fresh, measured: measureVoice(mixPath) };
}

/** Public-relative path of the mix, for script.voiceFile at render time. */
export const mixPublicPath = (scriptId) => `videos/${scriptId}/${MIX_DIR}/${MIX_FILE}`;
