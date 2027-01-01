// The tour guide on the /hub ride: his television (tourGuideTv.mjs), and when
// he says each of his lines (tourLines.js). Lines wait for their scene's lights
// rather than a clock, so pausing, skipping or slow loading can't put him out of step.
import { captionAt, captionsFor, onScreen } from './talkingFace/captions.mjs';
import { loadRecordings, recordingOf } from './talkingFace/recordings.js';
import { LAST_STOP, TOUR_LINES, TOUR_TAKES } from './tourLines.js';
import { createTourGuideTv } from './tourGuideTv.mjs';

const LATE = 5;         // a line kept waiting longer than this by another is dropped
const SET_OFF = 2.5;    // the cart moves off this long before the welcome ends
const RISE = 0.9;       // his television comes up this long before he speaks (a line's `early` overrides it)
const LINGER = 1.2;     // and stays this long after
const LINGER_DARK = 3.5; // longer between stops, where the next scene may be about to light
const STAY = 5.5;       // but in a gap shorter than this it doesn't go down at all
const PULL_UP = 2.2;    // seconds it takes to roll to a stop after the last scene
const GIVE_UP = 45;     // the goodbye is over by then, whatever happens to the sound

// The quietest moment near a gap between two lines: where to cut a take. The
// timing ElevenLabs gives can be a little out, so the sound itself decides.
function quietest(buffer, from, to) {
  const sound = buffer.getChannelData(0), rate = buffer.sampleRate;
  const span = Math.round(rate * 0.08), step = Math.round(rate * 0.01);
  let best = (from + to) / 2, least = Infinity;
  for (let at = Math.max(0, Math.round(from * rate)); at + span <= Math.min(sound.length, to * rate); at += step) {
    let sum = 0;
    for (let i = at; i < at + span; i += 4) sum += sound[i] * sound[i];
    if (sum < least) { least = sum; best = (at + span / 2) / rate; }
  }
  return best;
}

// One line out of its stop's take: its own letters, and the part of the sound that holds it.
export function lineOf(recording, take, line) {
  const { characters, character_start_times_seconds: starts, character_end_times_seconds: ends } = recording.alignment;
  const said = characters.join('');
  const places = [];
  let after = 0;
  for (const one of TOUR_LINES) {
    if (one.take !== take.audio) continue;
    const from = said.indexOf(one.text, after);
    if (from < 0) return null;
    after = from + one.text.length;
    places.push({ id: one.id, from, to: after });
  }
  const n = places.findIndex(({ id }) => id === line.id);
  const { from, to } = places[n];
  const cut = (buffer, k) => { // before line k
    if (k <= 0) return 0;
    if (k >= places.length) return buffer.duration;
    const before = ends[places[k - 1].to - 1], next = starts[places[k].from];
    return quietest(buffer, Math.min(before, next) - 0.25, next + 0.25);
  };
  return {
    alignment: {
      characters: characters.slice(from, to),
      character_start_times_seconds: starts.slice(from, to),
      character_end_times_seconds: ends.slice(from, to),
    },
    expressions: line.acting.map(([words, name]) => ({ name, t: starts[from + line.text.indexOf(words)] ?? Infinity })),
    part: (buffer) => [cut(buffer, n), cut(buffer, n + 1)],
  };
}

