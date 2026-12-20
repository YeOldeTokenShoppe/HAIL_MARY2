// OWNERSHIP (2026-12-19): what a signed-in player owns, kept by the server and nowhere else.
// This is the ground every paid or gifted thing stands on: a set, a card finish, a card back, a table skin, a voice pack, a pass.
// It is NOT the Binder. The Binder is what a player has earned by playing, and lives in their browser; this is what an account
// has been GIVEN or has BOUGHT, and a browser can neither read another player's nor write its own.
//
// Two kinds of document, both written only by the server (src/lib/pt3Server.js: grant, revoke) through the admin SDK:
//   pt3Owned/{clerkUserId}   { items: { [itemId]: { at, source, ref } }, updatedAt }     what the account owns now
//   pt3Grants/{grantId}      { kind: "grant" | "revoke", userId, item, source, ref, at }  every change, kept for good
// An item is owned or it is not: there is no count. Granting one already owned changes nothing.
//
// A GRANT HAPPENS ONCE. A grant that comes with a reference (a payment id, a transaction hash, a gift code) is filed under that
// reference, so a payment notice delivered twice grants once, and one payment cannot be claimed by two accounts.
//
// This file has no imports, so the trial (pt3-owned-test.mjs) can run it against a store made of a Map.

// THE CATALOG: everything that can be owned. `free` items belong to everyone, signed in or not, and are never written down.
// Add a line here before anything can be granted: an id that is not listed cannot be owned.
// kind: "set" | "finish" | "back" | "skin" | "voice" | "pass" | "edition"
//
// AN EDITION (2026-12-19; Michelle: "an alt-art serialized card ... randomly distributed when the cards are shuffled") is a numbered
// run of a card in special artwork: `run` copies, ever, each with its own number. It is never granted or sold: it TURNS UP in a
// ranked game (dropPick, at the deal) and is kept by finishing that game (mintIn, when the game is settled). One to an account.
//   card   the key of the card it is the special artwork of (designs.js), or null while that is undecided: with a card named, it
//          can only turn up for the player whose side of the shuffle holds that card
//   run    how many copies there will ever be. Do not raise it once one has been kept: the number is the promise
//   odds   the chance, each ranked game, that one turns up (0.05 is one game in twenty)
//   live   false until the artwork is in and the run is open. Nothing turns up while it is false
export const CATALOG = [
  { id: "set:mxm", kind: "set", name: "Mater ex Machina", free: true }, // the first set: everyone's
  { id: "edition:mxm-1", kind: "edition", name: "Mater ex Machina special edition", card: null, run: 80, odds: 0.05, live: false }, // SCAFFOLD: the name, card, odds and `live` wait on the artwork
];
export const ITEM = Object.fromEntries(CATALOG.map((i) => [i.id, i]));

const fail = (status, error) => Object.assign(new Error(error), { status });
const idPart = (s) => String(s).replace(/[^A-Za-z0-9_.:-]/g, "_").slice(0, 120);
const cleanUser = (userId) => { const u = String(userId || ""); if (!/^[A-Za-z0-9_-]{3,80}$/.test(u)) throw fail(400, "no account to give that to"); return u; };
// Where a grant is filed: under its reference when it has one (whoever it is for), otherwise under the account.
export const grantId = (userId, item, source, ref) => [idPart(source), idPart(ref || userId), idPart(item)].join("~");

// What an account owns, as a list of ids: the free items, and those written in its document that are still in the catalog.
export function ownedOf(doc) { const mine = (doc && doc.items) || {}; return CATALOG.filter((i) => i.free || mine[i.id]).map((i) => i.id); }

// grantIn(tx, userId, item, { source, ref?, now? }): inside a transaction (`tx` is pt3Server's dtx: get before set).
// source says which door it came through ("purchase", "gift", "pass", "token-tier", "dev"); ref is that door's own id for it.
// Answers { granted, owned }: `granted` is false when nothing changed (already owned, free, or this reference was used before).
export async function grantIn({ get, set }, userId, item, { source, ref = null, now = Date.now() } = {}) {
  const uid = cleanUser(userId), it = ITEM[item];
  if (!it) throw fail(400, "there is no such item");
  if (it.kind === "edition") throw fail(400, "an edition is not granted: it turns up in a ranked game");
  if (!source) throw fail(400, "a grant has to say where it came from");
  const gid = grantId(uid, item, source, ref);
  const [doc, prior] = await Promise.all([get(`pt3Owned/${uid}`), get(`pt3Grants/${gid}`)]);
  if (prior && prior.userId !== uid) throw fail(409, "that has already been used by another account");
  if (it.free || prior) return { granted: false, owned: ownedOf(doc) }; // said twice, done once
  const items = { ...((doc && doc.items) || {}) }, had = !!items[item];
  if (!had) items[item] = { at: now, source, ref: ref || null };
  const next = { items, updatedAt: now };
  set(`pt3Grants/${gid}`, { kind: "grant", userId: uid, item, source, ref: ref || null, at: now, had });
  set(`pt3Owned/${uid}`, next);
  return { granted: !had, owned: ownedOf(next) };
}

