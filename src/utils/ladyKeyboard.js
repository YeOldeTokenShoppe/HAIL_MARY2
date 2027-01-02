// The keyboard on Our Lady's phone while She types a reply on /illumin80.
// WatchlistPhoneTexture draws it and handRig moves Her finger, both from the same clock,
// so the key that lights up is the one under Her fingertip.
// Positions are in the phone screen's own pixels: 640 wide, 1280 tall.

export const TYPING_PER_SECOND = 28; // how fast Her words appear; the page waits for this too
export const TYPING_DELAY = 500; // ms for the keyboard to slide up first
const PRESSES_PER_SECOND = 5.5; // how often Her finger lands. One per letter would be a blur

export const KEYBOARD_TOP = 685; // higher than on a real phone: the page crops the bottom of the screen
const ROW_STEP = 70;
const KEY_HEIGHT = 58;
const GAP = 8;
const UNIT = (640 - 16 + GAP) / 10; // one letter key, with its gap

export const KEYS = [];
const addRow = (row, startX, keys) => {
  let x = startX;
  for (const [id, label, units] of keys) {
    const w = units * UNIT - GAP;
    KEYS.push({ id, label, x, y: KEYBOARD_TOP + 14 + row * ROW_STEP, w, h: KEY_HEIGHT });
    x += units * UNIT;
  }
};
const letters = (s) => [...s].map((c) => [c, c, 1]);
addRow(0, 8, letters('qwertyuiop'));
addRow(1, 8 + UNIT / 2, letters('asdfghjkl'));
addRow(2, 8, [['shift', '⇧', 1.5], ...letters('zxcvbnm'), ['delete', '⌫', 1.5]]);
addRow(3, 8, [['123', '123', 1.5], [' ', '', 5.5], ['.', '.', 1], ['send', '↑', 2]]);

const byId = Object.fromEntries(KEYS.map((key) => [key.id, key]));

function keyFor(char) {
  if (!char || /\s/.test(char)) return byId[' '];
  const plain = char.normalize('NFD')[0].toLowerCase();
  if (byId[plain]) return byId[plain];
  if (/[\p{P}\p{S}]/u.test(char)) return byId['.'];
  // Scripts without a key here (日本語, हिन्दी, العربية): a steady stand-in per character
  return byId['qwertyuiopasdfghjklzxcvbnm'[char.codePointAt(0) % 26]];
}

let typing = null; // { text, start }

export function startTyping(text) {
  typing = { text, start: Date.now() + TYPING_DELAY };
}
export function stopTyping() {
  typing = null;
}

// How many characters are on screen so far
export function typedCount() {
  return typing ? Math.max(0, Math.floor(((Date.now() - typing.start) / 1000) * TYPING_PER_SECOND)) : 0;
}

// { key, down } for this moment, or null when She isn't typing
export function currentPress() {
  if (!typing || Date.now() < typing.start) return null;
  const beat = ((Date.now() - typing.start) / 1000) * PRESSES_PER_SECOND;
  const index = Math.floor((Math.floor(beat) / PRESSES_PER_SECOND) * TYPING_PER_SECOND);
  const phase = beat % 1;
  const after = index - typing.text.length;
  if (after >= 0) return after < TYPING_PER_SECOND * 0.5 ? { key: byId.send, down: phase > 0.3 && phase < 0.85 } : null;
  // Travel first, then press
  return { key: keyFor(typing.text[index]), down: phase > 0.35 && phase < 0.85 };
}