export function createTourGuide({ scene, character, sharedAudio, onCaption = () => {}, onEnd = () => {} }) {
  const tv = createTourGuideTv({ scene, character, sharedAudio });
  const { performer } = tv;
  performer.settings.pausable = true;
  const voice = { id: 'tour' };
  const recordings = loadRecordings('tour').catch(() => ({}));
  const said = new Set();
  let where = null, clock = 0;      // the scene he is in (or has just left), and seconds into it
  let last = null;                  // the station last lit
  let holding = true, boarded = false;
  let captions = null, caption = '', ends = 0, busy = false, paused = false, context = null, closed = false;

  let ending = false, over = false, farewell = 0;
  let quiet = 0;          // seconds since he last spoke
  const greeted = new Set(); // lines he has come up early for
  // Should he be in view? While he speaks, just before and after, and at the platform.
  const inView = () => {
    if (holding || ending || busy || quiet < (last && where === last ? LINGER : LINGER_DARK)) return true;
    const next = TOUR_LINES.find((line) => line.where === where && !said.has(line.id));
    if (!next) return false;
    const wait = next.at - clock;
    if (next.early && wait <= next.early && !greeted.has(next.id)) {
      greeted.add(next.id);
      performer.setExpression('grin', { seconds: wait });
    }
    return wait <= (next.early ?? RISE) || quiet + wait < STAY;
  };
  const finish = () => { if (!over) { over = true; stop(); onEnd(); } };

  const show = (text) => { if (text !== caption) { caption = text; onCaption(text); } };
  const stop = () => { performer.stop(); captions = null; busy = false; show(''); };
  const say = async (line) => {
    said.add(line.id);
    busy = true;
    const take = TOUR_TAKES.find(({ audio }) => audio === line.take);
    const whole = recordingOf(await recordings, voice, take);
    const recording = whole && lineOf(whole, take, line);
    if (closed) return;
    if (!recording) {
      // Not recorded yet: the computer's own voice stands in, so the timing can be tried.
      console.warn(`[tour] "${line.take}" isn't recorded. Run: node scripts/talking-face-record.mjs --vendor tour`);
      captions = null;
      ends = Infinity;
      show(onScreen(line.text));
      performer.sayBrowserVoice(line.text);
      return;
    }
    const { characters, character_start_times_seconds: starts, character_end_times_seconds: finishes } = recording.alignment;
    captions = captionsFor(characters.join(''), starts, finishes);
    ends = finishes.at(-1);
    await performer.sayAudio(whole.url, recording).catch((error) => { console.warn('[tour]', error); stop(); });
  };
  performer.on((event) => { if (event === 'speechend') { captions = null; busy = false; show(''); } });

  // Silent while the ride is paused, or its tab is out of sight (the ride stops there too).
  const hush = () => {
    const quietly = paused || document.hidden;
    performer.settings.paused = quietly;
    if (quietly) context?.suspend(); else context?.resume();
    if (quietly) window.speechSynthesis?.pause(); else window.speechSynthesis?.resume();
  };
  document.addEventListener('visibilitychange', hush);

  return {
    // True while the cart should wait at the platform.
    get holding() { return holding; },
    // How fast the cart may go, 0..1: it pulls up once the last scene is behind it.
    get pace() { return ending ? Math.max(1 - clock / PULL_UP, 0) : 1; },
    get ending() { return ending; },
    get speaking() { return performer.speaking; },
    finish, // skips the goodbye
    // Call inside the tap: browsers only allow sound that starts from one.
    board() {
      if (boarded) return;
      boarded = true;
      context = performer.unlock();
      say(TOUR_LINES.find((line) => line.where === 'board')).catch(() => { holding = false; });
      // Whatever happens to the sound, the ride goes.
      setTimeout(() => { if (!paused && !document.hidden) holding = false; }, 16000);
    },
    setPaused(now) {
      if (now === paused) return;
      paused = now;
      hush();
    },
    stop, // for a skip: he drops what he was saying
    // `lit` is the year of the station whose lights are up, or null. After the camera is placed.
    update(dt, camera, lit) {
      tv.update(dt, camera);
      if (captions && performer.time !== null) show(captionAt(captions, performer.time));
      if (boarded && holding) {
        if (!busy || (performer.time !== null && performer.time > ends - SET_OFF)) holding = false;
      }
      if (paused || holding) return;
      const here = lit ?? (last && `after:${last}`);
      if (lit) last = lit;
      if (here !== where) { where = here; clock = 0; } else clock += dt;
      if (ending && clock > GIVE_UP) finish();
      quiet = busy ? 0 : quiet + dt;
      tv.raised = inView();
      if (where === `after:${LAST_STOP}`) ending = true;
      if (over || busy) return;
      if (ending) {
        // A breath after his last word, then out.
        const left = TOUR_LINES.some((line) => line.where === where && !said.has(line.id));
        farewell = left ? 0 : farewell + dt;
        if (farewell > 0.9) { finish(); return; }
      }
      const due = TOUR_LINES.find((line) => line.where === where && !said.has(line.id) && clock >= line.at);
      if (!due) return;
      if (clock > due.at + LATE) said.add(due.id);
      else say(due);
    },
    dispose() { closed = true; document.removeEventListener('visibilitychange', hush); stop(); tv.dispose(); },
  };
}
