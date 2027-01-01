// Sound effects on the /hub ride, each heard from where it is in the scene.
// The ride's one AudioContext lives here and the tour guide speaks through it
// too (phones allow only a few), so suspending it silences everything at once.
//
// Scenes ask for what they want each frame: `play` starts a sound once, and a
// `loop` lasts for as long as it goes on being asked for.
import * as THREE from 'three';

// `gain` evens out how loudly each was recorded; `loop` is the part that repeats, in seconds;
// `soften` takes the edge off above that many hertz, `clear` the rumble out from below it; `even` holds a loop that was
// recorded dying away at one steady level; `cut` is a short piece taken out of a longer one.
// `tail` fades out the last seconds of a recording that stops short, and `top`
// starts a loop from its beginning, for music.
export const RIDE_SOUNDS = {
  ticker: { url: '/audio/stock_ticker.mp3', gain: 13, loop: [0.4, 4.5] },
  cart: { url: '/audio/cart_on_rails.mp3', gain: 9, loop: [4.2, 7.9] }, // the steady part
  brake: { url: '/audio/cart_braking.mp3', gain: 0.6, soften: 2800 },
  phone: { url: '/audio/rotary_phone.mp3', gain: 0.5 },
  bell: { url: '/audio/market_bell.mp3', gain: 1.5 },
  tick: { url: '/audio/clicking.mp3', gain: 20, cut: [0.016, 0.066] }, // one click of many
  thud: { url: '/audio/thud.mp3', gain: 1.6 },
  lab: { url: '/audio/alchemy_lab.mp3', gain: 9, loop: [0, 29.9], release: 0.35 }, // it goes out with the lights
  pastoral: { url: '/audio/dutch_pastoral.mp3', gain: 14, loop: [0, 11.4], clear: 140 }, // recorded very quietly
  storm: { url: '/audio/dutch_storm.mp3', gain: 2.4 },
  suburb: { url: '/audio/cheerful_theme.mp3', gain: 0.34, loop: [0, 29.9], top: true },
  thunder: { url: '/audio/thunderstorm.mp3', gain: 0.65, tail: 3 }, // two and a half seconds of rumble, then the crack
  pickaxe: { url: '/audio/pickaxe.mp3', gain: 1.3, cut: [0.222, 0.75] }, // from the instant it hits
  dig: { url: '/audio/shovel.mp3', gain: 1.5, cut: [0, 0.5] }, // the blade going in
  dirt: { url: '/audio/shovel.mp3', gain: 14, cut: [1.77, 2.5] }, // and the load landing, far quieter
  quake: { url: '/audio/ground_shaking.mp3', gain: 0.8, loop: [0, 1.75] },
  blow: { url: '/audio/oil_gusher.mp3', gain: 1.3 }, // the well coming in
  gush: { url: '/audio/oil_gusher.mp3', gain: 1.6, loop: [0.45, 2.3], even: true }, // and going on
  woohoo: { url: '/audio/woohoo.mp3', gain: 2.6 },
  coins: { url: '/audio/coin_fountain.mp3', gain: 1.5, loop: [0.1, 3.4] },
  coin: { url: '/audio/coin_fountain.mp3', gain: 2.5, cut: [1.09, 1.45] }, // just one of them
  powerDown: { url: '/audio/power_down.mp3', gain: 0.25 },
};
const UNDER_VOICE = 0.3; // how much is left of the effects while the guide speaks

// The part that repeats, its end faded into its own beginning so no join is heard.
function seamless(context, buffer, [from, to], overlap = 0.4) {
  const rate = buffer.sampleRate, a = Math.round(from * rate), fade = Math.round(overlap * rate);
  const length = Math.round(to * rate) - a - fade;
  const made = context.createBuffer(buffer.numberOfChannels, length, rate);
  for (let n = 0; n < buffer.numberOfChannels; n++) {
    const old = buffer.getChannelData(n), out = made.getChannelData(n);
    for (let i = 0; i < length; i++) {
      const x = i < fade ? (i / fade) * (Math.PI / 2) : null;
      out[i] = x === null ? old[a + i] : old[a + i] * Math.sin(x) + old[a + length + i] * Math.cos(x);
    }
  }
  return made;
}

// The same sound at one level throughout, for a recording that dies away.
function levelled(context, buffer, target = 0.1, span = 0.12) {
  const { length, sampleRate, numberOfChannels } = buffer, step = Math.round(span * sampleRate);
  const points = [];
  for (let i = 0; i < length; i += step) {
    let sum = 0, count = 0;
    for (let n = 0; n < numberOfChannels; n++) {
      const d = buffer.getChannelData(n);
      for (let j = Math.max(0, i - step); j < Math.min(length, i + step); j++) { sum += d[j] * d[j]; count++; }
    }
    points.push(Math.min(target / Math.max(Math.sqrt(sum / count), 1e-5), 8));
  }
  const made = context.createBuffer(numberOfChannels, length, sampleRate);
  for (let n = 0; n < numberOfChannels; n++) {
    const old = buffer.getChannelData(n), out = made.getChannelData(n);
    for (let i = 0; i < length; i++) {
      const x = i / step, k = Math.floor(x), a = points[k], b = points[k + 1] ?? a;
      out[i] = old[i] * (a + (b - a) * (x - k));
    }
  }
  return made;
}

