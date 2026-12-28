// Plays an LT TV episode from our own recording: one sound file with everyone in it, so the voices
// can't drift apart, and the lips, cameras and gestures all read their time from it.
// scripts/lt-tv-publish.mjs makes the files; TalkShowScene.jsx draws the faces.

import { cuesFromAlignment, estimateAlignment, mouthAt } from "@/lib/talkingFace/cues.mjs";
import { browsAt, browsForListening, browsForSpeech, STYLES } from "@/lib/talkingFace/brows.mjs";
import { startFace } from "@/lib/talkingFace/vendorFace";

// The mouth for a laugh or a sigh, which has no letters: open as far as the sound is loud.
function soundAt({ sounds, laughs }, t) {
  const i = sounds.findLastIndex(([at]) => at <= t);
  if (i < 0 || t - sounds[i][0] > 0.08) return null;
  const [at, open] = sounds[i];
  const [, next] = sounds[i + 1] ?? [0, 0];
  return { open: 0.75 * (open + (next - open) * Math.min(1, (t - at) / 0.04)), wide: laughs ? 0.8 : 0 };
}

// Who has a talking face on the set. Anyone else keeps their painted one, and is still heard.
const FACE_OF = { Holly: "promos", Kip: "kip", Connor: "connorOnSet", Monk: "gr80OnSet" };

// Whose brows move with everything they say and hear, not only when the script asks for a face.
const BROWS_OF = { Connor: STYLES.sly, Monk: STYLES.calm };

// The faces scripts can ask for (faces.mjs) → ours, where the name differs.
const EXPRESSION_OF = { sad: "frown", angry: "scowl" };

const live = {}; // actor → what startFace returns. Kept, because browsers allow few WebGL canvases.
const faceOf = (actor) => {
  if (!FACE_OF[actor]) return null;
  return (live[actor] ??= startFace(FACE_OF[actor], undefined, { recorded: false }));
};

// The face to draw this frame, or null while it isn't ready.
export function showFace(actor) {
  const face = faceOf(actor);
  return face?.ready ? face : null;
}

export function makeFace(actor, name, { amplitude = 1, duration } = {}) {
  faceOf(actor)?.performer.setExpression(EXPRESSION_OF[name] ?? name, { seconds: duration, amount: amplitude });
}

export const clearFaces = () => Object.values(live).forEach(({ performer }) => performer.setExpression("neutral"));

// Moves someone's lips without a sound, for the chat between episodes.
const muttering = {}; // actor → { cues, from, seconds }
export function mutter(actor, seconds) {
  const cues = cuesFromAlignment(estimateAlignment("so anyway what do you make of that one over there then ".repeat(Math.ceil(seconds / 3))));
  muttering[actor] = { cues, from: performance.now(), seconds };
}
function mutterNow(actor) {
  const said = muttering[actor];
  const t = said ? (performance.now() - said.from) / 1000 : Infinity;
  return t < said?.seconds ? mouthAt(said.cues, t) : null;
}

