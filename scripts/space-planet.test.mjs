// Run with: node scripts/space-planet.test.mjs
// Runs the claim logic against a pretend database and chain. Touches nothing real.
import assert from "node:assert/strict";
import { DECK, checkReport, replayPlanet, sealFor } from "../src/app/space-scene/geology.mjs";
import { BLOCKS_AHEAD, createPlanet } from "../src/lib/spacePlanetCore.mjs";

const later = () => new Promise((resolve) => setImmediate(resolve));

// Like Firestore: a transaction whose reads changed underneath it is run again, reads
// must come before writes, and update needs an existing document.
function fakeDb() {
  const docs = new Map();
  const versions = new Map();
  let retries = 0;
  const copy = (value) => structuredClone(value);
  const snap = (path) => ({ exists: docs.has(path), data: () => copy(docs.get(path)) });
  const write = (path, value) => {
    if (value === null) docs.delete(path);
    else docs.set(path, copy(value));
    versions.set(path, (versions.get(path) ?? 0) + 1);
  };
  return {
    docs,
    retries: () => retries,
    collection: (name) => ({
      doc: (id) => {
        const path = `${name}/${id}`;
        return { path, get: async () => (await later(), snap(path)), delete: async () => write(path, null) };
      },
    }),
    async runTransaction(run) {
      for (;;) {
        const seen = new Map();
        const writes = [];
        const result = await run({
          get: async ({ path }) => {
            assert.equal(writes.length, 0, "reads must come before writes");
            await later();
            seen.set(path, versions.get(path) ?? 0);
            return snap(path);
          },
          set: ({ path }, value) => writes.push([path, () => value]),
          update: ({ path }, value) => writes.push([path, () => {
            assert.ok(docs.has(path), `update of missing ${path}`);
            return { ...docs.get(path), ...value };
          }]),
        });
        await later();
        if ([...seen].some(([path, version]) => (versions.get(path) ?? 0) !== version)) {
          retries++;
          continue;
        }
        writes.forEach(([path, value]) => write(path, value()));
        return result;
      }
    },
  };
}

function setUp({ test = true } = {}) {
  const db = fakeDb();
  const world = { ms: 1_000_000 };
  const chain = {
    latest: async () => (await later(), Math.floor(world.ms / 200)),
    block: async (n) => {
      assert.ok(n <= world.ms / 200, "asked for a block that isn't mined");
      return { hash: `0xblock${n}`, timeMs: n * 200 };
    },
  };
  const planet = createPlanet({ db, chain, randomHex: () => "ab".repeat(32), planetId: "p", test, now: () => world.ms });
  return { db, world, planet };
}
const fails = (promise, code) => assert.rejects(promise, (error) => error.code === code);

// Nothing works before opening, and it opens once
{
  const { planet } = setUp();
  assert.deepEqual(await planet.view(), { open: false });
  await fails(planet.claim("ann", 3), "not-open");
  await planet.open();
  await fails(planet.open(), "already-open");
}

// One person, start to finish
{
  const { planet, world, db } = setUp();
  await planet.open();
  for (const bad of [-1, 50, 1.5, "3", undefined]) await fails(planet.claim("ann", bad), "bad-plot");
  const waiting = await planet.claim("ann", 7);
  assert.equal(waiting.report, null);
  assert.equal(waiting.block, world.ms / 200 + BLOCKS_AHEAD);
  await fails(planet.survey("ann"), "not-drawn");
  await fails(planet.claim("ann", 8), "one-each");
  assert.equal((await planet.claim("ann", 7)).block, waiting.block, "sending it twice is harmless");
  await fails(planet.claim("bob", 7), "taken");
  world.ms += 6000;
  const mine = await planet.mineFor("ann");
  assert.ok(checkReport(mine.report, (await planet.view()).seal));

  // The public sees the claim, but not the result, the owner or any secret
  let seen = JSON.stringify(await planet.view());
  for (const hidden of ["ann", mine.report.secret, "ab".repeat(32), "left"]) assert.ok(!seen.includes(hidden), hidden);
  assert.deepEqual((await planet.view()).finds, []);
  await fails(planet.disclose("ann"), "not-surveyed");
  await fails(planet.collect("ann"), "not-surveyed");
  await planet.survey("ann");
  await planet.survey("ann");
  assert.deepEqual((await planet.view()).finds, [mine.report.kg], "counted once");
  assert.equal((await planet.view()).plots[7].kg, undefined, "still private");
  await planet.disclose("ann");
  assert.equal((await planet.view()).plots[7].kg, mine.report.kg);
  assert.equal((await planet.collect("ann")).collectRequested, true);
  assert.equal(await planet.mineFor("nobody"), null);
  await fails(planet.reveal(), "not-finished");
  await planet.reset();
  assert.equal(db.docs.size, 0, "reset leaves nothing behind");
}

