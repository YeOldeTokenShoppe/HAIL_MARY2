// Splits a recorded line into short captions, each timed to when its words are spoken.

const LONGEST = 72; // letters on screen at once
const SHORTEST = 0.75; // seconds; anything quicker joins the phrase after it

// The scripts are spelled for the voice. This is how it should look.
export const onScreen = (text) => text.replaceAll("R-Lady", "RL80");

// Good words to start a caption on, and bad ones to end on, in English and Spanish.
const JOINS = /^(and|but|or|that|which|who|when|because|before|until|in|into|on|for|with|to|y|pero|que|quien|cuando|porque|antes|hasta|en|con|para|por|donde) /;
const DANGLES = /(^| )(a|an|the|of|to|and|but|or|is|in|my|your|his|her|its|not|that|past|into|un|una|el|la|los|las|de|del|al|y|o|que|mi|tu|su|no|es|se|en|con|por|para|más|lo|le)$/i;

// Breaks a long sentence near its middle, at a pause if there is one.
function halve(text, from, to) {
  if (to - from <= LONGEST) return [[from, to]];
  const middle = (from + to) / 2;
  let best = null;
  for (let i = from + 12; i < to - 12; i++) {
    if (text[i] !== " ") continue;
    const pause = /[,;:—]/.test(text[i - 1]);
    const joins = JOINS.test(text.slice(i + 1));
    const dangles = DANGLES.test(text.slice(from, i));
    const score = Math.abs(i - middle) - (pause ? 30 : joins ? 10 : 0) + (dangles ? 25 : 0);
    if (!best || score < best.score) best = { i, score };
  }
  if (!best) return [[from, to]];
  return [...halve(text, from, best.i), ...halve(text, best.i + 1, to)];
}

// Where each sentence starts and ends in the text.
export function sentencesOf(text) {
  return [...text.matchAll(/[^.!?]+[.!?]+["'”’]*|[^.!?]+$/g)].flatMap(({ index, 0: found }) => {
    const from = index + found.length - found.trimStart().length;
    return found.trim() ? [[from, index + found.trimEnd().length]] : [];
  });
}

// Captions in another language, under the same recording. Each translated sentence takes the time
// of the spoken one, so a translation needs as many sentences as the original (the tests check).
export function translatedCaptions(text, starts, ends, translation) {
  const spoken = sentencesOf(text);
  const shown = sentencesOf(translation);
  const pairs = spoken.length === shown.length ? shown.map((to, i) => [spoken[i], to]) : [[[0, text.length], [0, translation.length]]];
  const from = [], to = [];
  for (const [[a, b], [c, d]] of pairs) {
    const begin = starts[a], each = (ends[b - 1] - begin) / (d - c);
    for (let i = c; i < d; i++) {
      from[i] = begin + (i - c) * each;
      to[i] = from[i] + each;
    }
  }
  return captionsFor(translation, from, to);
}

// `starts` and `ends` are the time of each letter. Returns [{ text, from, to }] in seconds.
export function captionsFor(text, starts, ends) {
  const sentences = sentencesOf(text);
  const spans = [];
  sentences.forEach(([from, to], i) => {
    const before = spans.at(-1);
    // A quick "Ah." joins what follows. A quick last word is usually the joke, so it stays alone.
    const quick = before && starts[before[1] - 1] - starts[before[0]] < SHORTEST;
    if (quick && before[2] === i - 1 && to - before[0] <= LONGEST) spans[spans.length - 1] = [before[0], to, i];
    else spans.push([from, to, i]);
  });
  const parts = spans.flatMap(([from, to]) => halve(text, from, to));
  return parts.map(([from, to], i) => ({
    text: onScreen(text.slice(from, to)),
    from: starts[from] - 0.05,
    // Stays up until the next one, so captions don't blink off between words.
    to: i < parts.length - 1 ? starts[parts[i + 1][0]] - 0.05 : ends.at(-1) + 0.4,
  }));
}

export const captionAt = (captions, time) => captions.find(({ from, to }) => time >= from && time < to)?.text ?? "";
