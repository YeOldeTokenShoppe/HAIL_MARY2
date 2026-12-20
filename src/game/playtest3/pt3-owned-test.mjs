// node src/game/playtest3/pt3-owned-test.mjs
// Ownership (pt3-owned.js) against a store made of a Map, shaped like pt3Server's dtx: every get before any set, sets applied together.
import assert from "node:assert/strict";
import { CATALOG, ITEM, ownedOf, grantIn, revokeIn, serialsOf, dropPick, mintIn } from "./pt3-owned.js";

const store = new Map();
// One transaction at a time, as Firestore gives it: a transaction that read what another has since written is run again.
let line = Promise.resolve();
const dtx = (fn) => (line = line.then(() => dtx1(fn), () => dtx1(fn)));
async function dtx1(fn) { const sets = []; let wrote = false;
  const out = await fn({ get: async (p) => { assert(!wrote, "a get after a set"); return store.has(p) ? structuredClone(store.get(p)) : null; }, set: (p, d) => { wrote = true; sets.push([p, structuredClone(d)]); } });
  for (const [p, d] of sets) store.set(p, d); return out; }
const grant = (u, i, o) => dtx((t) => grantIn(t, u, i, o)), revoke = (u, i, o) => dtx((t) => revokeIn(t, u, i, o));
const rejects = async (p, status) => { try { await p; } catch (e) { assert.equal(e.status, status); return; } assert.fail("should have been refused"); };

// a thing to own, for the trial only: the catalog itself has nothing for sale yet
const TEST = { id: "finish:trial", kind: "finish", name: "Trial finish" }; CATALOG.push(TEST); ITEM[TEST.id] = TEST;
const free = CATALOG.filter((i) => i.free).map((i) => i.id);

assert.deepEqual(ownedOf(null), free, "a guest owns the free items");
assert(free.includes("set:mxm"), "the first set is everyone's");

let r = await grant("user_A", TEST.id, { source: "purchase", ref: "pay_1", now: 1000 });
assert.equal(r.granted, true); assert(r.owned.includes(TEST.id));
assert.deepEqual(store.get("pt3Owned/user_A").items[TEST.id], { at: 1000, source: "purchase", ref: "pay_1" });
const ledger = () => [...store.keys()].filter((k) => k.startsWith("pt3Grants/")).length;
assert.equal(ledger(), 1);

r = await grant("user_A", TEST.id, { source: "purchase", ref: "pay_1", now: 2000 }); // the payment notice, delivered again
assert.equal(r.granted, false); assert.equal(ledger(), 1); assert.equal(store.get("pt3Owned/user_A").items[TEST.id].at, 1000);

await rejects(grant("user_B", TEST.id, { source: "purchase", ref: "pay_1" }), 409); // one payment, two accounts
assert.equal(store.has("pt3Owned/user_B"), false);

r = await grant("user_A", TEST.id, { source: "gift", now: 3000 }); // already owned, by another door: noted, nothing changes
assert.equal(r.granted, false); assert.equal(ledger(), 2); assert.equal(store.get("pt3Owned/user_A").items[TEST.id].source, "purchase");

r = await grant("user_A", "set:mxm", { source: "gift" }); // free: never written down
assert.equal(r.granted, false); assert.equal(ledger(), 2);

await rejects(grant("user_A", "finish:nope", { source: "gift" }), 400);
await rejects(grant("user_A", TEST.id, {}), 400);
await rejects(grant("", TEST.id, { source: "gift" }), 400);
await rejects(grant("a/b", TEST.id, { source: "gift" }), 400);

r = await revoke("user_A", TEST.id, { reason: "refund", ref: "pay_1", now: 4000 });
assert.equal(r.revoked, true); assert.deepEqual(r.owned, free); assert.equal(ledger(), 3);
r = await revoke("user_A", TEST.id, { reason: "refund" }); assert.equal(r.revoked, false); assert.equal(ledger(), 3);
r = await grant("user_A", TEST.id, { source: "purchase", ref: "pay_1" }); // a refunded payment does not grant again
assert.equal(r.granted, false); assert.deepEqual(r.owned, free);
r = await grant("user_A", TEST.id, { source: "purchase", ref: "pay_2" }); assert.equal(r.granted, true); // a new one does

