// node --test scripts/talking-face-cues.test.mjs
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { cuesFromAlignment, estimateAlignment, mouthAt } from "../src/lib/talkingFace/cues.mjs";

const LEAD = 0.04;
const middleOf = (alignment, i) =>
  (alignment.character_start_times_seconds[i] + alignment.character_end_times_seconds[i]) / 2 - LEAD;

test("lips shut on every m, b and p, and open on every a", () => {
  const text = "step right up, buy my map";
  const alignment = estimateAlignment(text);
  const cues = cuesFromAlignment(alignment);
  [...text].forEach((letter, i) => {
    const { open } = mouthAt(cues, middleOf(alignment, i));
    if ("mbp".includes(letter)) assert.ok(open < 1e-6, `${letter} at ${i} is open ${open}`);
    if (letter === "a") assert.ok(open > 0.99);
  });
});

test("the mouth is shut before and after the line", () => {
  const cues = cuesFromAlignment(estimateAlignment("aaa"));
  assert.equal(mouthAt(cues, -1).open, 0);
  assert.equal(mouthAt(cues, 99).open, 0);
  assert.equal(mouthAt([], 0).open, 0);
});

test("every acting cue names real words, in order, and a real expression", async () => {
  const { CHARACTERS } = await import("../src/lib/talkingFace/vendorFace.js");
  const { EXPRESSIONS } = await import("../src/lib/talkingFace/performer.js");
  const source = await readFile(new URL("../src/lib/vendorSitePal.js", import.meta.url), "utf8");
  const { TRADE_SPEAKERS } = await import("../src/lib/tradeLines.js");
  const written = [
    ...Object.values((await import("../src/lib/crewLines.js")).CREW_LINES).flat(),
    ...Object.values(TRADE_SPEAKERS).flatMap(({ lines, greetings }) => [...lines, ...greetings.lobby]),
  ];
  for (const [name, cues] of Object.values(CHARACTERS).flatMap(({ acting }) => Object.entries(acting))) {
    const text = source.match(new RegExp(`audio: "${name}", text: "([^"]+)"`))?.[1] ?? written.find(({ audio }) => audio === name)?.text;
    assert.ok(text, `${name} is a greeting`);
    let last = -1;
    for (const [words, expression] of cues) {
      const at = text.indexOf(words);
      assert.ok(at > last, `"${words}" in ${name}`);
      assert.ok(EXPRESSIONS[expression], expression);
      last = at;
    }
  }
});

test("captions keep every word, stay short, and never overlap", async () => {
  const { captionsFor, onScreen } = await import("../src/lib/talkingFace/captions.mjs");
  const { VENDOR_SITEPAL_CONFIG } = await import("../src/lib/vendorSitePal.js");
  const lines = Object.values(VENDOR_SITEPAL_CONFIG).flatMap(({ greetings, sermons, lines }) => [...Object.values(greetings ?? {}).flat(), ...(sermons ?? []), ...(lines ?? [])]);
  assert.ok(lines.length > 100);
  for (const { text } of lines) {
    const { character_start_times_seconds: starts, character_end_times_seconds: ends } = estimateAlignment(text);
    const captions = captionsFor(text, starts, ends);
    assert.equal(captions.map((c) => c.text).join(" "), onScreen(text));
    captions.forEach((c, i) => {
      assert.ok(c.text.length <= 72, c.text);
      assert.ok(c.to > c.from && (i === 0 || c.from >= captions[i - 1].to - 1e-9), c.text);
    });
  }
});

test("Spanish captions cover every vendor and keep time with the voice", async () => {
  const { captionsFor, sentencesOf, translatedCaptions } = await import("../src/lib/talkingFace/captions.mjs");
  const { VENDOR_SITEPAL_CONFIG } = await import("../src/lib/vendorSitePal.js");
  const { default: spanish } = await import("../src/lib/talkingFace/captions/es.js");
  const { tacos, crew, ...vendors } = VENDOR_SITEPAL_CONFIG; // retired; shown in speech bubbles
  const lines = Object.values(vendors).flatMap(({ greetings, sermons, lines }) => [...Object.values(greetings ?? {}).flat(), ...(sermons ?? []), ...(lines ?? [])]);
  for (const { audio, text } of lines) {
    const translation = spanish[text];
    assert.ok(translation, `${audio} has no Spanish, or its English changed`);
    assert.equal(sentencesOf(translation).length, sentencesOf(text).length, audio);
    const { character_start_times_seconds: starts, character_end_times_seconds: ends } = estimateAlignment(text);
    const captions = translatedCaptions(text, starts, ends, translation);
    assert.equal(captions.map((c) => c.text).join(" "), translation);
    captions.forEach((c, i) => {
      assert.ok(c.text.length <= 72, c.text);
      assert.ok(c.to > c.from && (i === 0 || c.from >= captions[i - 1].to - 1e-9), c.text);
    });
    assert.ok(Math.abs(captions.at(-1).to - captionsFor(text, starts, ends).at(-1).to) < 0.01, audio);
  }
  assert.equal(Object.keys(spanish).length, lines.length, "a translation is left over from an old line");
});

