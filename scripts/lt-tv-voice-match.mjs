// Makes one speaker sound as if they were recorded in the same room as another: takes out steady
// hiss, and moves the balance of low, middle and high sound towards the other's. Lengths don't change,
// so no timing does either. lt-tv-audio.mjs uses it for a cast member with `soundsLike`.

const SIZE = 1024;
const HOP = SIZE / 4;
const STRENGTH = 0.75; // how far to go; all the way starts to change who it sounds like
const GENTLE = 0.25; // for a clean recording: enough to share a room, and still sound like themselves
const CLEAN = -45; // dB of steady noise, next to the speech, that counts as a clean recording
const MOST = 10; // dB, up or down
const QUIETEST = 0.25; // hiss is turned down to this much, not cut dead
const BANDS = [60, 100, 160, 250, 400, 630, 1000, 1600, 2500, 4000, 6300, 10000, 16000];

const hann = Float64Array.from({ length: SIZE }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / SIZE));

function fft(re, im, inverse = false) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i += 1) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let length = 2; length <= n; length <<= 1) {
    const angle = ((inverse ? 2 : -2) * Math.PI) / length;
    for (let k = 0; k < length / 2; k += 1) {
      const c = Math.cos(angle * k);
      const s = Math.sin(angle * k);
      for (let i = k; i < n; i += length) {
        const j = i + length / 2;
        const x = re[j] * c - im[j] * s;
        const y = re[j] * s + im[j] * c;
        re[j] = re[i] - x; im[j] = im[i] - y;
        re[i] += x; im[i] += y;
      }
    }
  }
}

const samplesOf = (pcm) => Float64Array.from(new Int16Array(pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + pcm.length)), (v) => v / 32768);

// Runs `each(re, im)` over every overlapping slice of a line. It may change them.
function slices(samples, each, out) {
  for (let from = -SIZE + HOP; from < samples.length; from += HOP) {
    const re = new Float64Array(SIZE);
    const im = new Float64Array(SIZE);
    for (let i = 0; i < SIZE; i += 1) re[i] = (samples[from + i] ?? 0) * hann[i];
    fft(re, im);
    each(re, im);
    if (!out) continue;
    fft(re, im, true);
    // Four overlapping squared windows add up to 1.5.
    for (let i = 0; i < SIZE; i += 1) if (from + i >= 0 && from + i < out.length) out[from + i] += (re[i] / SIZE) * hann[i] / 1.5;
  }
}

// How loud a voice is at each pitch while speaking, and the steady noise under it.
function measure(lines) {
  const spectra = [];
  for (const line of lines) {
    slices(line, (re, im) => {
      const power = new Float64Array(SIZE / 2 + 1);
      let total = 0;
      for (let k = 0; k <= SIZE / 2; k += 1) total += power[k] = re[k] ** 2 + im[k] ** 2;
      spectra.push({ power, total });
    });
  }
  spectra.sort((a, b) => a.total - b.total);
  const average = (some) => {
    const sum = new Float64Array(SIZE / 2 + 1);
    for (const { power } of some) for (let k = 0; k < sum.length; k += 1) sum[k] += power[k] / some.length;
    return sum;
  };
  // Slices with nothing in them at all are digital silence, not the sound of the room.
  const real = spectra.filter(({ total }) => total > 1e-5);
  return {
    speech: average(real.slice(Math.floor(real.length * 0.6))),
    noise: average(real.slice(Math.floor(real.length * 0.01), Math.max(1, Math.floor(real.length * 0.05)))),
  };
}

function bandLevels(power, sampleRate) {
  const levels = BANDS.slice(0, -1).map((low, i) => {
    let sum = 1e-12;
    for (let k = 1; k < power.length; k += 1) {
      const hz = (k * sampleRate) / SIZE;
      if (hz >= low && hz < BANDS[i + 1]) sum += power[k];
    }
    return 10 * Math.log10(sum);
  });
  // Compared by balance, not loudness: loudness is evened out afterwards.
  const middle = levels.slice(3, 9).reduce((a, b) => a + b, 0) / 6;
  return levels.map((level) => level - middle);
}