// A short piece of a longer recording, faded out.
function snippet(context, buffer, [from, to]) {
  const rate = buffer.sampleRate, a = Math.round(from * rate), length = Math.round((to - from) * rate);
  const made = context.createBuffer(buffer.numberOfChannels, length, rate);
  for (let n = 0; n < buffer.numberOfChannels; n++) {
    const old = buffer.getChannelData(n), out = made.getChannelData(n);
    for (let i = 0; i < length; i++) out[i] = (old[a + i] ?? 0) * Math.min(i / (0.004 * rate), 1) * (1 - i / length) ** 2;
  }
  return made;
}

// A recording that ends in full voice, faded out over its last seconds.
function tailed(context, buffer, seconds) {
  const { length, sampleRate, numberOfChannels } = buffer, fade = Math.round(seconds * sampleRate);
  const made = context.createBuffer(numberOfChannels, length, sampleRate);
  for (let n = 0; n < numberOfChannels; n++) {
    const old = buffer.getChannelData(n), out = made.getChannelData(n);
    for (let i = 0; i < length; i++) out[i] = old[i] * Math.min((length - i) / fade, 1) ** 1.5;
  }
  return made;
}

export function createRideSounds() {
  let context = null, bus = null;
  const files = {}, loops = new Map();
  for (const [name, { url }] of Object.entries(RIDE_SOUNDS)) {
    files[name] = { bytes: fetch(url).then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.arrayBuffer(); }), buffer: null };
    files[name].bytes.catch((error) => console.warn('[ride sounds]', error));
  }
  const eye = new THREE.Vector3(), ahead = new THREE.Vector3(), up = new THREE.Vector3();

  const wire = (name, at, gain, rate) => {
    const source = context.createBufferSource();
    source.buffer = files[name].buffer;
    source.playbackRate.value = rate;
    const volume = context.createGain();
    volume.gain.value = gain;
    const { soften, clear } = RIDE_SOUNDS[name];
    if (soften || clear) {
      const filter = context.createBiquadFilter();
      filter.type = soften ? 'lowpass' : 'highpass';
      filter.frequency.value = soften || clear;
      source.connect(filter).connect(volume);
    } else source.connect(volume);
    if (!at) { volume.connect(bus); return { source, volume }; } // all round: it comes from the rider's own cart
    const place = context.createPanner();
    place.panningModel = 'equalpower';
    place.distanceModel = 'inverse';
    place.refDistance = 1.6; // the scenes are a few units across
    place.rolloffFactor = 1;
    place.positionX.value = at.x; place.positionY.value = at.y; place.positionZ.value = at.z;
    volume.connect(place).connect(bus);
    return { source, volume };
  };
  const ready = (name) => context?.state === 'running' && files[name].buffer;

  return {
    // Call inside a tap the first time: browsers only allow sound that starts from one.
    audio() {
      if (!context) {
        context = new (window.AudioContext || window.webkitAudioContext)();
        bus = context.createGain();
        // Catches the moments when several loud things land together.
        const limit = context.createDynamicsCompressor();
        limit.threshold.value = -5; limit.knee.value = 4; limit.ratio.value = 14;
        limit.attack.value = 0.002; limit.release.value = 0.15;
        bus.connect(limit).connect(context.destination);
        for (const [name, file] of Object.entries(files)) {
          file.bytes.then((bytes) => context.decodeAudioData(bytes)).then((buffer) => {
            const { loop, even, cut, tail } = RIDE_SOUNDS[name];
            const sound = even ? levelled(context, buffer) : buffer;
            file.buffer = loop ? seamless(context, sound, loop) : cut ? snippet(context, sound, cut) : tail ? tailed(context, sound, tail) : sound;
          }, () => {});
        }
      }
      return context;
    },
    play(name, at, { gain = 1, rate = 1 } = {}) {
      if (!ready(name)) return;
      const { source } = wire(name, at, RIDE_SOUNDS[name].gain * gain, rate);
      source.start();
    },
    loop(key, name, at, { gain = 1, rate = 1 } = {}) {
      if (!ready(name)) return;
      let one = loops.get(key);
      if (!one) {
        one = wire(name, at, 0, rate);
        one.release = RIDE_SOUNDS[name].release ?? 0.12;
        one.source.loop = true;
        one.source.start(0, RIDE_SOUNDS[name].top ? 0 : Math.random() * files[name].buffer.duration); // two of a kind never march in step
        loops.set(key, one);
      }
      one.wanted = true;
      one.volume.gain.setTargetAtTime(RIDE_SOUNDS[name].gain * gain, context.currentTime, 0.035);
      one.source.playbackRate.setTargetAtTime(rate, context.currentTime, 0.2);
    },
    // After the scenes have asked, and the camera is in place.
    update(camera, speaking) {
      if (context?.state !== 'running') return;
      const now = context.currentTime;
      bus.gain.setTargetAtTime(speaking ? UNDER_VOICE : 1, now, speaking ? 0.12 : 0.5);
      for (const [key, one] of loops) {
        if (one.wanted) { one.wanted = false; continue; }
        one.volume.gain.setTargetAtTime(0, now, one.release);
        one.source.stop(now + one.release * 6);
        loops.delete(key);
      }
      const ear = context.listener;
      camera.getWorldPosition(eye);
      camera.getWorldDirection(ahead);
      up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      if (ear.positionX) {
        for (const [part, v] of [['position', eye], ['forward', ahead], ['up', up]]) for (const axis of ['X', 'Y', 'Z']) ear[part + axis].value = v[axis.toLowerCase()];
      } else { ear.setPosition(eye.x, eye.y, eye.z); ear.setOrientation(ahead.x, ahead.y, ahead.z, up.x, up.y, up.z); }
    },
    dispose() { context?.close(); context = null; loops.clear(); },
  };
}
