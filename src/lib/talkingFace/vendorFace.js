// Our own voices and talking faces for the /hailmary vendors, in place of SitePal's.
// vendorSitePal.js calls this to speak; CommercialStrip.jsx calls it to draw.
//
// Every vendor speaks from the recordings in public/voice/<vendor>. The ones listed in CHARACTERS
// have a talking face too; the rest keep their painted one. SitePal's account went inactive in
// December 2026; if it comes back, /hailmary?face=sitepal shows the old ones for that visit.

import { captionAt, captionsFor, translatedCaptions } from "./captions.mjs";
import { carny } from "./characters/carny.js";
import { chapel } from "./characters/chapel.js";
import { crew } from "./characters/crew.js";
import { fortunes } from "./characters/fortunes.js";
import { hotdogs } from "./characters/hotdogs.js";
import { promos } from "./characters/promos.js";
import { rugs } from "./characters/rugs.js";
import { tattoos } from "./characters/tattoos.js";
import { tonics } from "./characters/tonics.js";
import { createPerformer } from "./performer.js";
import { loadRecordings, recordingOf } from "./recordings.js";
import { createFaceRenderer, meshCanvas } from "./renderer.js";

export const CHARACTERS = { carny, chapel, promos, fortunes, hotdogs, rugs, tonics, tattoos, crew };
const live = {}; // vendor id → what startFace returns

// Captions in other languages: what is said → what is shown. A line with no translation, or one
// rewritten since it was translated, shows in English.
const TRANSLATIONS = { es: () => import("./captions/es.js") };
const translated = {}; // language → its lines, once loaded
export async function loadCaptions(language) {
  if (translated[language] || !TRANSLATIONS[language]) return;
  await TRANSLATIONS[language]().then((file) => { translated[language] = file.default; }, (error) => console.warn("[captions]", error));
}

let sitepalAsked;
function sitepalOff() {
  if (typeof window === "undefined") return false;
  // Read once, so the page tidying its address can't change faces mid-visit.
  sitepalAsked ??= new URLSearchParams(window.location.search).get("face") === "sitepal";
  return !sitepalAsked;
}

export const hasOwnVoice = () => sitepalOff();
export const ownFaceCharacter = (vendorId) => (sitepalOff() ? CHARACTERS[vendorId] ?? null : null);

function startFace(vendorId) {
  const character = CHARACTERS[vendorId];
  const performer = createPerformer({
    sharedAudio: () => (window.__vendorAudioCtx ||= new (window.AudioContext || window.webkitAudioContext)()),
  });
  const face = { performer, ready: false, recordings: loadRecordings(vendorId).catch(() => ({})) };
  if (!character) return face;
  performer.settings.mouth = character.mouthSize ?? 1;
  const canvas = meshCanvas(character);
  face.canvas = canvas;
  try {
    const renderer = createFaceRenderer(canvas, character, { view: "mesh" });
    face.draw = () => renderer.draw(performer.update());
    renderer.ready.then(() => { face.ready = true; }, (error) => console.warn("[talking face]", error));
  } catch (error) {
    // He keeps his painted face, and still speaks.
    console.warn("[talking face]", error);
  }
  return face;
}

// The face to draw this frame, or null while it isn't ready.
export function ownFace(vendorId) {
  const face = live[vendorId];
  return face?.ready ? face : null;
}

// Call inside the tap when the first line comes later: allows the sound, and starts loading.
export function warmOwnVoice(vendorId) {
  (live[vendorId] ??= startFace(vendorId)).performer.unlock();
}

// Call inside the tap, so phones allow the sound. `onTalk(true | false)` follows the voice.
// Resolves false if the line has no recording, or it won't play.
export function speakWithOwnVoice(vendorId, line, { delay, onTalk }) {
  const face = (live[vendorId] ??= startFace(vendorId));
  const { performer } = face;
  performer.stop();
  performer.unlock();
  face.stopListening?.();
  face.stopListening = performer.on((event) => onTalk(event === "speechstart"));
  const due = performance.now() + delay * 1000;
  const visit = (face.visit = {});
  return face.recordings.then((recordings) => {
    if (face.visit !== visit) return true;
    const recording = recordingOf(recordings, CHARACTERS[vendorId] ?? { id: vendorId }, line);
    if (!recording) {
      console.warn(`[talking face] "${line.audio}" isn't recorded. Run: node scripts/talking-face-record.mjs --vendor ${vendorId}`);
      return false;
    }
    const { characters, character_start_times_seconds: starts, character_end_times_seconds: ends } = recording.alignment;
    face.said = { text: characters.join(""), starts, ends, captions: {} };
    return performer
      .sayAudio(recording.url, { ...recording, delay: Math.max(0, (due - performance.now()) / 1000) })
      .then(() => true, (error) => {
        console.warn("[talking face]", error);
        return false;
      });
  });
}

// What to show for the words being spoken right now: { text, language }.
export function captionNow(language) {
  for (const { performer, said } of Object.values(live)) {
    if (performer.time === null) continue;
    const translation = translated[language]?.[said.text];
    const shown = translation ? language : "en";
    said.captions[shown] ??= translation
      ? translatedCaptions(said.text, said.starts, said.ends, translation)
      : captionsFor(said.text, said.starts, said.ends);
    return { text: captionAt(said.captions[shown], performer.time), language: shown };
  }
  return { text: "", language: "en" };
}

export function stopOwnVoices() {
  for (const face of Object.values(live)) {
    face.visit = null;
    face.performer.stop();
  }
}