// `lines` and `reference` are Maps of line number → 16-bit PCM. Returns the lines, matched.
export function matchVoice(lines, reference, sampleRate) {
  const own = new Map([...lines].map(([n, pcm]) => [n, samplesOf(pcm)]));
  const mine = measure([...own.values()]);
  const theirs = measure([...reference.values()].map(samplesOf));
  const target = bandLevels(theirs.speech, sampleRate);
  const apart = bandLevels(mine.speech, sampleRate).map((level, i) => target[i] - level);
  const total = (power) => power.reduce((sum, v) => sum + v, 0);
  const clean = 10 * Math.log10(total(mine.noise) / total(mine.speech)) < CLEAN;
  const change = apart.map((db, i) => {
    const most = clean && i < 3 ? 2 : MOST; // a deep voice keeps its depth
    return Math.max(-most, Math.min(most, db * (clean ? GENTLE : STRENGTH)));
  });
  // From one figure per band to a smooth curve.
  const centers = change.map((_, i) => Math.log2(Math.sqrt(BANDS[i] * BANDS[i + 1])));
  const curve = Float64Array.from({ length: SIZE / 2 + 1 }, (_, k) => {
    const at = Math.log2(Math.max(20, (k * sampleRate) / SIZE));
    const next = centers.findIndex((center) => center > at);
    if (next === 0) return 10 ** (change[0] / 20);
    if (next < 0) return 10 ** (change.at(-1) / 20);
    const t = (at - centers[next - 1]) / (centers[next] - centers[next - 1]);
    return 10 ** ((change[next - 1] + (change[next] - change[next - 1]) * t) / 20);
  });

  const cleaned = new Map();
  let peak = 0;
  for (const [n, samples] of own) {
    const out = new Float64Array(samples.length);
    let before = null;
    slices(samples, (re, im) => {
      const gains = new Float64Array(SIZE / 2 + 1);
      for (let k = 0; k < gains.length; k += 1) {
        const power = re[k] ** 2 + im[k] ** 2;
        const quieted = Math.max(QUIETEST, Math.sqrt(Math.max(0, 1 - (2 * mine.noise[k]) / (power + 1e-12))));
        // Quick to open, slower to close, so the hiss doesn't flutter.
        gains[k] = before ? Math.max(quieted, before[k] * 0.7) : quieted;
      }
      before = gains;
      for (let k = 0; k < gains.length; k += 1) {
        const gain = gains[k] * curve[k];
        re[k] *= gain; im[k] *= gain;
        if (k > 0 && k < SIZE / 2) { re[SIZE - k] *= gain; im[SIZE - k] *= gain; }
      }
    }, out);
    peak = out.reduce((most, v) => Math.max(most, Math.abs(v)), peak);
    cleaned.set(n, out);
  }
  // One level for every line, so none changes against the next.
  const safe = peak > 0.98 ? 0.98 / peak : 1;
  const matched = new Map([...cleaned].map(([n, out]) => [n, Buffer.from(Int16Array.from(out, (v) => Math.round(v * safe * 32767)).buffer)]));
  return { matched, change: change.map((db) => Math.round(db * 10) / 10) };
}

// A faint metal ring on the upper part of a voice, for the cyborg. `amount` is 0 to 1.
export function metalEdge(pcm, amount, sampleRate) {
  const samples = samplesOf(pcm);
  const rings = [0.0031, 0.0047].map((seconds) => new Float64Array(Math.round(seconds * sampleRate)));
  const keep = Math.exp((-2 * Math.PI * 500) / sampleRate); // only what is above about 500 Hz rings
  let low = 0;
  const out = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i += 1) {
    low = samples[i] * (1 - keep) + low * keep;
    const high = samples[i] - low;
    let rung = 0;
    for (const ring of rings) {
      const at = i % ring.length;
      const back = ring[at];
      ring[at] = high + back * 0.6;
      rung += back;
    }
    out[i] = Math.round(Math.max(-1, Math.min(1, samples[i] * (1 - amount * 0.3) + rung * amount * 0.5)) * 32767);
  }
  return Buffer.from(out.buffer);
}
