// node --test scripts/tour-guide.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { lineOf } from "../src/lib/tourGuide.js";
import { TOUR_LINES, TOUR_TAKES } from "../src/lib/tourLines.js";

// A make-believe take: every letter lasts 0.05 s, and there is half a second of silence between lines.
function pretend(take) {
  const characters = [...take.text], starts = [], ends = [], loud = [];
  let t = 0;
  for (const letter of characters) {
    const long = letter === "\n" ? 0.25 : 0.05;
    starts.push(t);
    if (letter !== "\n") loud.push([t, t + long]);
    t += long;
    ends.push(t);
  }
  const sampleRate = 8000;
  const sound = new Float32Array(Math.ceil(t * sampleRate));
  for (const [a, b] of loud) sound.fill(0.5, Math.round(a * sampleRate), Math.round(b * sampleRate));
  return {
    recording: { alignment: { characters, character_start_times_seconds: starts, character_end_times_seconds: ends } },
    buffer: { sampleRate, duration: t, getChannelData: () => sound },
  };
}

test("each line is cut from its take whole, in order, without its neighbours", () => {
  for (const take of TOUR_TAKES) {
    const { recording, buffer } = pretend(take);
    let last = 0;
    for (const line of TOUR_LINES.filter((one) => one.take === take.audio)) {
      const { alignment, expressions, part } = lineOf(recording, take, line);
      assert.equal(alignment.characters.join(""), line.text);
      const [from, to] = part(buffer);
      assert.ok(Math.abs(from - last) < 1e-9, `${line.id} starts where the last one stopped`);
      assert.ok(from <= alignment.character_start_times_seconds[0] && to >= alignment.character_end_times_seconds.at(-1), `${line.id} is whole`);
      assert.ok(expressions.every(({ t }) => t >= from && t <= to), `${line.id} faces`);
      last = to;
    }
    assert.ok(Math.abs(last - buffer.duration) < 1e-9);
  }
});

test("no directions are left in what is shown", () => {
  for (const { text } of TOUR_LINES) assert.doesNotMatch(text, /[[\]]/);
});
