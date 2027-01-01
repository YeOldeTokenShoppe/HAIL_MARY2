// Decides what the face is doing right now. Draws nothing: renderer.js reads `pose`.

import { cuesFromAlignment, estimateAlignment, mouthAt } from "./cues.mjs";
import { playInRoom } from "./echo.js";

export const EXPRESSIONS = {
  neutral: { curve: 0, brow: 0, tilt: 0, squint: 0, open: 0, wide: 0 },
  smile: { curve: 1, brow: 0.35, tilt: 0, squint: 0.3, open: 0.1, wide: 0.7 },
  frown: { curve: -1, brow: 0, tilt: 0.8, squint: 0.15, open: 0, wide: -0.2 },
  surprised: { curve: 0, brow: 1, tilt: 0, squint: 0, open: 0.75, wide: -1 },
  scowl: { curve: -0.6, brow: -0.6, tilt: -1, squint: 0.3, open: 0, wide: 0 },
  // Used on LT TV, whose scripts have more faces: see ltTv/ownShow.js.
  grin: { curve: 1.2, brow: 0.5, tilt: 0, squint: 0.35, open: 0.35, wide: 0.9 },
  afraid: { curve: -0.7, brow: 0.8, tilt: 0.9, squint: 0, open: 0.3, wide: 0.3 },
  disgusted: { curve: -1, brow: -0.4, tilt: -0.5, squint: 0.45, open: 0.1, wide: 0.4 },
  thinking: { curve: -0.25, brow: 0.45, tilt: -0.35, squint: 0.25, open: 0, wide: -0.5 },
};

const now = () => performance.now() / 1000;
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

