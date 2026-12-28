// The last step of recording an LT TV episode for our own talking faces: one sound file with
// everyone in it, and the timing of every letter so the lips can follow. lt-tv-audio.mjs calls
// this; the set plays both files from one clock (src/lib/ltTv/ownShow.js).

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parseEnv } from "node:util";
import { estimateAlignment } from "../src/lib/talkingFace/cues.mjs";

const PUBLIC_DIR = "public/voice/lt-tv";
const TARGET_LEVEL = 0.12; // how loud speech is on average, of 1; about -18 dB
const PEAK = 0.89;
const OVER_PEAK = 2.8; // a voice may be raised this far past its loudest moment, which is then held down

const round = (n) => Number(n.toFixed(3));

// A line's letter timing, moved to where the trimmed recording starts. Acting notes such as
// [laughs] are kept as spaces: they aren't words, so the lips stay shut for them.
export function lineLetters(alignment, trimmedSeconds, seconds) {
  if (!alignment?.characters?.length) return null;
  let note = false;
  const at = (t) => round(Math.min(seconds, Math.max(0, t - trimmedSeconds)));
  return {
    characters: alignment.characters.map((letter) => {
      if (letter === "[") note = true;
      const shown = note ? " " : letter;
      if (letter === "]") note = false;
      return shown;
    }).join(""),
    starts: alignment.character_start_times_seconds.map(at),
    ends: alignment.character_end_times_seconds.map(at),
  };
}

// For a line recorded before letter timing was kept: a guess, stretched to the line's length.
export function guessedLetters(text, seconds) {
  const plain = text.replace(/\[[^\]]*\]/g, "").trim();
  const guess = estimateAlignment(plain);
  const scale = seconds / guess.character_end_times_seconds.at(-1);
  return {
    characters: plain,
    starts: guess.character_start_times_seconds.map((t) => round(t * scale)),
    ends: guess.character_end_times_seconds.map((t) => round(t * scale)),
  };
}

const samplesOf = (pcm) => new Int16Array(pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + pcm.length));

// Laughs, sighs and the like, which scripts ask for with a note such as [chuckles]. They have no
// letters for the lips to follow, so this gives how open the mouth is, 25 times a second, from how
// loud they are: [seconds into the line, 0 to 1]. `samples` is the line's own sound.
const STEP = 0.04;
export function soundsBetweenWords({ characters, starts, ends }, samples, sampleRate) {
  const size = Math.round(sampleRate * STEP);
  const loudness = (from) => {
    let sum = 0;
    for (let i = from; i < from + size; i += 1) sum += ((samples[i] ?? 0) / 32768) ** 2;
    return Math.sqrt(sum / size);
  };
  const sounds = [];
  // A note was kept as spaces, so it is a long run of them (see lineLetters).
  for (const { index, 0: note } of characters.matchAll(/ {6,}/g)) {
    if (!characters.slice(0, index).trim()) continue; // before the first word: how to say it
    const from = starts[index];
    const to = ends[index + note.length - 1];
    if (to - from < 0.25) continue; // about how to speak, not a sound
    const steps = [];
    for (let t = from; t <= to; t += STEP) steps.push(loudness(Math.round(t * sampleRate)));
    const most = Math.max(...steps);
    if (most < 0.02) continue; // silent after all
    steps.forEach((_, i) => {
      // The mouth opens a little before each burst and closes slowly, as it does in a laugh.
      let open = 0;
      for (let k = -4; k <= 2; k += 1) {
        const fade = k > 0 ? 1 - k * 0.3 : 1 + k * 0.18;
        open = Math.max(open, ((steps[i + k] ?? 0) / most) * fade);
      }
      sounds.push([round(from + i * STEP), Number(open.toFixed(2))]);
    });
  }
  return sounds;
}

// The timing file's lines with those sounds added. `wav` is the whole show, `texts` each line as written.
export async function withSounds(lines, wav, texts) {
  const file = await readFile(wav);
  const rate = file.readUInt32LE(24);
  const data = file.indexOf("data", 36, "latin1") + 8;
  return lines.map(({ sounds: _, laughs: __, ...line }) => {
    if (!line.characters) return line;
    const samples = samplesOf(file.subarray(data + 2 * Math.round(line.start * rate), data + 2 * Math.round(line.end * rate)));
    const sounds = soundsBetweenWords(line, samples, rate);
    if (!sounds.length) return line;
    return { ...line, sounds, laughs: /\[[^\]]*(laugh|chuckl|giggl|snicker)/i.test(texts?.get(line.n) ?? "") };
  });
}