// A crowd: 120 people grab at 50 plots at once, several times over
{
  const { planet, world, db } = setUp();
  await planet.open();
  const people = Array.from({ length: 120 }, (_, i) => `p${i}`);
  for (let round = 0; round < 6; round++) {
    await Promise.allSettled(people.map((p, i) => planet.claim(p, (i * 13 + round * 7) % 50)));
    // The same person trying two plots in the same instant
    await Promise.allSettled([planet.claim("greedy", 10 + round), planet.claim("greedy", 30 + round)]);
    world.ms += 3000;
  }
  for (let plot = 0; plot < 50; plot++) await planet.claim(`late${plot}`, plot).catch(() => {});
  world.ms += 10_000;
  const view = await planet.view();
  assert.equal(Object.keys(view.plots).length, 50);
  assert.equal(view.claims, 50);

  // Everyone checks at once: every draw happens exactly once
  const everyone = [...people, "greedy", ...Array.from({ length: 50 }, (_, i) => `late${i}`)];
  const all = (await Promise.all(everyone.map((p) => planet.mineFor(p)))).filter(Boolean);
  assert.equal(all.length, 50);
  assert.equal(new Set(all.map((m) => m.plot)).size, 50);
  assert.deepEqual(all.map((m) => m.report.kg).sort((a, b) => a - b), [...DECK].sort((a, b) => a - b));
  assert.ok(all.every((m) => checkReport(m.report, view.seal)));
  await Promise.all(everyone.map((p) => planet.survey(p).catch(() => {})));
  assert.equal((await planet.view()).finds.reduce((a, b) => a + b, 0), 10000);
  assert.ok(db.retries() > 0, "the test really did cause collisions");

  // After the reveal, anyone can rebuild it from the public log
  await planet.reveal();
  const { revealed, seal, plots } = await planet.view();
  assert.equal(sealFor(revealed), seal);
  const claims = Object.entries(plots).sort((a, b) => a[1].number - b[1].number)
    .map(([plot, { block }]) => ({ plot: Number(plot), blockHash: `0xblock${block}` }));
  const rebuilt = replayPlanet({ master: revealed, seal, claims });
  for (const { plot, kg } of rebuilt) assert.equal(all.find((m) => m.plot === plot).report.kg, kg);
}

// A block that was mined too close to the claim is swapped for a later one
{
  const { planet, world, db } = setUp();
  await planet.open();
  const { block } = await planet.claim("ann", 1);
  db.docs.get("spaceClaims/p-1").claimedAt = block * 200; // as if saving took 5 seconds
  world.ms += 6000;
  const moved = await planet.mineFor("ann");
  assert.equal(moved.report, null);
  assert.ok(moved.block > block);
  assert.equal((await planet.view()).plots[1].block, moved.block, "and the public log says so");
  world.ms += 6000;
  assert.ok((await planet.mineFor("ann")).report);
}

// A real planet can't be wiped
{
  const { planet } = setUp({ test: false });
  await planet.open();
  await fails(planet.reset(), "not-a-test");
}
console.log("space planet: all checks passed");
