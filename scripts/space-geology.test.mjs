// Run with: node scripts/space-geology.test.mjs
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  DECK, FIELD_TOTAL, GRADES, POT_USD, checkReport, drawCore, drawReport, gradeOf, replayPlanet,
  sealFor, valueOf,
} from "../src/app/space-scene/geology.mjs";

const sha = (s) => createHash("sha256").update(s).digest("hex");
const master = "test-master";
const seal = sealFor(master);

function play(secret, tag, count = 50) {
  let left = [...DECK];
  const reports = [];
  for (let n = 1; n <= count; n++) {
    const plot = (n * 7) % 50;
    const report = drawReport({
      master: secret, claimNumber: n, plot, blockNumber: 1000 + n, blockHash: sha(`${tag}:${n}`), left,
    });
    left = left.filter((kg) => kg !== report.kg);
    reports.push(report);
  }
  return { reports, left };
}

// The deck: 50 different deposits, and it pays out exactly the pot
assert.equal(new Set(DECK).size, 50);
assert.equal(DECK.reduce((a, b) => a + b, 0), FIELD_TOTAL);
assert.equal(DECK.reduce((sum, kg) => sum + Math.round(valueOf(kg) * 100), 0), POT_USD * 100);
assert.deepEqual(GRADES.map((_, g) => DECK.filter((kg) => gradeOf(kg) === g).length), [20, 15, 10, 4, 1]);

// However the luck falls, 50 claims empty the deck exactly once
for (let i = 0; i < 40; i++) {
  const { reports, left } = play(master, `game ${i}`);
  assert.equal(left.length, 0);
  assert.deepEqual(reports.map((r) => r.kg).sort((a, b) => a - b), [...DECK].sort((a, b) => a - b));
}

// Genuine reports pass; anything altered fails
const { reports } = play(master, "main");
for (const report of reports) {
  assert.ok(checkReport(report, seal), `claim ${report.claimNumber}`);
  const bad = [
    { kg: DECK.find((kg) => kg !== report.kg) },
    { coreSeed: sha("no") },
    { secret: sha("no") },
    { path: report.path.slice(1) },
    { left: report.left.slice(1) },
    { claimNumber: (report.claimNumber % 50) + 1 },
  ];
  for (const change of bad) assert.ok(!checkReport({ ...report, ...change }, seal), JSON.stringify(change).slice(0, 60));
  assert.ok(!checkReport(report, sha("other seal")));
}
// A different block or plot is a different draw
const same = reports.filter((r) => checkReport({ ...r, blockHash: sha("another block") }, seal));
assert.equal(same.length, 0);
assert.equal(reports.filter((r) => checkReport({ ...r, plot: (r.plot + 1) % 50 }, seal)).length, 0);

// The final reveal rebuilds the planet from the public log
const claims = reports.map(({ plot, blockHash }) => ({ plot, blockHash }));
assert.deepEqual(replayPlanet({ master, seal, claims }), reports.map(({ plot, kg }) => ({ plot, kg })));
assert.equal(replayPlanet({ master: "another", seal, claims }), null);

// Core drawings are complete and add up
for (const report of [...reports, ...play("second", "cores").reports]) {
  const { layers } = drawCore(report);
  assert.equal(layers[0].from, 0);
  assert.equal(layers.at(-1).to, 1);
  layers.forEach((l, k) => {
    assert.ok(l.to > l.from);
    if (k) assert.equal(l.from, layers[k - 1].to);
  });
  assert.equal(layers.reduce((sum, l) => sum + (l.kg ?? 0), 0), report.kg);
}

// Claiming early or late is equally lucky: the motherlode turns up evenly across the
// 50 claims (chi-squared, 49 degrees of freedom)
const runs = 1500;
const hits = Array(50).fill(0);
for (let i = 0; i < runs; i++) {
  const all = Array.from({ length: 50 }, (_, n) => ({ plot: n, blockHash: sha(`luck ${i}:${n}`) }));
  hits[replayPlanet({ master, seal, claims: all }).findIndex((r) => r.kg === 2500)]++;
}
const chi = hits.reduce((sum, n) => sum + (n - runs / 50) ** 2 / (runs / 50), 0);
assert.ok(chi < 85.4, `motherlode spread looks uneven: ${chi}`); // 1 in 1,000 by chance
console.log(`space geology: all checks passed (spread ${chi.toFixed(1)}, expected about 49)`);