// How much to turn each speaker up or down so they are equally loud.
export function speakerGains(units, audio, sampleRate) {
  const heard = {};
  const size = Math.round(sampleRate * 0.05);
  for (const unit of units) {
    const samples = samplesOf(audio.get(unit.n));
    const total = (heard[unit.actor] ??= { sum: 0, count: 0, peak: 0 });
    for (let from = 0; from + size <= samples.length; from += size) {
      let sum = 0;
      for (let i = from; i < from + size; i += 1) {
        const v = samples[i] / 32768;
        sum += v * v;
        total.peak = Math.max(total.peak, Math.abs(v));
      }
      if (Math.sqrt(sum / size) < 0.01) continue; // a pause
      total.sum += sum;
      total.count += size;
    }
  }
  return Object.fromEntries(Object.entries(heard).map(([actor, { sum, count, peak }]) => [
    actor,
    count ? Math.min(TARGET_LEVEL / Math.sqrt(sum / count), (OVER_PEAK * PEAK) / peak) : 1,
  ]));
}

// Turns a line up or down. Moments that would be too loud are eased under the limit: down over the
// few milliseconds before them, and back up over a tenth of a second.
export function turnUp(pcm, gain, sampleRate) {
  const samples = samplesOf(pcm);
  const ahead = Math.round(sampleRate * 0.004);
  const recover = 1 - Math.exp(-1 / (sampleRate * 0.1));
  const hold = Float32Array.from(samples, (v) => Math.min(1, (PEAK * 32768) / Math.max(1, Math.abs(v * gain))));
  for (let i = hold.length - 2; i >= 0; i -= 1) hold[i] = Math.min(hold[i], hold[i + 1] + 1 / ahead);
  for (let i = 1; i < hold.length; i += 1) hold[i] = Math.min(hold[i], hold[i - 1] + (1 - hold[i - 1]) * recover);
  for (let i = 0; i < samples.length; i += 1) samples[i] = Math.round(samples[i] * gain * hold[i]);
  return Buffer.from(samples.buffer);
}

// ffmpeg if it is installed; otherwise the converter every Mac has.
function compress(wav, out) {
  const tries = [
    ["ffmpeg", ["-y", "-loglevel", "error", "-i", wav, "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", out]],
    ["afconvert", ["-f", "m4af", "-d", "aac", "-b", "96000", wav, out]],
  ];
  for (const [command, args] of tries) {
    const done = spawnSync(command, args, { encoding: "utf8" });
    if (done.error?.code === "ENOENT") continue;
    if (done.status === 0) return;
    throw new Error(`${command} could not make the sound file: ${done.stderr || done.error}`);
  }
  throw new Error("Making the sound file needs ffmpeg, or a Mac's own afconvert.");
}

// Writes public/voice/lt-tv/<id>/show.m4a and timing.json. Returns what the record keeps.
export async function publishShow({ id, wav, layout, letters, texts }) {
  const dir = resolve(PUBLIC_DIR, id);
  await mkdir(dir, { recursive: true });
  const out = join(dir, "show.m4a");
  compress(wav, out);
  const timing = {
    seconds: layout.durationSeconds,
    lines: await withSounds(layout.lines.map(({ n, actor, start, end }) => ({ n, actor, start, end, ...letters.get(n) })), wav, texts),
  };
  const text = JSON.stringify(timing);
  await writeFile(join(dir, "timing.json"), text);
  // Changes when the recording does, so a browser never plays an old one.
  const version = createHash("sha256").update(await readFile(out)).update(text).digest("hex").slice(0, 8);
  return { audio: `/voice/lt-tv/${id}/show.m4a?v=${version}`, timing: `/voice/lt-tv/${id}/timing.json?v=${version}` };
}

export async function elevenLabsKey() {
  if (process.env.ELEVENLABS_API_KEY) return process.env.ELEVENLABS_API_KEY;
  for (const file of [".env.local", ".env"]) {
    const key = parseEnv(await readFile(file, "utf8").catch(() => "")).ELEVENLABS_API_KEY;
    if (key) return key;
  }
  return null;
}
