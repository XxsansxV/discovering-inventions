/**
 * Shared audio discovery & lossless-to-WAV conversion helper for voiceovers.
 * Allows humans/teammates to drop any common audio file (e.g. voice.m4a,
 * WhatsApp .opus, .ogg, .mp3, .aac, .flac, .webm, or any differently named .wav)
 * into `public/videos/<video-id>/` and automatically produces canonical `voice.wav`
 * (48 kHz 16-bit PCM, untouched pitch & timing, original file preserved).
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

export const AUDIO_EXTENSIONS = new Set([
  ".wav",
  ".m4a",
  ".opus",
  ".ogg",
  ".oga",
  ".mp3",
  ".aac",
  ".flac",
  ".webm",
  ".wma",
]);

const IGNORED_AUDIO_PATTERNS = [
  /^voice\.wav$/i,
  /\.raw\.wav$/i,
  /\.norm\.wav$/i,
  /\.converting\.wav$/i,
];

/** List non-canonical audio files directly inside `videoDir`. */
export function findAudioCandidates(videoDir) {
  if (!fs.existsSync(videoDir)) return [];
  const entries = fs.readdirSync(videoDir, { withFileTypes: true });
  return entries
    .filter((e) => e.isFile())
    .map((e) => e.name)
    .filter((name) => {
      const ext = path.extname(name).toLowerCase();
      if (!AUDIO_EXTENSIONS.has(ext)) return false;
      return !IGNORED_AUDIO_PATTERNS.some((re) => re.test(name));
    })
    .sort();
}

/** True if `videoDir` contains `voice.wav` or any convertible audio file. */
export function hasAnyAudioFile(videoDir) {
  if (!fs.existsSync(videoDir)) return false;
  if (fs.existsSync(path.join(videoDir, "voice.wav"))) return true;
  return findAudioCandidates(videoDir).length > 0;
}

/** Convert any ffmpeg-supported audio file to canonical 48 kHz 16-bit stereo PCM WAV. */
export function convertToVoiceWav(srcPath, destWavPath) {
  const tmpOut = `${destWavPath}.converting.wav`;
  try {
    execFileSync(
      "ffmpeg",
      ["-y", "-i", srcPath, "-vn", "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", tmpOut],
      { stdio: "pipe" },
    );
    fs.renameSync(tmpOut, destWavPath);
  } catch (err) {
    if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut);
    throw new Error(
      `Failed to convert "${path.basename(srcPath)}" to voice.wav via ffmpeg: ${err.message}`,
    );
  }
}

/**
 * Ensure canonical `voice.wav` exists in `videoDir`.
 * - If `voice.wav` (or explicit `targetFile`) exists as `.wav`, returns it untouched.
 * - If `voice.wav` is missing and exactly one other audio file exists in `videoDir`,
 *   converts it to `voice.wav` (leaving the original untouched).
 * - If multiple candidate audio files exist, throws a clear disambiguation error.
 */
export function ensureVoiceWav(videoDir, targetFile = "voice.wav") {
  const targetPath = path.isAbsolute(targetFile) ? targetFile : path.join(videoDir, targetFile);
  const canonicalWav = path.join(videoDir, "voice.wav");

  if (fs.existsSync(targetPath)) {
    if (path.extname(targetPath).toLowerCase() === ".wav") {
      return { voicePath: targetPath, convertedFrom: null, missing: false };
    }
    // Explicit non-WAV voiceFile in script.json -> ensure canonical voice.wav exists
    if (!fs.existsSync(canonicalWav)) {
      convertToVoiceWav(targetPath, canonicalWav);
      return { voicePath: canonicalWav, convertedFrom: path.basename(targetPath), missing: false };
    }
    return { voicePath: canonicalWav, convertedFrom: null, missing: false };
  }

  // Target voice.wav doesn't exist yet -> auto-discover a single non-WAV/renamed audio file
  const candidates = findAudioCandidates(videoDir);
  if (candidates.length === 0) {
    return { voicePath: targetPath, convertedFrom: null, missing: true };
  }
  if (candidates.length > 1) {
    throw new Error(
      `Multiple audio files found in ${videoDir} (${candidates.join(", ")}) and no voice.wav exists. Keep only the intended voiceover file or convert it to voice.wav manually.`,
    );
  }

  const srcName = candidates[0];
  const srcPath = path.join(videoDir, srcName);
  convertToVoiceWav(srcPath, canonicalWav);
  return { voicePath: canonicalWav, convertedFrom: srcName, missing: false };
}