// `sharedAudio` returns an AudioContext to use instead of making one. Phones allow only a few.
export function createPerformer({ sharedAudio } = {}) {
  const pose = { open: 0, wide: 0, blink: 0, curve: 0, brow: 0, tilt: 0, cock: 0, rot: 0, nod: 0, breath: 0 };
  // `nod` is how much the head and brows move with the voice. The slow idle sway is separate.
  const settings = { mouth: 1, sway: 1, nod: 1, hold: 0, echo: 0, volume: 1 };
  const listeners = new Set();
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let context = null;
  let line = null; // What is being said: { mouth(), stop() }
  let watched = null; // For sound played elsewhere: gives the mouth, or null while quiet.
  let browsNow = null; // For the same: what the brows add, or null. See brows.mjs.
  const brows = { brow: 0, tilt: 0, cock: 0 };
  let turn = 0; // Goes up with every say or stop, so a slow load can't start late.
  let expression = EXPRESSIONS.neutral;
  let amount = 1;
  let acting = null; // The line's own expressions: [{ t, name }] and its clock.
  let expressionEnds = Infinity;
  const face = { ...EXPRESSIONS.neutral };
  let energy = 0;
  let blinkStart = -1;
  let nextBlink = now() + 2;
  let last = now();

  const tell = (event) => listeners.forEach((listener) => listener(event));
  const begin = (next) => {
    line = next;
    tell("speechstart");
  };
  const end = (which) => {
    if (line !== which) return;
    line = null;
    acting = null;
    tell("speechend");
  };
  const stop = () => {
    turn += 1;
    if (!line) {
      window.speechSynthesis?.cancel(); // It may not have started yet.
      return;
    }
    const old = line;
    line = null;
    acting = null;
    old.stop();
    tell("speechend");
  };

  // Call inside a tap: phones only allow sound that starts from one.
  const unlock = () => {
    context ??= sharedAudio?.() ?? new (window.AudioContext || window.webkitAudioContext)();
    if (context.state !== "running") context.resume().catch(() => {}); // iPhones also say "interrupted".
    return context;
  };

  // `source` is a URL or a File. With `alignment` the lips follow the letters; without, the loudness.
  // `delay` is how many seconds from now to start, if it has loaded by then.
  // `echo` is how much of the lobby's echo to add: 0 is none.
  // `part` plays only part of the recording: a function given the sound, which returns [from, to] in
  // seconds. The timing stays that of the whole recording.
  const sayAudio = async (source, { alignment, expressions, delay = 0, echo = settings.echo, part } = {}) => {
    stop();
    const mine = turn;
    const due = now() + delay;
    const audio = unlock();
    const data = typeof source === "string"
      ? await fetch(source).then((r) => {
          if (!r.ok) throw new Error(`audio ${r.status}`);
          return r.arrayBuffer();
        })
      : await source.arrayBuffer();
    const buffer = await audio.decodeAudioData(data);
    if (due > now()) await new Promise((done) => setTimeout(done, (due - now()) * 1000));
    if (mine !== turn) return;
    const node = audio.createBufferSource();
    node.buffer = buffer;
    const voice = audio.createGain();
    voice.gain.value = settings.volume;
    node.connect(voice);
    if (echo > 0) playInRoom(audio, voice, echo);
    else voice.connect(audio.destination);
    const startsAt = audio.currentTime + 0.05;
    const [from, to] = part ? part(buffer) : [0, buffer.duration];
    const heard = () => from + audio.currentTime - startsAt - (audio.outputLatency || 0);
    const mouth = alignment
      ? followCues(cuesFromAlignment(alignment), heard)
      : followLoudness(audio, node);
    const me = { mouth, time: heard, stop: () => { node.onended = null; node.stop(); } };
    node.onended = () => end(me);
    // If the browser never says the sound ended (a phone call can cut it off), end the line anyway.
    // (`settings.pausable`: the page may suspend the sound on purpose, with `settings.paused`.)
    const check = () => {
      if (line !== me) return;
      const waiting = settings.pausable && (settings.paused || (audio.state === "running" && heard() < to));
      if (waiting) setTimeout(check, 500);
      else stop();
    };
    setTimeout(check, (to - from + 1.5) * 1000);
    if (part) node.start(startsAt, from, to - from);
    else node.start(startsAt);
    if (expressions?.length) acting = { expressions, heard };
    begin(me);
  };

  // The computer's own voice. Free, but it only reports when each word starts.
  const sayBrowserVoice = (text) => {
    stop();
    const alignment = estimateAlignment(text);
    const starts = alignment.character_start_times_seconds;
    const cues = cuesFromAlignment(alignment);
    let anchor = now();
    let from = 0;
    let lineTime = () => from + (now() - anchor);
    const me = { mouth: followCues(cues, () => lineTime()), stop: () => window.speechSynthesis?.cancel() };
    const silent = () => {
      anchor = now();
      const timer = setTimeout(() => end(me), (starts.at(-1) + 0.5) * 1000);
      me.stop = () => clearTimeout(timer);
      begin(me);
    };
    if (!window.speechSynthesis) {
      silent();
      return;
    }
    const mine = turn;
    // Some browsers have no voices and never say so. Move the mouth without sound instead.
    const wait = setTimeout(() => {
      if (mine !== turn || line) return;
      speech.onstart = speech.onboundary = speech.onend = speech.onerror = null;
      window.speechSynthesis.cancel();
      silent();
    }, 2000);
    const speech = new SpeechSynthesisUtterance(text);
    speech.pitch = 0.6;
    speech.rate = 0.95;
    speech.onstart = () => {
      clearTimeout(wait);
      anchor = now();
      begin(me);
    };
    speech.onboundary = (event) => {
      if (event.name && event.name !== "word") return;
      anchor = now();
      from = starts[event.charIndex] ?? from;
      // Never run past the word being spoken by more than a moment.
      const next = text.indexOf(" ", event.charIndex);
      const limit = next < 0 ? Infinity : starts[next] + 0.05;
      lineTime = () => Math.min(from + (now() - anchor), limit);
    };
    speech.onend = () => end(me);
    window.speechSynthesis.speak(speech);
  };

  const setExpression = (name, { seconds, amount: strength = 1 } = {}) => {
    if (!EXPRESSIONS[name]) return false;
    acting = null; // A direct request beats the line's own.
    expression = EXPRESSIONS[name];
    amount = strength;
    expressionEnds = seconds ? now() + seconds : Infinity;
    return true;
  };

  const update = () => {
    const t = now();
    const dt = Math.min(0.05, t - last);
    last = t;
    if (t > expressionEnds) {
      expression = EXPRESSIONS.neutral;
      expressionEnds = Infinity;
    }
    const played = acting?.expressions.findLast((e) => e.t <= acting.heard() + 0.1)?.name;
    const wanted = EXPRESSIONS[played] ?? expression;
    const strength = EXPRESSIONS[played] ? 1 : amount;
    for (const key in face) face[key] += (wanted[key] * strength - face[key]) * ease(9, dt);

    const speech = line?.mouth() ?? watched?.();
    const said = speech ?? { open: 0, wide: face.wide, rate: 16 };
    const open = Math.max(said.open, settings.hold, face.open * (speech ? 0.4 : 1));
    pose.open += (open - pose.open) * ease(said.rate ?? (open > pose.open ? 28 : 16), dt);
    pose.wide += (said.wide - pose.wide) * ease(18, dt);
    energy += (said.open - energy) * ease(3, dt);

    if (blinkStart < 0 && t > nextBlink) blinkStart = t;
    let blink = 0;
    if (blinkStart >= 0) {
      const x = (t - blinkStart) / 0.17;
      if (x >= 1) {
        blinkStart = -1;
        nextBlink = t + 2.2 + Math.random() * 3.5;
      } else blink = Math.sin(Math.PI * x);
    }
    pose.blink = Math.max(blink, face.squint);
    pose.curve = face.curve;
    // The brow lifts a touch on loud syllables, so talking isn't only a mouth.
    // An expression the script asked for comes first, so the brows add less to it.
    const extra = still ? null : browsNow?.();
    const room = 1 - 0.7 * Math.min(1, Math.max(Math.abs(face.brow), Math.abs(face.tilt), Math.abs(face.curve)));
    for (const key in brows) brows[key] += ((extra?.[key] ?? 0) * room - brows[key]) * ease(extra?.rate ?? 8, dt);
    pose.brow = face.brow + brows.brow + (still ? 0 : settings.nod * energy * 0.25);
    pose.tilt = face.tilt + brows.tilt;
    pose.cock = brows.cock;
    pose.openDrawn = Math.min(1.2, pose.open * settings.mouth);

    const sway = still ? 0 : settings.sway;
    pose.rot = sway * (0.012 * Math.sin(t * 0.7) + 0.006 * Math.sin(t * 1.9 + 1) + settings.nod * energy * 0.014 * Math.sin(t * 3.1));
    pose.nod = sway * settings.nod * (energy * 6 + pose.open * 2);
    pose.breath = sway * 0.004 * (0.5 + 0.5 * Math.sin(t * 1.3));
    return pose;
  };

  return {
    pose, settings, update, unlock, stop, sayAudio, sayBrowserVoice, setExpression,
    // Moves the mouth for sound this performer isn't playing. `mouth()` is asked every frame.
    watch(mouth, moveBrows = null) { watched = mouth; browsNow = moveBrows; },
    get speaking() { return Boolean(line); },
    // Seconds into the recording being heard, or null.
    get time() { return line?.time?.() ?? null; },
    on(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispose() {
      stop();
      listeners.clear();
      if (!sharedAudio) context?.close();
      context = null;
    },
  };
}

export const followCues = (cues, clock) => () => ({ ...mouthAt(cues, clock()), rate: 45 });

// Louder is more open; a brighter sound is a wider mouth.
export function followLoudness(audio, node) {
  const loud = audio.createAnalyser();
  loud.fftSize = 1024;
  const band = audio.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 900;
  band.Q.value = 0.5;
  node.connect(band).connect(loud);
  const tone = audio.createAnalyser();
  tone.fftSize = 1024;
  tone.smoothingTimeConstant = 0.3;
  node.connect(tone);
  const wave = new Float32Array(loud.fftSize);
  const bins = new Uint8Array(tone.frequencyBinCount);
  const hz = audio.sampleRate / tone.fftSize;
  let peak = 0.05;
  let wide = 0;
  return () => {
    loud.getFloatTimeDomainData(wave);
    const rms = Math.sqrt(wave.reduce((sum, v) => sum + v * v, 0) / wave.length);
    peak = Math.max(peak * 0.9995, rms, 0.02);
    const level = Math.min(1, Math.max(0, (rms / peak - 0.1) / 0.6));
    if (level > 0.08) {
      tone.getByteFrequencyData(bins);
      let sum = 0;
      let weight = 0;
      for (let b = Math.floor(300 / hz); b < Math.ceil(4000 / hz); b++) {
        sum += bins[b] * b * hz;
        weight += bins[b];
      }
      if (weight) wide = Math.min(1, Math.max(-1, (sum / weight - 1350) / 650));
    }
    return { open: level ** 0.8, wide };
  };
}
