// Turns the timing of a spoken line into mouth shapes.
// A cue is { t, open, wide }: seconds, 0 shut to 1 open, -1 round to +1 wide.

const SHAPES = {
  mbp: [0, 0],
  fv: [0.15, 0.3],
  a: [1, 0.2],
  eiy: [0.6, 0.9],
  ouw: [0.55, -0.9],
};
const LEAD = 0.04; // Mouths move slightly before the sound.

export function shapeOf(letter) {
  const c = letter.toLowerCase();
  for (const letters in SHAPES) if (letters.includes(c)) return SHAPES[letters];
  return /[a-z0-9]/.test(c) ? [0.3, 0] : [0, 0];
}

// `alignment` is what ElevenLabs' /with-timestamps endpoint returns.
export function cuesFromAlignment({ characters, character_start_times_seconds: starts, character_end_times_seconds: ends }) {
  const cues = [];
  characters.forEach((letter, i) => {
    const [open, wide] = shapeOf(letter);
    const start = starts[i];
    const length = Math.max(0, ends[i] - start);
    // Hold each shape through the middle of its sound, so closed lips are seen to close.
    cues.push({ t: start + length * 0.3, open, wide }, { t: start + length * 0.7, open, wide });
  });
  return cues;
}

// A guess, for voices that don't report timing.
export function estimateAlignment(text, secondsPerLetter = 0.062) {
  const characters = [...text];
  const starts = [];
  const ends = [];
  let t = 0;
  for (const c of characters) {
    starts.push(t);
    t += /[.!?]/.test(c) ? 0.35 : /[,;:]/.test(c) ? 0.2 : secondsPerLetter;
    ends.push(t);
  }
  return { characters, character_start_times_seconds: starts, character_end_times_seconds: ends };
}

export function mouthAt(cues, time) {
  const t = time + LEAD;
  if (!cues.length || t <= cues[0].t || t >= cues.at(-1).t) return { open: 0, wide: 0 };
  let low = 0;
  let high = cues.length - 1;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (cues[middle].t <= t) low = middle;
    else high = middle;
  }
  const a = cues[low];
  const b = cues[high];
  const k = b.t > a.t ? (t - a.t) / (b.t - a.t) : 1;
  return { open: a.open + (b.open - a.open) * k, wide: a.wide + (b.wide - a.wide) * k };
}

// Directions to the voice, such as "[wryly]" or "[long pause]": eleven_v3 acts on them anywhere in a
// line, but they aren't words, so they are left out of the captions and the lip timing.
export const withoutTags = (text) => text.replace(/\[[^\]]*\]\s*/g, "");
export function alignmentWithoutTags(alignment) {
  const { characters } = alignment;
  const keep = [];
  let inside = false, after = false;
  characters.forEach((letter, i) => {
    if (letter === "[") inside = true;
    if (!inside && !(after && !letter.trim())) { keep.push(i); after = false; }
    if (letter === "]" && inside) { inside = false; after = true; }
  });
  return Object.fromEntries(Object.entries(alignment).map(([key, list]) => [key, Array.isArray(list) ? keep.map((i) => list[i]) : list]));
}
