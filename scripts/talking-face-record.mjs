// Records the /hailmary vendors' and the /trade desk's lines in their own ElevenLabs voices, with lip timing.
//
//   node scripts/talking-face-record.mjs                  record what is missing or changed
//   node scripts/talking-face-record.mjs --dry-run        list it, spend nothing
//   node scripts/talking-face-record.mjs --vendor tacos   just one vendor
//   node scripts/talking-face-record.mjs --redo <name>    record one line again, for another take
//
// Writes public/voice/<vendor>/<name>.mp3, and index.json with the timing of every line.
// The key is read from .env.local or .env and is never printed or saved.

import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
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
  return { audio: Buffer.from(audio, "base64"), alignment };
}

const { VENDOR_SITEPAL_CONFIG } = await import("../src/lib/vendorSitePal.js");
const { TRADE_SPEAKERS } = await import("../src/lib/tradeLines.js");
const SPEAKERS = { ...VENDOR_SITEPAL_CONFIG, ...TRADE_SPEAKERS };
const linesOf = ({ greetings, sermons, lines }) => [...Object.values(greetings ?? {}).flat(), ...(sermons ?? []), ...(lines ?? [])];
const speakers = Object.keys(SPEAKERS).filter((id) => linesOf(SPEAKERS[id]).length);
if (options.vendor && !speakers.includes(options.vendor)) stop(`--vendor can be: ${speakers.join(", ")}.`);

const jobs = [];
for (const vendor of options.vendor ? [options.vendor] : speakers) {
  const config = SPEAKERS[vendor];
  const voice = config.voice.voice;
  const settings = config.settings ?? SETTINGS;
  const folder = path.join(ROOT, "public", "voice", vendor);
  const indexFile = path.join(folder, "index.json");
  const index = existsSync(indexFile) ? JSON.parse(await readFile(indexFile, "utf8")) : {};
  const markOf = (text) => createHash("sha256").update(JSON.stringify([
    spoken(text), voice, config.model ?? MODEL, config.model ? config.accent : settings,
  ])).digest("hex").slice(0, 12);
  const lines = linesOf(config);
  const todo = lines.filter(({ audio, text }) =>
    options.redo
      ? audio === options.redo
      : index[audio]?.mark !== markOf(text) || !existsSync(path.join(folder, `${audio}.mp3`)),
  );
  if (todo.length || !options.redo) console.log(`${vendor}: ${todo.length} of ${lines.length} lines to record.`);
  jobs.push({ noTiming: config.noTiming, how: { voice, settings, model: config.model, accent: config.accent }, folder, indexFile, index, markOf, todo });
}
const all = jobs.flatMap(({ todo }) => todo);
if (options.redo && !all.length) stop(`No line called "${options.redo}".`);
console.log(`Total: ${all.length} lines, ${all.reduce((sum, { text }) => sum + text.length, 0)} characters.`);

if (options["dry-run"]) {
  for (const { audio, text } of all) console.log(`  ${audio}  ${spoken(text)}`);
} else if (all.length) {
  const key = await findKey();
  if (!key) stop("ELEVENLABS_API_KEY isn't in .env.local or .env.");
  for (const { noTiming, how, folder, indexFile, index, markOf, todo } of jobs) {
    if (todo.length) await mkdir(folder, { recursive: true });
    for (const { audio: name, text } of todo) {
      let take;
      try {
        take = await record(key, how, spoken(text));
      } catch (error) {
        stop(`Stopped at ${name}. ${error.message}\nFinished lines are saved; run this again to carry on.`);
      }
      const { characters, character_start_times_seconds: starts, character_end_times_seconds: ends } = take.alignment;
      await writeFile(path.join(folder, `${name}.mp3`), take.audio);
      index[name] = { text, mark: markOf(text), take: Date.now(), ...(noTiming ? {} : { characters, starts, ends }) };
      // Saved after every line, so stopping halfway loses nothing that was paid for.
      await writeFile(indexFile, JSON.stringify(index));
      console.log(`  recorded ${name}`);
    }
  }
  console.log("Done. Refresh the page to hear them.");
}
