// Records the /hailmary vendors' and the /trade desk's lines in their own ElevenLabs voices, with lip timing.
//
//   node scripts/talking-face-record.mjs                  record what is missing or changed
//   node scripts/talking-face-record.mjs --dry-run        list it, spend nothing
//   node scripts/talking-face-record.mjs --vendor tacos   just one vendor
//   node scripts/talking-face-record.mjs --redo <name>    record one line again, for another take
//   node scripts/talking-face-record.mjs --timing --vendor pitchbot1
//                                                         get lip timing for lines already recorded, and record nothing
//
// Writes public/voice/<vendor>/<name>.mp3, and index.json with the timing of every line. (A speaker with
// `timingFile` has so many lines that each one's timing is in <name>.json instead.)
// The key is read from .env.local or .env and is never printed or saved.

import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, parseEnv } from "node:util";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MODEL = "eleven_multilingual_v2";
const FORMAT = "mp3_44100_128";
// The settings SitePal used, so they sound like themselves.
const SETTINGS = { stability: 0.5, similarity_boost: 0.5, style: 0, use_speaker_boost: true };

// How names are said. The words on screen stay as written. The live voice does the same (toSpeech in
// api/counsel-voice/route.js), so change both together.
const spoken = (text) => text.replace(/\$?\bRL[-\s]?80\b/gi, "R-Lady").replace(/\bGR[-\s]?80\b/g, "Grady");

const { values: options } = parseArgs({
  options: {
    vendor: { type: "string" },
    redo: { type: "string" },
    timing: { type: "boolean", default: false },
    "dry-run": { type: "boolean", default: false },
  },
});

const stop = (message) => {
  console.error(message);
  process.exit(1);
};

async function findKey() {
  if (process.env.ELEVENLABS_API_KEY) return process.env.ELEVENLABS_API_KEY;
  for (const file of [".env.local", ".env"]) {
    const text = await readFile(path.join(ROOT, file), "utf8").catch(() => "");
    const key = parseEnv(text).ELEVENLABS_API_KEY;
    if (key) return key;
  }
  return null;
}