// revokeIn(tx, userId, item, { reason, ref?, now? }): take an item back (a refund, a mistake). The record of it is kept.
export async function revokeIn({ get, set }, userId, item, { reason = "", ref = null, now = Date.now() } = {}) {
  const uid = cleanUser(userId);
  const doc = await get(`pt3Owned/${uid}`);
  if (!doc || !doc.items || !doc.items[item]) return { revoked: false, owned: ownedOf(doc) };
  const items = { ...doc.items }, was = items[item]; delete items[item];
  const next = { items, updatedAt: now };
  set(`pt3Grants/${["revoke", idPart(uid), idPart(item), now.toString(36)].join("~")}`, { kind: "revoke", userId: uid, item, reason: String(reason).slice(0, 300), ref: ref || null, was, at: now });
  set(`pt3Owned/${uid}`, next);
  return { revoked: true, owned: ownedOf(next) };
}

// ── EDITIONS: numbered copies ──
//   pt3Editions/{editionId}            { minted, updatedAt }                  how many numbers of the run have been given out
//   pt3Copies/{editionId}~{serial}     { edition, serial, owner, at, room }   one numbered copy, and whose it is (the ground a trade would stand on)
// and in the owner's pt3Owned document the item carries its number: items[editionId] = { at, source: "drop", ref: room, serial }.
export const serialsOf = (doc) => Object.fromEntries(Object.entries((doc && doc.items) || {}).filter(([id, v]) => ITEM[id] && v && v.serial).map(([id, v]) => [id, v.serial]));

// THE DROP, decided by the server when a ranked game is dealt. At most one a game.
//   owned     each seat's pt3Owned document (or null), in seat order
//   minted    { [editionId]: how many numbers are gone }
//   holds     (seat, cardKey) => whether that seat's side of the shuffle holds the card
//   rnd       () => a number in [0, 1), from the server's own dice: never the game's seed, so the game plays the same with or without
//   force     off production only: every edition is live and the odds are certain, to try it
// Answers { edition, seat } or null. Nothing is given out here: the number is given when the game is settled (mintIn).
export function dropPick({ owned, minted = {}, holds = () => true, rnd = Math.random, force = false }) {
  for (const e of CATALOG) {
    if (e.kind !== "edition" || !(e.live || force) || (minted[e.id] || 0) >= e.run) continue;
    const seats = owned.map((_, i) => i).filter((i) => !(owned[i] && owned[i].items && owned[i].items[e.id]) && (!e.card || holds(i, e.card)));
    if (!seats.length || !(force || rnd() < e.odds)) continue;
    return { edition: e.id, seat: seats[Math.floor(rnd() * seats.length) % seats.length] };
  }
  return null;
}

// mintIn(tx, userId, editionId, { room, now? }): the next number of the run, to this account. Inside a transaction, gets before sets.
// Answers { minted: true, serial, run }, or { minted: false, why } when the run is complete or the account already has one.
export async function mintIn({ get, set }, userId, editionId, { room = null, now = Date.now() } = {}) {
  const uid = cleanUser(userId), e = ITEM[editionId];
  if (!e || e.kind !== "edition") throw fail(400, "there is no such edition");
  const [doc, count] = await Promise.all([get(`pt3Owned/${uid}`), get(`pt3Editions/${e.id}`)]);
  if (doc && doc.items && doc.items[e.id]) return { minted: false, why: "owned" };
  const gone = (count && count.minted) || 0;
  if (gone >= e.run) return { minted: false, why: "complete" };
  const serial = gone + 1;
  set(`pt3Editions/${e.id}`, { minted: serial, updatedAt: now });
  set(`pt3Copies/${e.id}~${serial}`, { edition: e.id, serial, owner: uid, at: now, room });
  set(`pt3Grants/${["drop", idPart(room || uid), idPart(e.id)].join("~")}`, { kind: "grant", userId: uid, item: e.id, source: "drop", ref: room, serial, at: now, had: false });
  set(`pt3Owned/${uid}`, { items: { ...((doc && doc.items) || {}), [e.id]: { at: now, source: "drop", ref: room, serial } }, updatedAt: now });
  return { minted: true, serial, run: e.run };
}