test("a vendor says every line before repeating one, for regulars too", async () => {
  const { VENDOR_SITEPAL_CONFIG, pickGreeting } = await import("../src/lib/vendorSitePal.js");
  const store = new Map();
  globalThis.window = { localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) } };
  try {
    const { crew, ...vendors } = VENDOR_SITEPAL_CONFIG;
    for (const [id, config] of Object.entries(vendors)) {
      const { returning, frequent } = config.greetings;
      const next = () => pickGreeting(id, config).audio;
      assert.match(next(), /_first_/);
      const all = [...returning, ...frequent].map(({ audio }) => audio);
      const said = all.map(next);
      assert.deepEqual([...said].sort(), [...all].sort(), id);
      const again = all.map(next);
      assert.deepEqual([...again].sort(), [...all].sort(), id);
      assert.notEqual(again[0], said.at(-1), id);
    }
  } finally {
    delete globalThis.window;
  }
});

test("the rig foreman has something to say over every report line", async () => {
  const { readFile } = await import("node:fs/promises");
  const { CREW_LINES } = await import("../src/lib/crewLines.js");
  const page = await readFile(new URL("../src/app/hailmary/page.js", import.meta.url), "utf8");
  const start = page.indexOf("const kinds = [];");
  const report = page.slice(start, page.indexOf("window.__hmBriefing = {", start));
  const said = report.split("\n").flatMap((row) => row.match(/\bsay\([`"o].*/)?.[0] ?? []);
  assert.ok(said.length > 25);
  const last = [...report.matchAll(/"(?:yes|no|thoughtful)"(?:\)?), ([^;]*?)\);/g)].map((m) => m[1]);
  const kinds = new Set(last.flatMap((end) => [...end.matchAll(/(?:^|\? |: )"([a-zA-Z]+)"/g)].map((m) => m[1])));
  assert.ok(kinds.size > 20, [...kinds].join());
  for (const kind of kinds) assert.ok(CREW_LINES[kind]?.length, kind);
  const names = Object.values(CREW_LINES).flat().map(({ audio }) => audio);
  assert.equal(new Set(names).size, names.length);
});

test("the wheel's number is read from its angle, and she has a line for each", async () => {
  const { readFile } = await import("node:fs/promises");
  const { VENDOR_SITEPAL_CONFIG } = await import("../src/lib/vendorSitePal.js");
  const source = await readFile(new URL("../src/components/PrizeWheelController.jsx", import.meta.url), "utf8");
  const from = source.indexOf("const NUMBERS"), to = source.indexOf("const under");
  const numberAt = new Function(`${source.slice(from, to).replace("export ", "")} return numberAt;`)();
  // Seen on the real wheel.
  assert.deepEqual([-148.9, 18, -93.2, -90 + 18, 0, 36, 72, 108, 144, 180, -36].map(numberAt), [50, "line", 20, 80, 100, 60, 90, 40, 70, 30, 10]);
  const names = VENDOR_SITEPAL_CONFIG.promos.lines.map(({ audio }) => audio);
  for (const n of [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, "line"]) assert.ok(names.includes(`promos_wheel_${n}`), n);
});

test("directions to the voice are left out of the words and their timing", async () => {
  const { alignmentWithoutTags, withoutTags } = await import("../src/lib/talkingFace/cues.mjs");
  const said = "[warmly] Mind your wallet. [long pause] [wryly] I would.";
  const characters = [...said];
  const times = characters.map((_, i) => i);
  const clean = alignmentWithoutTags({ characters, character_start_times_seconds: times, character_end_times_seconds: times.map((t) => t + 1) });
  assert.equal(clean.characters.join(""), "Mind your wallet. I would.");
  assert.equal(withoutTags(said), "Mind your wallet. I would.");
  assert.equal(clean.character_start_times_seconds[18], said.indexOf("I would"));
  assert.equal(clean.character_end_times_seconds.length, clean.characters.length);
});
