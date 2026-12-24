// Run with: node scripts/space-comms.test.mjs
import assert from "node:assert/strict";
import {
  FREE_PER_DAY, MAX_MESSAGE, cleanTurns, createAllowance, isCrew, missionStatus, systemPrompt,
} from "../src/lib/spaceCommsCore.mjs";

// The daily limit, with transactions run one at a time as Firestore would settle them
const docs = new Map();
let turn = Promise.resolve();
const snap = (id) => ({ exists: docs.has(id), data: () => ({ ...docs.get(id) }) });
const db = {
  collection: () => ({ doc: (id) => ({ id, get: async () => snap(id) }) }),
  runTransaction: (run) =>
    (turn = turn.then(() => run({ get: async ({ id }) => snap(id), set: ({ id }, value) => docs.set(id, value) }))),
};
let ms = Date.UTC(2026, 11, 24, 23, 59);
const allowance = createAllowance({ db, now: () => ms });
assert.equal(await allowance.left("ann"), FREE_PER_DAY);
const burst = await Promise.all(Array.from({ length: 25 }, () => allowance.take("ann")));
assert.equal(burst.filter((left) => left !== null).length, FREE_PER_DAY, "a burst can't get past the limit");
assert.equal(await allowance.left("ann"), 0);
assert.equal(await allowance.giveBack("ann"), 1);
assert.equal(await allowance.take("bob"), FREE_PER_DAY - 1, "limits are per person");
ms += 2 * 60_000;
assert.equal(await allowance.left("ann"), FREE_PER_DAY, "and start again the next day");

// Conversations from the browser are tidied before they go anywhere
assert.equal(cleanTurns("nope"), null);
assert.equal(cleanTurns([{ role: "assistant", content: "hi" }]), null);
assert.equal(cleanTurns([{ role: "user", content: " \u0000 " }]), null);
const long = cleanTurns([{ role: "system", content: "x".repeat(999) }]);
assert.deepEqual([long[0].role, long[0].content.length], ["user", MAX_MESSAGE]);
const many = cleanTurns(Array.from({ length: 41 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: `${i}` })));
assert.ok(many.length <= 12 && many[0].role === "user" && many.at(-1).content === "40");
assert.equal(cleanTurns([{ role: "user", content: "a" }, { role: "user", content: "b" }]).length, 1);

// They know the visitor's own result, and never anyone else's
assert.ok(isCrew("gr80") && isCrew("connor") && !isCrew("constructor") && !isCrew(undefined));
const view = { open: true, claims: 3, finds: [150], plots: { 4: { number: 1, block: 9 }, 7: { number: 2, block: 9 } } };
const status = missionStatus({ view, mine: { plot: 7, surveyed: true, public: false, report: { kg: 150, secret: "s3cret" } } });
assert.match(status, /plot 8/);
assert.match(status, /150 kg \(Pocket\)/);
assert.match(status, /\$7\.50 of a \$500/);
assert.doesNotMatch(status, /plot 5|s3cret/);
const undrilled = missionStatus({ view, mine: { plot: 7, surveyed: false, public: false, report: { kg: 2500 } } });
assert.doesNotMatch(undrilled, /2500|Motherlode\)/, "no spoilers before they've drilled");
assert.match(missionStatus({ view: { open: false }, mine: null }), /preview/);
assert.match(systemPrompt("connor", status), /CONNOR[\s\S]*MISSION STATUS/);
console.log("space comms: all checks passed");
