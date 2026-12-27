// Run with: node scripts/space-crew.test.mjs
import assert from "node:assert/strict";
import { AWAY_AFTER_MS, MOST_SHOWN, createCrew } from "../src/lib/spaceCrewCore.mjs";

const docs = new Map();
const snap = (id) => ({ exists: docs.has(id), data: () => structuredClone(docs.get(id)) });
const db = {
  collection: () => ({
    doc: (id) => ({ id, delete: async () => docs.delete(id) }),
    where: (field, op, value) => ({
      orderBy: () => ({
        limit: (n) => ({
          get: async () => ({
            docs: [...docs.keys()].map(snap).filter((d) => d.data()[field] > value)
              .sort((a, b) => b.data().seen - a.data().seen).slice(0, n),
          }),
        }),
      }),
    }),
  }),
  runTransaction: (run) => run({ get: async ({ id }) => snap(id), set: ({ id }, value) => docs.set(id, value) }),
};
let ms = 1_000_000;
const crew = createCrew({ db, planetId: "p", publicId: (id) => `pub-${id.length}-${id.at(-1)}`, now: () => ms });
const ok = { plot: 3, suit: 0, trim: 1 };

assert.equal(await crew.update("user_ann", ok), true);
assert.deepEqual(await crew.list(), [{ id: "pub-8-n", ...ok, emote: null, face: null, place: null }]);
assert.ok(!JSON.stringify(await crew.list()).includes("user_ann"), "account ids stay private");

ms += 1000;
await crew.update("user_ann", { ...ok, face: "forged" }, "real");
assert.equal((await crew.list())[0].face, "real", "a browser can't choose its own face id");

for (const bad of [{ plot: 50 }, { plot: -1 }, { plot: "3" }, { suit: 99 }, { trim: null }, { emote: "<b>hi</b>" }, { to: "pub-8-n" }, { emote: "flip", to: "pub-8-n" }, { emote: "wave", to: 7 }, { place: [1, 1, 1] }, { place: [1, 0] }, { place: [null, 0, 1] }, { place: "here" }, { emote: "wave", to: "x".repeat(99) }]) {
  ms += 1000;
  assert.equal(await crew.update("user_ann", { ...ok, ...bad }), false, JSON.stringify(bad));
}
ms += 1000;
assert.equal(await crew.update("user_ann", { ...ok, emote: "flip" }), true);
assert.equal(await crew.update("user_ann", ok), false, "too fast");
const flippedAt = ms;
ms += 1000;
await crew.update("user_ann", ok);
assert.deepEqual((await crew.list())[0].emote, { name: "flip", at: flippedAt, to: null }, "late arrivals still see it");

ms += 1000;
await crew.update("user_ann", { ...ok, place: [0.6, 0, 0.8] });
assert.deepEqual((await crew.list())[0].place, [0.6, 0, 0.8]);
ms += 1000;
await crew.update("user_ann", ok);
assert.equal((await crew.list())[0].place, null, "back to floating");

ms += 1000;
await crew.update("user_ann", { ...ok, emote: "wave", to: "pub-8-b" });
assert.equal((await crew.list())[0].emote.to, "pub-8-b");

ms += AWAY_AFTER_MS + 1;
assert.deepEqual(await crew.list(), [], "closing the page makes you disappear");
for (let i = 0; i < 40; i++) await crew.update(`user_${i}`, ok);
assert.equal((await crew.list()).length, MOST_SHOWN);
await crew.leave("user_39");
assert.equal(docs.has("p-user_39"), false);
console.log("space crew: all checks passed");
