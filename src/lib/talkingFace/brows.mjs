// Moves the brows now and then while someone talks and listens, worked out from the words and
// their timing: a look for a thought, up on questions, and a flick on the word they lean on.
// A look is { brow, tilt, cock }: up or down, worried (+) or cross (-), and one side raised.

const NEUTRAL = { brow: 0, tilt: 0, cock: 0 };
// How each of them does it. `every`: a look on one thought in this many, plain in between.
// `strength` is for questions and exclamations. `listens`: a look on one in this many of the
// other's lines. `rate`: how fast the brows get there.
export const STYLES = {
  // Mischief: quick, uneven, now and then a flick.
  sly: {
    every: 2, strength: 0.8, flick: 0.5, listens: 2, rate: 14,
    looks: [
      { brow: 0.1, tilt: 0, cock: 1 },
      { brow: -0.35, tilt: -0.75, cock: 0 },
      { brow: 0.6, tilt: 0, cock: 0 },
      { brow: -0.2, tilt: -0.3, cock: 0.7 },
    ],
    listening: [{ brow: 0.1, tilt: 0, cock: 0.9 }, { brow: -0.35, tilt: -0.5, cock: 0 }, { brow: 0.55, tilt: 0, cock: 0.2 }],
  },
  // Patience: slow and small.
  calm: {
    every: 2, strength: 0.6, flick: 0, listens: 2, rate: 5,
    looks: [
      { brow: 0.65, tilt: 0, cock: 0 },
      { brow: 0.3, tilt: 0.8, cock: 0 },
      { brow: -0.4, tilt: -0.3, cock: 0 },
      { brow: 0.15, tilt: 0, cock: 0.7 },
    ],
    listening: [{ brow: 0.6, tilt: 0, cock: 0.2 }, { brow: -0.45, tilt: -0.4, cock: 0 }, { brow: 0.1, tilt: 0, cock: 0.8 }],
  },
};
const SHORTEST = 1.1; // seconds a look is held, at least
const FLICK = 0.26;

// `line` is one line of an episode's timing file. Returns [{ t, brow, tilt, cock }], each held until the next.
export function browsForSpeech({ n = 0, characters, starts, ends }, style = STYLES.sly) {
  const letters = [...characters];
  const thoughts = [];
  let words = [];
  let word = null;
  const finish = (mark) => {
    if (!words.length) return;
    const from = words[0].from;
    const to = words.at(-1).to;
    if (!/[.?!]/.test(mark) && to - from < SHORTEST) return; // carry on into the next clause
    thoughts.push({ from, to, words, mark });
    words = [];
  };
  letters.forEach((letter, i) => {
    if (/[\p{L}\p{N}'\u2019]/u.test(letter)) {
      word ??= { from: starts[i], to: ends[i], letters: 0 };
      word.to = ends[i];
      word.letters += 1;
      return;
    }
    if (word) words.push(word);
    word = null;
    if (/[.?!,;:\u2014]/.test(letter)) finish(letter);
  });
  if (word) words.push(word);
  finish(".");

  const { looks, every, strength, flick } = style;
  const keys = [];
  let flicked = !flick; // once a line is plenty
  thoughts.forEach(({ from, to, words: said, mark }, i) => {
    const turn = n + i;
    const marked = mark === "!" || mark === "?";
    const look = mark === "!" ? { brow: strength, tilt: 0, cock: 0.15 }
      : mark === "?" ? { brow: 0, tilt: 0, cock: 0.5 * strength }
      : turn % every === 0 ? looks[(turn / every) % looks.length]
      : NEUTRAL;
    keys.push({ t: from - 0.08, ...look });
    if (mark === "?") keys.push({ t: from + (to - from) * 0.6, brow: strength, tilt: 0, cock: 0.3 * strength });
    // The word leaned on is the one that takes longest to say, for longer than its letters need.
    const leaned = said.reduce((best, each) => (each.to - each.from > best.to - best.from ? each : best));
    if (look === NEUTRAL && !flicked && leaned.to - leaned.from > 0.32 && leaned.from - from > 0.25) {
      flicked = true;
      keys.push({ t: leaned.from - 0.05, ...NEUTRAL, brow: flick }, { t: leaned.from + FLICK, ...NEUTRAL });
    }
    // Nobody holds a look through a long thought.
    if (!marked && look !== NEUTRAL && to - from > 2.6) keys.push({ t: from + 2.2, ...NEUTRAL });
  });
  keys.push({ t: (thoughts.at(-1)?.to ?? 0) + 0.35, ...NEUTRAL });
  return keys.sort((a, b) => a.t - b.t);
}

// While the other one talks: a look now and then, not all the time.
export function browsForListening({ n = 0, start, end }, { listening, listens } = STYLES.sly) {
  const length = end - start;
  // Lines take turns, so of each one's lines it is every other `n`.
  const turn = Math.floor(n / 2);
  if (length < 1.8 || turn % listens) return [{ t: 0, ...NEUTRAL }];
  const look = listening[(turn / listens) % listening.length];
  const from = Math.min(0.9, length * 0.3);
  return [{ t: 0, ...NEUTRAL }, { t: from, ...look }, { t: from + 1.9, ...NEUTRAL }];
}

export const browsAt = (keys, t) => keys.findLast((key) => key.t <= t) ?? NEUTRAL;