// `onReady("loading" | "ready" | "failed")` follows the loading; `onEnd` is called when it plays to the end;
// `onStop` when the sound breaks off for good.
export function createOwnShow({ onReady, onEnd, onStop }) {
  const sound = new Audio();
  sound.preload = "auto";
  let lines = null;
  let episode = null;
  let on = false;
  let state = "loading";
  // The browser reports the time in steps, so fill in between them.
  let step = { at: 0, seen: 0 };
  let latest = 0;

  const setState = (next) => { state = next; onReady(next); };
  const check = () => {
    if (state === "loading" && lines && sound.readyState >= 2) setState("ready");
  };
  const fail = (why) => {
    if (state === "failed") return;
    console.warn(`[LT TV] ${episode?.id}:`, why);
    if (on) { on = false; onStop(); }
    setState("failed");
  };

  const time = () => {
    const at = sound.currentTime;
    if (sound.paused) return (latest = at);
    const now = performance.now() / 1000;
    if (at !== step.at) step = { at, seen: now };
    // Never backwards, and never far ahead if the sound is waiting to load.
    return (latest = Math.max(latest, at + Math.min(0.25, now - step.seen)));
  };
  const jump = (seconds) => {
    latest = Math.max(0, seconds);
    step = { at: latest, seen: performance.now() / 1000 };
    sound.currentTime = latest;
  };

  for (const actor of Object.keys(FACE_OF)) {
    faceOf(actor).performer.watch(() => {
      if (!on) return mutterNow(actor);
      if (sound.paused || !lines) return null;
      const t = time();
      const line = lines.findLast((each) => each.start <= t);
      if (line?.actor !== actor || t >= line.end) return null;
      const into = t - line.start;
      const noise = line.sounds && soundAt(line, into);
      if (noise && line.laughs) makeFace(actor, "grin", { amplitude: 0.8, duration: 0.7 }); // and it reaches his eyes
      return { ...(noise || mouthAt(line.cues, into)), rate: 45 };
    }, !BROWS_OF[actor] ? null : () => {
      if (!on || sound.paused || !lines) return null;
      const t = latest;
      const line = lines.findLast((each) => each.start <= t);
      if (!line) return null;
      return { ...browsAt(line.brows[actor], t - line.start), rate: BROWS_OF[actor].rate };
    });
  }

  sound.addEventListener("canplay", check);
  sound.addEventListener("error", () => { if (sound.src) fail(sound.error?.message || "the sound file would not load"); });
  sound.addEventListener("ended", () => { if (on) { on = false; onEnd(); } });
  // A phone call or headphones coming out can pause it for us.
  let pausedHere = true;
  sound.addEventListener("pause", () => { if (on && !sound.ended) pausedHere = true; });

  const start = async () => {
    try {
      pausedHere = false;
      await sound.play();
    } catch (error) {
      if (error.name !== "AbortError") fail(error); // aborted: paused or stopped while starting
    }
  };

  return {
    load(next) {
      episode = next;
      lines = null;
      on = false;
      sound.pause();
      sound.removeAttribute("src");
      setState("loading");
      if (!next?.voice) {
        if (next) fail("it has no recording of our own. Run: npm run lt:record -- <episode id>");
        return;
      }
      sound.src = next.voice.audio;
      sound.load();
      jump(0);
      fetch(next.voice.timing)
        .then((response) => {
          if (!response.ok) throw new Error(`timing ${response.status}`);
          return response.json();
        })
        .then((timing) => {
          if (episode !== next) return;
          lines = timing.lines.map(({ n, actor, start: from, end, characters, starts, ends, sounds, laughs }) => ({
            actor, start: from, end, sounds, laughs,
            brows: Object.fromEntries(Object.entries(BROWS_OF).map(([who, style]) => [who, who === actor
              ? browsForSpeech({ n, characters, starts, ends }, style)
              : browsForListening({ n, start: from, end }, style)])),
            cues: cuesFromAlignment({
              characters: [...characters],
              character_start_times_seconds: starts,
              character_end_times_seconds: ends,
            }),
          }));
          check();
        })
        .catch((error) => { if (episode === next) fail(error); });
    },
    // Call inside the tap: phones only allow sound that starts from one.
    play() {
      if (state !== "ready") return false;
      jump(0);
      on = true;
      start();
      return true;
    },
    pause() { pausedHere = true; sound.pause(); },
    resume: start,
    seek(seconds) { jump(seconds); if (pausedHere) start(); },
    stop() { on = false; sound.pause(); clearFaces(); },
    time,
    get on() { return on; },
    get paused() { return on && pausedHere; },
    get waiting() { return on && !pausedHere && sound.readyState < 3; },
    get state() { return state; },
    dispose() {
      on = false;
      episode = null;
      sound.pause();
      sound.removeAttribute("src");
      clearFaces();
      Object.values(live).forEach(({ performer }) => performer.watch(null));
    },
  };
}