store.get("pt3Owned/user_A").items["finish:retired"] = { at: 1, source: "gift", ref: null }; // an item since taken out of the catalog
assert(!ownedOf(store.get("pt3Owned/user_A")).includes("finish:retired"), "an item no longer in the catalog is not listed");

// ── editions ──
const shipped = ITEM["edition:mxm-1"]; assert(shipped && shipped.live === false, "the scaffolded edition is switched off");
assert.equal(dropPick({ owned: [null, null], rnd: () => 0 }), null, "nothing turns up while no edition is live");
await rejects(grant("user_A", "edition:mxm-1", { source: "gift" }), 400); // an edition is never granted
const ED = { id: "edition:trial", kind: "edition", name: "Trial edition", card: "the-card", run: 3, odds: 0.25, live: true }; CATALOG.push(ED); ITEM[ED.id] = ED;
const seq = (...xs) => { let i = 0; return () => xs[i++ % xs.length]; };
assert.equal(dropPick({ owned: [null, null], rnd: seq(0.9) }), null, "the odds were not met");
assert.deepEqual(dropPick({ owned: [null, null], rnd: seq(0.1, 0.6) }), { edition: ED.id, seat: 1 });
assert.deepEqual(dropPick({ owned: [null, null], rnd: seq(0.1, 0.6), holds: (seat, card) => card === "the-card" && seat === 0 }), { edition: ED.id, seat: 0 }, "only the seat that holds the card");
assert.equal(dropPick({ owned: [null, null], rnd: seq(0.1), holds: () => false }), null, "the card is on nobody's side");
assert.equal(dropPick({ owned: [null, null], minted: { [ED.id]: 3 }, rnd: seq(0) }), null, "the run is complete");
assert.deepEqual(dropPick({ owned: [null, null], rnd: seq(0.99), force: true }).edition, "edition:mxm-1", "forced, off production: the first edition, live or not");
let hits = 0; for (let i = 0; i < 20000; i++) if (dropPick({ owned: [null, null] }) ) hits++;
assert(hits > 4500 && hits < 5500, "about one game in four at odds 0.25: " + hits);

const mint = (u, room, now) => dtx((t) => mintIn(t, u, ED.id, { room, now }));
let m = await mint("user_A", "ROOM01", 10); assert.deepEqual(m, { minted: true, serial: 1, run: 3 });
assert.deepEqual(serialsOf(store.get("pt3Owned/user_A")), { [ED.id]: 1 }); assert(ownedOf(store.get("pt3Owned/user_A")).includes(ED.id));
assert(ownedOf(store.get("pt3Owned/user_A")).includes(TEST.id), "what the account already owned is kept");
assert.deepEqual(store.get(`pt3Copies/${ED.id}~1`), { edition: ED.id, serial: 1, owner: "user_A", at: 10, room: "ROOM01" });
m = await mint("user_A", "ROOM02", 11); assert.deepEqual(m, { minted: false, why: "owned" }); assert.equal(store.get(`pt3Editions/${ED.id}`).minted, 1); // one to an account
assert.equal(dropPick({ owned: [store.get("pt3Owned/user_A"), null], rnd: seq(0.1, 0.1) }).seat, 1, "it does not turn up for someone who has one");
assert.equal(dropPick({ owned: [store.get("pt3Owned/user_A"), store.get("pt3Owned/user_A")], rnd: seq(0) }), null);
assert.equal((await mint("user_B", "ROOM03", 12)).serial, 2); assert.equal((await mint("user_C", "ROOM04", 13)).serial, 3);
m = await mint("user_D", "ROOM05", 14); assert.deepEqual(m, { minted: false, why: "complete" }); assert.equal(store.has("pt3Owned/user_D"), false); // 3 of 3: no fourth
assert.equal([...store.keys()].filter((k) => k.startsWith("pt3Copies/")).length, 3);
// two tables settle at the same moment: each number goes out once
store.delete(`pt3Editions/${ED.id}`); for (const k of [...store.keys()]) if (k.startsWith("pt3Copies/")) store.delete(k);
const both = await Promise.all([mint("user_E", "ROOM06", 15), mint("user_F", "ROOM07", 16)]); assert.deepEqual(both.map((x) => x.serial).sort(), [1, 2]);

console.log("pt3-owned: ok");