// A speaker can have a `model` of its own, and an `accent`: a direction in square brackets that
// eleven_v3 acts on. (The usual model would read it out.) It isn't one of his words, so it is
// taken back out of the timing.
// A line can also have directions of its own anywhere in it: see `say` in tourLines.js, where one
// "line" here is a whole stop of the tour.
async function record(key, { voice, settings, model, accent }, text) {
  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voice}/with-timestamps?output_format=${FORMAT}`,
    {
      method: "POST",
      headers: { "xi-api-key": key, "content-type": "application/json" },
      body: JSON.stringify({
        text: accent ? `${accent} ${text}` : text,
        model_id: model ?? MODEL,
        ...(model ? {} : { voice_settings: settings }),
      }),
      signal: AbortSignal.timeout(90_000),
    },
  );
  if (!response.ok) throw new Error(`ElevenLabs answered ${response.status}: ${(await response.text()).slice(0, 300)}`);
  const { audio_base64: audio, alignment } = await response.json();
  if (!audio || !alignment?.characters?.length) throw new Error("ElevenLabs sent no audio or no timing");
  if (accent) {
    const from = alignment.characters.indexOf("]") + 1;
    const words = alignment.characters.findIndex((letter, i) => i >= from && letter.trim());
    for (const key in alignment) if (Array.isArray(alignment[key])) alignment[key] = alignment[key].slice(Math.max(0, words));
  }
  return { audio: Buffer.from(audio, "base64"), alignment: model ? alignmentWithoutTags(alignment) : alignment };
}

// ElevenLabs listens to a recording and says when each letter is spoken. The recording isn't changed.
async function listen(key, file, text) {
  const form = new FormData();
  form.append("file", new Blob([await readFile(file)], { type: "audio/mpeg" }), path.basename(file));
  form.append("text", text);
  const response = await fetch("https://api.elevenlabs.io/v1/forced-alignment", {
    method: "POST",
    headers: { "xi-api-key": key },
    body: form,
    signal: AbortSignal.timeout(90_000),
  });
  if (!response.ok) {
    const said = (await response.text()).slice(0, 300);
    const hint = [401, 403].includes(response.status) ? "\nThis key may need Forced Alignment switched on, in ElevenLabs' API key settings." : "";
    throw new Error(`ElevenLabs answered ${response.status}: ${said}${hint}`);
  }
  const { characters } = await response.json();
  if (!characters?.length || !characters.every(({ start, end }) => Number.isFinite(start) && Number.isFinite(end))) {
    throw new Error("ElevenLabs sent no timing");
  }
  return { characters: characters.map((c) => c.text), starts: characters.map((c) => c.start), ends: characters.map((c) => c.end) };
}
const saveTiming = (folder, name, timing) => writeFile(path.join(folder, `${name}.json`), JSON.stringify(timing));

const { alignmentWithoutTags } = await import("../src/lib/talkingFace/cues.mjs");
const { VENDOR_SITEPAL_CONFIG } = await import("../src/lib/vendorSitePal.js");
const { TRADE_SPEAKERS } = await import("../src/lib/tradeLines.js");
const { TOUR_TAKES } = await import("../src/lib/tourLines.js");
// The /hub ride's tour guide is Connor, in the voice he has on /trade, on the model that takes direction.
const tour = { voice: TRADE_SPEAKERS.connor.voice, model: "eleven_v3", lines: TOUR_TAKES };
const SPEAKERS = { ...VENDOR_SITEPAL_CONFIG, ...TRADE_SPEAKERS, tour };
const linesOf = ({ greetings, sermons, lines }) => [...Object.values(greetings ?? {}).flat(), ...(sermons ?? []), ...(lines ?? [])];
const speakers = Object.keys(SPEAKERS).filter((id) => linesOf(SPEAKERS[id]).length);
if (options.vendor && !speakers.includes(options.vendor)) stop(`--vendor can be: ${speakers.join(", ")}.`);

if (options.timing && options.redo) stop("Use --timing or --redo, not both.");
if (options.timing) {
  await getTiming(speakers.filter((id) => SPEAKERS[id].timingFile && (!options.vendor || id === options.vendor)));
  process.exit(0);
}

const jobs = [];
for (const vendor of options.vendor ? [options.vendor] : speakers) {
  const config = SPEAKERS[vendor];
  const voice = config.voice.voice;
  const settings = config.settings ?? SETTINGS;
  const folder = path.join(ROOT, "public", "voice", vendor);
  const indexFile = path.join(folder, "index.json");
  const index = existsSync(indexFile) ? JSON.parse(await readFile(indexFile, "utf8")) : {};
  const markOf = ({ text, say }) => createHash("sha256").update(JSON.stringify([
    spoken(say ?? text), voice, config.model ?? MODEL, config.model ? config.accent : settings,
  ])).digest("hex").slice(0, 12);
  const lines = linesOf(config);
  const todo = lines.filter(({ audio, text, say }) =>
    options.redo
      ? audio === options.redo
      : index[audio]?.mark !== markOf({ text, say }) || !existsSync(path.join(folder, `${audio}.mp3`)),
  );
  if (todo.length || !options.redo) console.log(`${vendor}: ${todo.length} of ${lines.length} lines to record.`);
  jobs.push({ noTiming: config.noTiming, timingFile: config.timingFile, how: { voice, settings, model: config.model, accent: config.accent }, folder, indexFile, index, markOf, todo });
}
const all = jobs.flatMap(({ todo }) => todo);
if (options.redo && !all.length) stop(`No line called "${options.redo}".`);
console.log(`Total: ${all.length} lines, ${all.reduce((sum, { text, say }) => sum + (say ?? text).length, 0)} characters.`);

if (options["dry-run"]) {
  for (const { audio, text, say } of all) console.log(`  ${audio}  ${spoken(say ?? text)}`);
} else if (all.length) {
  const key = await findKey();
  if (!key) stop("ELEVENLABS_API_KEY isn't in .env.local or .env.");
  for (const { noTiming, timingFile, how, folder, indexFile, index, markOf, todo } of jobs) {
    if (todo.length) await mkdir(folder, { recursive: true });
    for (const { audio: name, text, say } of todo) {
      let take;
      try {
        take = await record(key, how, spoken(say ?? text));
      } catch (error) {
        stop(`Stopped at ${name}. ${error.message}\nFinished lines are saved; run this again to carry on.`);
      }
      const { characters, character_start_times_seconds: starts, character_end_times_seconds: ends } = take.alignment;
      await writeFile(path.join(folder, `${name}.mp3`), take.audio);
      if (timingFile) await saveTiming(folder, name, { characters, starts, ends });
      const when = Date.now();
      index[name] = { text, mark: markOf({ text, say }), take: when, ...(timingFile ? { timed: when } : noTiming ? {} : { characters, starts, ends }) };
      // Saved after every line, so stopping halfway loses nothing that was paid for.
      await writeFile(indexFile, JSON.stringify(index));
      console.log(`  recorded ${name}`);
    }
  }
  console.log("Done. Refresh the page to hear them.");
}

async function getTiming(vendors) {
  if (!vendors.length) stop("That speaker doesn't keep its timing this way.");
  const todo = [];
  for (const vendor of vendors) {
    const folder = path.join(ROOT, "public", "voice", vendor);
    const indexFile = path.join(folder, "index.json");
    const index = existsSync(indexFile) ? JSON.parse(await readFile(indexFile, "utf8")) : {};
    for (const { audio: name, text } of linesOf(SPEAKERS[vendor])) {
      const file = path.join(folder, `${name}.mp3`);
      const saved = index[name];
      if (saved?.text !== text || !existsSync(file)) continue; // Not recorded.
      if (saved.timed === saved.take && existsSync(path.join(folder, `${name}.json`))) continue;
      todo.push({ folder, indexFile, index, name, text, file });
    }
  }
  // 128 kilobits a second, as in FORMAT.
  const bytes = (await Promise.all(todo.map(({ file }) => stat(file)))).reduce((sum, { size }) => sum + size, 0);
  console.log(`${todo.length} recordings need timing: ${(bytes / 16000 / 60).toFixed(1)} minutes of sound.`);
  if (options["dry-run"] || !todo.length) return;
  const key = await findKey();
  if (!key) stop("ELEVENLABS_API_KEY isn't in .env.local or .env.");
  for (const [i, { folder, indexFile, index, name, text, file }] of todo.entries()) {
    try {
      await saveTiming(folder, name, await listen(key, file, spoken(text)));
    } catch (error) {
      stop(`Stopped at ${name}. ${error.message}\nFinished lines are saved; run this again to carry on.`);
    }
    index[name].timed = index[name].take;
    await writeFile(indexFile, JSON.stringify(index));
    console.log(`  ${i + 1} of ${todo.length}  ${name}`);
  }
  console.log("Done. Refresh the page to see it.");
}
