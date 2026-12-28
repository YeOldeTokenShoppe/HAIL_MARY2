// Our own voices and talking faces for the /trade desk, in place of SitePal's.
// `seat` is a seat id from questions.js. A seat with no face here still goes the old way.

import { DESK } from "@/game/terminal-traders/press/desk";
import { TRADE_SPEAKERS } from "@/lib/tradeLines";
import { nextUnheard } from "@/lib/vendorSitePal";
import { recordingOf } from "./recordings.js";
import { CHARACTERS, hasOwnVoice, startFace } from "./vendorFace.js";

// How much echo the lobby greetings have. Eugene, in the same room, has 0.45.
const LOBBY_ECHO = 0.3;

const live = {}; // seat → what startFace returns

// The page's one sound output, shared with counselSpeech.js: phones allow only a few.
const sharedAudio = () => (window.__faCtx ??= new (window.AudioContext || window.webkitAudioContext)());
const faceOf = (seat) => (live[seat] ??= startFace(seat, sharedAudio));

export const hasDeskFace = (seat) => Boolean(TRADE_SPEAKERS[seat] && CHARACTERS[seat]) && hasOwnVoice();

// The face to draw on the 3D head this frame, or null while it isn't ready.
export function deskFace(seat) {
  const face = faceOf(seat);
  return face.ready ? face : null;
}

export const deskPerformer = (seat) => faceOf(seat).performer;

// Says a line and resolves when it ends: true if it was heard or cut off, false if it couldn't play.
// A line that isn't recorded uses the live voice, and the lips follow its loudness.
export async function speakOnDeskFace(seat, text, { signal, onStart, echo } = {}) {
  const face = faceOf(seat);
  const { performer } = face;
  performer.stop();
  performer.unlock();
  const turn = (face.turn = {});
  const over = () => signal?.aborted || face.turn !== turn;
  const { lines, greetings } = TRADE_SPEAKERS[seat];
  const line = [...lines, ...greetings.lobby].find((each) => each.text === text);
  let off;
  try {
    const recording = line && recordingOf(await face.recordings, CHARACTERS[seat], line);
    let source = recording?.url;
    if (!source) {
      const response = await fetch("/api/counsel-voice", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ speaker: DESK[seat]?.voice ?? TRADE_SPEAKERS[seat].code, text }),
        signal,
      });
      if (!response.ok) return false;
      source = await response.blob();
    }
    if (over()) return true;
    const ended = new Promise((resolve) => {
      off = performer.on((event) => {
        if (event === "speechstart") onStart?.();
        else resolve();
      });
      signal?.addEventListener("abort", () => { if (face.turn === turn) performer.stop(); resolve(); }, { once: true });
    });
    await performer.sayAudio(source, { ...recording, echo });
    if (performer.speaking && !over()) await ended;
    return true;
  } catch (error) {
    if (over()) return true;
    console.warn("[desk face]", error);
    return false;
  } finally {
    off?.();
  }
}

// The next lobby greeting, once it is recorded. `onStart` and `onEnd` follow the voice.
export async function greetFromDesk(seat, { onStart, onEnd } = {}) {
  const face = faceOf(seat);
  face.performer.unlock(); // Now, while the click still counts.
  const visit = (face.turn = {});
  const recordings = await face.recordings;
  if (face.turn !== visit) return;
  const ready = TRADE_SPEAKERS[seat].greetings.lobby.filter((line) => recordingOf(recordings, CHARACTERS[seat], line));
  if (!ready.length) return;
  await speakOnDeskFace(seat, nextUnheard(`trade_${seat}`, ready).text, { onStart, echo: LOBBY_ECHO });
  onEnd?.();
}

export function stopDeskFaces() {
  for (const face of Object.values(live)) {
    face.turn = null;
    face.performer.stop();
  }
}
