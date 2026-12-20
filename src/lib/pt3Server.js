// ONLINE PLAY, step 5 (2026-12-17): the server's side of a Playtest 3 game between two people.
// The engine runs here and nowhere else. A room is two Firestore documents:
//   pt3Rooms/{id}                 public: who sits where, whose answer is awaited, the result. Nothing a rival should not know.
//   pt3Rooms/{id}/private/game    the players' ids, the dice seed, and every answer given so far. No browser can read it.
// No game is ever stored. Each request rebuilds it from the seed and the answers (pt3-net.js: replayFor, a few milliseconds) and
// sends the caller only the frames their seat may see. See the build brief, "Playtest 3 online play".
//
// WHO IS CALLING. Friend games are played as guests: the first call is given a signed guest id, which the table keeps and sends
// back in the x-pt3-guest header. The seat is always worked out here from that id, never taken from the request.
// (Ranked games, step 8, will want a Clerk account instead: src/lib/oilAuth.js, authedUserId.)
//
// WHERE ROOMS ARE KEPT. Firestore, through the admin SDK. On a development machine with no service account to hand, rooms are
// kept in this process's memory instead (a warning says so): enough to play two tabs against each other, gone on a restart.
// Never in production: there a Firestore that cannot be reached is an error.
import { createHash, randomBytes, randomInt } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { auth } from "@clerk/nextjs/server";
import { getAdminDb } from "@/lib/firebaseAdmin";
import { Game, ROSTER, byKey } from "@/game/playtest3/pt3-sim.js";
import { replayFor, answerAllowed, decodeAnswer, defaultAnswer } from "@/game/playtest3/pt3-net.js";
import { CATALOG, ITEM, ownedOf, serialsOf, grantIn, revokeIn, dropPick, mintIn } from "@/game/playtest3/pt3-owned.js";
import gen from "@/game/playtest3/pt3-online.gen.json";

export const BUILD = gen.build;
// THE CLOCK (step 6; the times were decided 2026-12-17). A question on your own turn: three minutes. A yes or no on your rival's
// turn: 45 seconds. A player whose time has just run out is given 20 seconds for each question until they answer one themselves,
// so one walk to the kettle does not cost the other player three minutes a question. A table that has not been heard from for
// three minutes has left: its rival may claim the game.
// The first question of a game is given a minute more: the Trader roll and the opening roll are shown before anyone can answer.
export const LIMITS = { turn: 180000, reply: 45000, slow: 20000, gone: 180000, beat: 15000, intro: 60000 };
// RANKED PLAY (step 8; decided 2026-12-17: accounts only, the General shuffle, Elo from 1,000, leaving is a loss, a name the
// player picks and nobody else has). A player is listed on the leaderboard after RANK.minGames ranked games.
export const RANK = { start: 1000, k: 32, minGames: 3, lobby: 90000, stale: 12000, board: 50 };
const ROOM_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O, no 1/I
const TRADERS = [...ROSTER.devotion, ...ROSTER.degen].filter((k) => byKey[k] && byKey[k].type === "trader"); // The Octobot is BOT's
const fail = (status, error) => Object.assign(new Error(error), { status });

// ── identity ──
function guestKey() {
  const secret = process.env.PT3_GUEST_SECRET || process.env.CLERK_SECRET_KEY;
  if (!secret) throw fail(500, "no secret to sign guest ids with (PT3_GUEST_SECRET)");
  return createHash("sha256").update("pt3-guest:" + secret).digest();
}
// A ranked game is played under a Clerk account (the session cookie, read by Clerk's middleware: src/proxy.js). `clerk` is that
// account's id, or null. Off production a test account may be named in the x-pt3-dev-user header, so two tabs can be two accounts.
async function clerkId(req) {
  const dev = process.env.NODE_ENV !== "production" && req.headers.get("x-pt3-dev-user");
  if (dev) return "user_dev_" + String(dev).replace(/\W/g, "").slice(0, 24);
  try { const { userId } = await auth(); return userId || null; } catch { return null; }
}
export async function whoIs(req) { const g = await guestOf(req); return { ...g, clerk: await clerkId(req) }; }
async function guestOf(req) {
  const token = req.headers.get("x-pt3-guest") || "";
  if (token) { try { const { payload } = await jwtVerify(token, guestKey(), { algorithms: ["HS256"] }); if (typeof payload.sub === "string" && payload.sub.startsWith("guest_")) return { uid: payload.sub, token: null }; } catch {} }
  const uid = "guest_" + randomBytes(12).toString("base64url");
  return { uid, token: await new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setSubject(uid).setIssuedAt().sign(guestKey()) };
}

// ── where rooms are kept ──
// txn(id, fn): fn({ room, game }) is given both documents (null when the room does not exist), changes them in place or returns
// { room, game } for a new room, and what it returns as `out` is the answer. Both documents are written together or not at all.
const memory = (globalThis.__pt3Rooms ||= new Map());
const forceMemory = process.env.PT3_STORE === "memory";
let warned = false, lastStore = "";
export const storeInUse = () => lastStore; // "firestore" or "memory": the route says which, off production
function firestore(id) {
  if (forceMemory) { lastStore = "memory"; return null; }
  try { const db = getAdminDb(), pub = db.collection("pt3Rooms").doc(id); lastStore = "firestore"; return { db, pub, priv: pub.collection("private").doc("game") }; }
  catch (e) { if (process.env.NODE_ENV === "production") throw e;
    if (!warned) console.warn("[pt3] Firestore is not available here (" + String(e.message).split("\n")[0] + "): rooms are kept in memory, for this run only."); warned = true; lastStore = "memory"; return null; }
}
async function txn(id, fn) {
  const fs = firestore(id);
  if (!fs) { const had = memory.get(id), box = had ? structuredClone(had) : { room: null, game: null }; const r = await fn(box); if (r.room !== undefined) { box.room = r.room; box.game = r.game; } if (box.room) memory.set(id, box); return r.out; }
  return fs.db.runTransaction(async (tx) => { const [ps, vs] = await Promise.all([tx.get(fs.pub), tx.get(fs.priv)]), box = { room: ps.exists ? ps.data() : null, game: vs.exists ? vs.data() : null };
    const r = await fn(box); if (r.room !== undefined) { box.room = r.room; box.game = r.game; } if (box.room) { tx.set(fs.pub, box.room); tx.set(fs.priv, box.game); } return r.out; });
}
// ── the other documents (step 8: ratings, names, the queue, results) ──
// dtx(fn): fn is given get(path), set(path, data) and del(path); every get before any set (Firestore's rule for a transaction).
// A room's two documents can be reached this way too ("pt3Rooms/ID", "pt3Rooms/ID/private/game"), so a rating can be settled with its room.
const docs = (globalThis.__pt3Docs ||= new Map());
const roomPath = (path) => { const m = path.match(/^pt3Rooms\/([A-Z0-9]{6})(\/private\/game)?$/); return m ? { id: m[1], part: m[2] ? "game" : "room" } : null; };
async function dtx(fn) {
  const fs = firestore("AAAAAA");
  if (!fs) { const sets = []; const out = await fn({
      get: async (path) => { const r = roomPath(path); const v = r ? (memory.get(r.id) || {})[r.part] : docs.get(path); return v ? structuredClone(v) : null; },
      set: (path, data) => sets.push([path, structuredClone(data)]), del: (path) => sets.push([path, null]) });
    for (const [path, data] of sets) { const r = roomPath(path); if (r) { const box = memory.get(r.id) || { room: null, game: null }; box[r.part] = data; memory.set(r.id, box); } else if (data) docs.set(path, data); else docs.delete(path); }
    return out; }
  return fs.db.runTransaction((tx) => fn({ get: async (path) => { const snap = await tx.get(fs.db.doc(path)); return snap.exists ? snap.data() : null; }, set: (path, data) => tx.set(fs.db.doc(path), data), del: (path) => tx.delete(fs.db.doc(path)) }));
}
async function doc(path) { return dtx(({ get }) => get(path)); }
async function list(collection, { orderBy, desc = false, limit = 50 }) {
  const fs = firestore("AAAAAA");
  if (!fs) { const rows = [...docs].filter(([k]) => k.startsWith(collection + "/") && !k.slice(collection.length + 1).includes("/")).map(([k, v]) => ({ id: k.slice(collection.length + 1), ...structuredClone(v) }));
    return rows.sort((a, b) => (desc ? b[orderBy] - a[orderBy] : a[orderBy] - b[orderBy])).slice(0, limit); }
  const snap = await fs.db.collection(collection).orderBy(orderBy, desc ? "desc" : "asc").limit(limit).get(); return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
async function touch(id, seat, when) { // a heartbeat: one field, so it cannot overwrite an answer being written at the same moment
  const fs = firestore(id);
  if (!fs) { const had = memory.get(id); if (had && had.room) had.room.seen = { ...(had.room.seen || {}), [seat]: when }; return; }
  await fs.pub.update({ [`seen.${seat}`]: when }).catch(() => {});
}
async function read(id) {
  const fs = firestore(id);
  if (!fs) { const had = memory.get(id); return had ? structuredClone(had) : { room: null, game: null }; }
  const [ps, vs] = await Promise.all([fs.pub.get(), fs.priv.get()]); return { room: ps.exists ? ps.data() : null, game: vs.exists ? vs.data() : null };
}

// ── rooms ──
const cleanId = (id) => { const s = String(id || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); if (s.length !== 6) throw fail(400, "that is not a room code"); return s; };
const cleanName = (n) => (String(n || "").replace(/[^\p{L}\p{N} ._'-]/gu, "").trim().slice(0, 16) || "Player");
const cleanStarter = (k) => (k == null || k === "" ? null : TRADERS.includes(k) ? k : (() => { throw fail(400, "that Trader cannot be chosen"); })());
const setupOf = (pub, priv) => ({ seed: priv.seed, you: true, seats: pub.seats.map((s) => ({ name: s.name, recipe: "shuffle", starter: s.starter || null, shape: gen.human })) });
const logOf = (priv) => (priv.moves || []).map((m) => ({ seat: m.seat, ask: m.ask, v: JSON.parse(m.v) }));
// The caller's seat: by their account in a ranked room, by their guest id in a friend room. `who` is whoIs()'s answer.
const seatOf = (priv, who) => { const P = priv.players || [], c = who.clerk ? P.indexOf(who.clerk) : -1; return c >= 0 ? c : P.indexOf(who.uid); };
// Whose answer is awaited, since when, and how long they have: worked out from the game at the question.
const cleanLimits = (limits) => Object.fromEntries(["turn", "reply", "slow", "gone"].filter((k) => limits[k] > 0).map((k) => [k, +limits[k]]));
const limitsOf = (room) => ({ ...LIMITS, ...(room.limits || {}) }); // room.limits: shorter times, for trying the clock; never set in production
const turnOf = (room, r) => { const L = limitsOf(room); return r.pending ? { seat: r.pending.seat, ask: r.pending.ask, since: Date.now(),
  limit: room.slow && room.slow[r.pending.seat] ? L.slow : r.game.active && r.game.active.idx === r.pending.seat ? L.turn : L.reply } : null; };
const shown = (id, pub, seat) => ({ id, you: seat, mode: pub.mode, status: pub.status, build: pub.build, count: pub.count, turn: pub.turn || null, result: pub.result || null,
  next: pub.next || null, drop: pub.drop && (pub.drop.done || pub.drop.seat === seat) ? pub.drop : null, rated: pub.rated || null, ratings: pub.ratings || null, lobbyEnds: pub.mode === "ranked" && pub.status === "lobby" ? pub.createdAt + RANK.lobby : null, now: Date.now(), seen: [0, 1].map((i) => (pub.seen && pub.seen[i]) || pub.startedAt || null), gone: limitsOf(pub).gone,
  seats: pub.seats.map((s) => ({ name: s.name, starter: s.starter || null, ready: !!s.ready, lastSeen: s.lastSeen || null })) });

export async function createRoom(who, { name, starter, limits }) { const uid = who.uid;
  for (let tries = 0; tries < 6; tries++) {
    const id = Array.from({ length: 6 }, () => ROOM_LETTERS[randomInt(ROOM_LETTERS.length)]).join("");
    const made = await txn(id, ({ room }) => { if (room) return { out: null };
      const fresh = { mode: "friend", status: "lobby", build: BUILD, count: 0, createdAt: Date.now(), turn: null, result: null, seats: [{ name: cleanName(name), starter: cleanStarter(starter), ready: false, lastSeen: Date.now() }] };
      if (limits && process.env.NODE_ENV !== "production") fresh.limits = cleanLimits(limits);
      return { room: fresh, game: { players: [uid], seed: null, moves: [] }, out: shown(id, fresh, 0) }; });
    if (made) return made;
  }
  throw fail(503, "could not open a room; try again");
}

// The deal: the server picks the seed, and the first question's clock starts.
async function dealNow(room, game) {
  game.seed = 1 + randomInt(2 ** 31 - 2); room.status = "playing"; room.startedAt = Date.now(); room.seen = { 0: Date.now(), 1: Date.now() }; room.slow = {};
  const r = await replayFor({ Game, setup: setupOf(room, game), log: [], seat: -1, since: Infinity }); room.turn = turnOf(room, r); if (room.turn) room.turn.limit += LIMITS.intro;
  if (room.mode === "ranked") room.drop = await dropFor(game, r.game).catch((e) => { console.error("[pt3] drop", e); return null; }); // a drop that cannot be worked out is no drop: the game is dealt all the same
}
// A SPECIAL EDITION TURNS UP (2026-12-19; src/game/playtest3/pt3-owned.js, "AN EDITION"). Ranked games only, decided here at the
// deal with the server's own dice (room.drop: which edition, and whose it is to keep). It is kept by finishing the game: the
// number is given out in settle(). WHO IS TOLD (Michelle, 2026-12-19: "only tell the rival at the end"): during the game only the
// player it turned up for; their rival learns of it once the game is settled (shown()), so nobody can play to spoil it. Until an edition in the catalog is `live`, this reads nothing and
// answers null. Off production, PT3_DROP=always makes one turn up in every ranked game, live or not, to try it.
async function dropFor(priv, g) {
  const force = process.env.NODE_ENV !== "production" && process.env.PT3_DROP === "always";
  const eds = CATALOG.filter((e) => e.kind === "edition" && (e.live || force)); if (!eds.length) return null;
  const owned = await Promise.all(priv.players.map((u) => doc(`pt3Owned/${u}`)));
  const minted = Object.fromEntries(await Promise.all(eds.map(async (e) => [e.id, ((await doc(`pt3Editions/${e.id}`)) || {}).minted || 0])));
  const holds = (seat, card) => { const p = g.players[seat]; return !!p && [...(p.hand || []), ...(p.deck || [])].some((c) => c && c.key === card); };
  const pick = dropPick({ owned, minted, holds, rnd: () => randomInt(2 ** 30) / 2 ** 30, force });
  return pick ? { ...pick, name: ITEM[pick.edition].name, run: ITEM[pick.edition].run } : null;
}

// One call for everything that changes a room before the deal: sitting down, the name, the Trader, Ready.
// When both are ready the server picks the seed and the game is on.
export async function sit(who, roomId, { name, starter, ready } = {}) { const uid = who.uid;
  const id = cleanId(roomId);
  return txn(id, async ({ room, game }) => {
    if (!room || !game) throw fail(404, "no such room"); let seat = seatOf(game, who);
    if (seat < 0) { if (room.status !== "lobby" || game.players.length >= 2 || room.mode === "ranked") throw fail(409, "this table is full");
      seat = game.players.length; game.players.push(uid); room.seats.push({ name: cleanName(name), starter: null, ready: false, lastSeen: Date.now() }); }
    if (room.status === "lobby") { const me = room.seats[seat];
      if (name !== undefined && room.mode !== "ranked") me.name = cleanName(name); // a ranked name is the account's
      if (starter !== undefined) { const k = cleanStarter(starter); if (k && room.seats.some((s, i) => i !== seat && s.starter === k)) throw fail(409, "your rival has taken that Trader"); me.starter = k; }
      if (ready !== undefined) me.ready = !!ready;
      if (room.build !== BUILD) room.build = BUILD; // a room opened before a deploy is dealt on the rules now live
      if (room.seats.length === 2 && room.seats.every((s) => s.ready)) await dealNow(room, game);
    }
    room.seats[seat].lastSeen = Date.now();
    return { out: shown(id, room, seat) };
  });
}

// Where the room stands, and (once it is dealt) the caller's frames from answer `since` on. `resume`: a table coming back.
// Every look is also a heartbeat: it is how the server knows a table is still there (noted at most every LIMITS.beat).
export async function look(who, roomId, { since = 0, resume = false, brief = false } = {}) {
  const id = cleanId(roomId); let { room, game } = await read(id);
  if (!room || !game) throw fail(404, "no such room");
  const seat = seatOf(game, who);
  if (seat < 0) return { room: { ...shown(id, room, -1), full: game.players.length >= 2 || room.status !== "lobby" }, frames: null };
  if (room.mode === "ranked") { // a ranked room looks after itself whenever it is looked at
    if (room.status === "lobby" && Date.now() - room.createdAt > RANK.lobby) ({ room, game } = await txn(id, async (box) => { if (box.room.status === "lobby") { box.room.seats.forEach((s) => { s.ready = true; }); await dealNow(box.room, box.game); } return { out: box }; })); // nobody waits on a Ready that never comes
    if (room.status === "playing" && room.build !== BUILD) { await endVoid(id); ({ room, game } = await read(id)); }
    if (room.status === "over" && !room.rated) { await settle(id); ({ room, game } = await read(id)); }
    if (room.status === "void") return { room: shown(id, room, seat), frames: null };
  }
  if (room.status === "playing" && Date.now() - ((room.seen && room.seen[seat]) || 0) > LIMITS.beat) { room.seen = { ...(room.seen || {}), [seat]: Date.now() }; await touch(id, seat, room.seen[seat]); }
  if (room.status === "lobby" || brief) return { room: shown(id, room, seat), frames: null }; // brief: only how the room stands
  if (room.build !== BUILD) throw fail(409, "this table was started on an older version of the game");
  const forfeit = room.status === "over" && room.result && room.result.reason === "forfeit" ? room.result.winnerSeat : null;
  if (forfeit == null && room.count < since) return { room: shown(id, room, seat), frames: null }; // nothing new
  const r = await replayFor({ Game, setup: setupOf(room, game), log: logOf(game), seat, since: forfeit != null && !resume ? Infinity : Math.max(0, since | 0), resume: !!resume, forfeit });
  return { room: shown(id, room, seat), frames: r.frames };
}

// One answer. Refused unless it is the caller's answer to give and one the engine is offering. Returns the caller's next frames.
export async function move(who, roomId, { v, n }) {
  const id = cleanId(roomId);
  const out = await txn(id, async ({ room, game }) => {
    if (!room || !game) throw fail(404, "no such room");
    const seat = seatOf(game, who); if (seat < 0) throw fail(403, "you are not at this table");
    if (room.status !== "playing") throw fail(409, "this game is not being played");
    if (room.build !== BUILD) throw fail(409, "this table was started on an older version of the game");
    const log = logOf(game), setup = setupOf(room, game); if (n != null && n !== log.length) throw fail(409, "the table has moved on; look again");
    const at = await replayFor({ Game, setup, log, seat: -1, since: Infinity }); // the real game, stopped at the question
    if (!at.pending || at.pending.seat !== seat) throw fail(409, "it is not your turn to answer");
    try { answerAllowed(at.game, at.game.players[seat], at.pending.ask, at.pendingArgs, v); decodeAnswer(at.game, at.game.players[seat], at.pending.ask, at.pendingArgs, v); }
    catch (e) { throw fail(400, "that answer is not on offer: " + e.message); }
    log.push({ seat, ask: at.pending.ask, v });
    const r = await replayFor({ Game, setup, log, seat, since: log.length }); // also proves the engine takes the answer
    game.moves.push({ seat, ask: at.pending.ask, v: JSON.stringify(v), at: Date.now() }); room.count = game.moves.length;
    if (room.slow && room.slow[seat]) room.slow[seat] = false; // they are back: the full clock again
    room.seen = { ...(room.seen || {}), [seat]: Date.now() }; room.turn = turnOf(room, r);
    if (r.over) { room.status = "over"; room.result = { winnerSeat: r.result.winnerIdx, turns: r.result.turns, reason: "win", at: Date.now() }; }
    return { out: { room: shown(id, room, seat), frames: r.frames } };
  });
  if (out.room.status === "over" && out.room.mode === "ranked") await settle(id).catch((e) => console.error("[pt3] settle", e)); // looked at again if it fails
  return out;
}

// THE WAITING PLAYER ASKS THE SERVER TO ACT. The server looks at its own clock and does one of three things:
//   the rival's table has not been heard from for LIMITS.gone   the game ends, and the caller has won it (a forfeit)
//   the rival's time for this question has run out              the server answers for them (defaultAnswer), and the game goes on
//   neither                                                     refused: "not yet"
export async function claim(who, roomId) {
  const id = cleanId(roomId);
  const out = await txn(id, async ({ room, game }) => {
    if (!room || !game) throw fail(404, "no such room");
    const seat = seatOf(game, who); if (seat < 0) throw fail(403, "you are not at this table");
    if (room.status !== "playing") return { out: { room: shown(id, room, seat), frames: null } };
    if (room.build !== BUILD) throw fail(409, "this table was started on an older version of the game");
    const rival = 1 - seat, now = Date.now(); room.seen = { ...(room.seen || {}), [seat]: now };
    if (now - ((room.seen && room.seen[rival]) || room.startedAt || 0) > limitsOf(room).gone) {
      const turns = (await replayFor({ Game, setup: setupOf(room, game), log: logOf(game), seat: -1, since: Infinity })).game.turnNo;
      room.status = "over"; room.turn = null; room.result = { winnerSeat: seat, turns, reason: "forfeit", at: now };
      return { out: { room: shown(id, room, seat), frames: null } }; }
    if (!room.turn || room.turn.seat !== rival) throw fail(409, "it is your own answer that is awaited");
    if (now - room.turn.since < room.turn.limit) throw fail(409, "not yet");
    const log = logOf(game), setup = setupOf(room, game), at = await replayFor({ Game, setup, log, seat: -1, since: Infinity });
    if (!at.pending || at.pending.seat !== rival) throw fail(409, "it is your own answer that is awaited");
    const v = defaultAnswer(at.game, at.game.players[rival], at.pending.ask, at.pendingArgs); log.push({ seat: rival, ask: at.pending.ask, v });
    const r = await replayFor({ Game, setup, log, seat, since: log.length });
    game.moves.push({ seat: rival, ask: at.pending.ask, v: JSON.stringify(v), at: now, auto: true }); room.count = game.moves.length;
    room.slow = { ...(room.slow || {}), [rival]: true }; room.turn = turnOf(room, r);
    if (r.over) { room.status = "over"; room.result = { winnerSeat: r.result.winnerIdx, turns: r.result.turns, reason: "win", at: now }; }
    return { out: { room: shown(id, room, seat), frames: r.frames } };
  });
  if (out.room.status === "over" && out.room.mode === "ranked") await settle(id).catch((e) => console.error("[pt3] settle", e));
  return out;
}

// A REMATCH (decided 2026-12-17: both players go back to the choosing screen). Either player of a finished game may ask. A new
// room is opened for the same two people, nobody ready and no Trader chosen, and the old room points to it (`next`), which is how
// the other table learns of it. Asked twice, or by both, it is the same new room.
export async function rematch(who, roomId) {
  const id = cleanId(roomId), { room, game } = await read(id);
  if (!room || !game) throw fail(404, "no such room");
  const seat = seatOf(game, who); if (seat < 0) throw fail(403, "you are not at this table");
  if (room.status !== "over") throw fail(409, "this game is not over");
  if (room.mode === "ranked") throw fail(409, "a ranked game has no rematch: join the queue again");
  let next = room.next || null;
  for (let tries = 0; !next && tries < 6; tries++) {
    const fresh = Array.from({ length: 6 }, () => ROOM_LETTERS[randomInt(ROOM_LETTERS.length)]).join("");
    const made = await txn(fresh, ({ room: taken }) => (taken ? { out: false } : { out: true, game: { players: [...game.players], seed: null, moves: [] },
      room: { mode: room.mode, status: "lobby", build: BUILD, count: 0, createdAt: Date.now(), turn: null, result: null, from: id, seats: room.seats.map((s) => ({ name: s.name, starter: null, ready: false, lastSeen: Date.now() })) } }));
    if (made) next = await txn(id, ({ room: old }) => { if (!old.next) old.next = fresh; return { out: old.next }; }); // if the rival asked at the same moment, theirs stands
  }
  if (!next) throw fail(503, "could not open a room; try again");
  const opened = await read(next); return shown(next, opened.room, seat);
}

// ══ STEP 8: RANKED PLAY ══
//   pt3Ratings/{userId}   name, rating, games, wins, losses, and `room` while a ranked game of theirs is in play
//   pt3Names/{key}        whose name that is (the name in lower case, spaces out): this is what keeps names unique
//   pt3Queue/{userId}     waiting for a ranked game: since when, and when last heard from
//   pt3Results/{roomId}   one finished ranked game: who, who won and how, the ratings before and after, the build it was played on
// All of it is written here and nowhere else; the table reads the leaderboard through the route.
const needAccount = (who) => { if (!who.clerk) throw fail(401, "sign in to play ranked"); return who.clerk; };
const nameKey = (n) => n.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const newRoomId = () => Array.from({ length: 6 }, () => ROOM_LETTERS[randomInt(ROOM_LETTERS.length)]).join("");
const profileOut = (p) => (p ? { name: p.name || null, rating: p.rating ?? RANK.start, games: p.games || 0, wins: p.wins || 0, losses: p.losses || 0 } : null);

export async function me(who) { return { signedIn: !!who.clerk, profile: who.clerk ? profileOut(await doc(`pt3Ratings/${who.clerk}`)) : null, minGames: RANK.minGames, owned: (await owned(who)).owned }; }

// OWNERSHIP (2026-12-19; src/game/playtest3/pt3-owned.js): what an account has been given or has bought. A guest owns the free items.
// `owned` is the only one a table may ask for, and only ever about its own caller. grant() and revoke() are for the server's own
// routes to call (a payment that has been verified, a gift, a pass, a refund): no op of /api/pt3 reaches them in production.
export async function owned(who) { const mine = who.clerk ? await doc(`pt3Owned/${who.clerk}`) : null; return { signedIn: !!who.clerk, owned: ownedOf(mine), serials: serialsOf(mine) }; } // serials: the number of each edition they hold
export const grant = (userId, item, opts) => dtx((t) => grantIn(t, userId, item, opts));
export const revoke = (userId, item, opts) => dtx((t) => revokeIn(t, userId, item, opts));
// OFF PRODUCTION ONLY: give the caller's own account an item, or take it back, to try what owning it does.
export async function devGrant(who, { item, undo } = {}) {
  if (process.env.NODE_ENV === "production") throw fail(404, "unknown op");
  const uid = needAccount(who); return undo ? revoke(uid, item, { reason: "dev" }) : grant(uid, item, { source: "dev" });
}

// The name a player shows: three to sixteen letters, digits and spaces, chosen once, and nobody else's.
export async function setName(who, raw) {
  const uid = needAccount(who), name = String(raw || "").replace(/[^\p{L}\p{N} ._'-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 16), key = nameKey(name);
  if (key.length < 3) throw fail(400, "a name needs at least three letters or digits");
  return dtx(async ({ get, set }) => { const [mine, taken] = await Promise.all([get(`pt3Ratings/${uid}`), get(`pt3Names/${key}`)]);
    if (mine && mine.name) throw fail(409, "you already have a name: " + mine.name);
    if (taken && taken.userId !== uid) throw fail(409, "that name is taken");
    const p = { rating: RANK.start, games: 0, wins: 0, losses: 0, ...(mine || {}), name, nameKey: key, updatedAt: Date.now() };
    set(`pt3Names/${key}`, { userId: uid, at: Date.now() }); set(`pt3Ratings/${uid}`, p); return profileOut(p); });
}

// THE QUEUE. Called every couple of seconds while a player waits: it says they are still there, pairs them with whoever has
// waited longest if anyone has, and tells them their room once they are paired (by this call or by their rival's).
export async function queue(who, action, limits = null) {
  const uid = needAccount(who), now = Date.now(), quick = limits && process.env.NODE_ENV !== "production" ? cleanLimits(limits) : null; // shorter times, for trying the clock
  if (action === "leave") { await dtx(async ({ get, del }) => { await get(`pt3Queue/${uid}`); del(`pt3Queue/${uid}`); }); return { left: true }; }
  const mine = await doc(`pt3Ratings/${uid}`); if (!mine || !mine.name) throw fail(409, "pick a name first");
  if (mine.room) { const at = await read(mine.room); if (at.room && (at.room.status === "lobby" || at.room.status === "playing")) return { room: mine.room }; } // already at a table
  const isTest = (u) => u.startsWith("user_dev_"); // a test account is only ever paired with another test account
  const waiting = (await list("pt3Queue", { orderBy: "at", limit: 12 })).filter((q) => q.id !== uid && now - (q.seen || 0) < RANK.stale && isTest(q.id) === isTest(uid));
  for (const rival of waiting) {
    const id = newRoomId(), made = await dtx(async ({ get, set, del }) => {
      const [q, theirs, me2, taken] = await Promise.all([get(`pt3Queue/${rival.id}`), get(`pt3Ratings/${rival.id}`), get(`pt3Ratings/${uid}`), get(`pt3Rooms/${id}`)]);
      if (!q || !theirs || !me2 || taken || now - (q.seen || 0) >= RANK.stale) return null; // they were paired, or left, a moment ago
      set(`pt3Rooms/${id}`, { mode: "ranked", status: "lobby", build: BUILD, count: 0, createdAt: now, turn: null, result: null, ...(quick ? { limits: quick } : {}), ratings: [theirs.rating ?? RANK.start, me2.rating ?? RANK.start],
        seats: [theirs, me2].map((p) => ({ name: p.name, starter: null, ready: false, lastSeen: now })) }); // the one who waited longer has the first chair; the dice still say who plays first
      set(`pt3Rooms/${id}/private/game`, { players: [rival.id, uid], seed: null, moves: [] });
      set(`pt3Ratings/${rival.id}`, { ...theirs, room: id }); set(`pt3Ratings/${uid}`, { ...me2, room: id }); del(`pt3Queue/${rival.id}`); del(`pt3Queue/${uid}`); return id; });
    if (made) return { room: made };
  }
  const n = await dtx(async ({ get, set }) => { const q = await get(`pt3Queue/${uid}`); set(`pt3Queue/${uid}`, { at: (q && q.at) || now, seen: now, name: mine.name, rating: mine.rating ?? RANK.start }); return waiting.length; });
  return { waiting: n };
}

// A ranked game is over: move both ratings (Elo, K = RANK.k), once, and write the result down. A game with no winner is a draw.
const elo = (a, b, score) => Math.round(a + RANK.k * (score - 1 / (1 + 10 ** ((b - a) / 400))));
async function settle(id) {
  return dtx(async ({ get, set }) => {
    const [room, game] = await Promise.all([get(`pt3Rooms/${id}`), get(`pt3Rooms/${id}/private/game`)]);
    if (!room || !game || room.mode !== "ranked" || room.status !== "over" || room.rated) return null;
    const P = await Promise.all(game.players.map((u) => get(`pt3Ratings/${u}`))), before = P.map((p) => (p && p.rating) ?? RANK.start), w = room.result ? room.result.winnerSeat : -1;
    const score = [0, 1].map((i) => (w < 0 ? 0.5 : w === i ? 1 : 0)), after = [elo(before[0], before[1], score[0]), elo(before[1], before[0], score[1])], now = Date.now();
    // The special edition, if one turned up: kept by whoever it turned up for, unless they are the one who left the table. The
    // next number of the run is theirs (mintIn reads before anything here is written, as a transaction must).
    let drop = room.drop || null;
    if (drop && !drop.done) { const left = !!room.result && room.result.reason === "forfeit" && room.result.winnerSeat !== drop.seat;
      const m = left ? { minted: false, why: "left" } : await mintIn({ get, set }, game.players[drop.seat], drop.edition, { room: id, now });
      drop = { ...drop, done: true, kept: !!m.minted, ...(m.minted ? { serial: m.serial } : { why: m.why }) }; }
    game.players.forEach((u, i) => set(`pt3Ratings/${u}`, { ...(P[i] || { name: room.seats[i].name, nameKey: nameKey(room.seats[i].name) }), rating: after[i], games: ((P[i] && P[i].games) || 0) + 1,
      wins: ((P[i] && P[i].wins) || 0) + (score[i] === 1 ? 1 : 0), losses: ((P[i] && P[i].losses) || 0) + (score[i] === 0 ? 1 : 0), room: null, updatedAt: now }));
    set(`pt3Results/${id}`, { players: game.players, names: room.seats.map((s) => s.name), winnerSeat: w, reason: room.result ? room.result.reason : "draw", turns: room.result ? room.result.turns : null, build: room.build, before, after, drop, at: now });
    set(`pt3Rooms/${id}`, { ...room, drop, rated: { before, after } }); return { before, after };
  });
}
// A ranked game cut short by a deploy (its log was played under older rules): void, and no rating moves.
async function endVoid(id) {
  return dtx(async ({ get, set }) => { const [room, game] = await Promise.all([get(`pt3Rooms/${id}`), get(`pt3Rooms/${id}/private/game`)]); if (!room || !game || room.status !== "playing") return;
    const P = await Promise.all(game.players.map((u) => get(`pt3Ratings/${u}`)));
    game.players.forEach((u, i) => { if (P[i] && P[i].room === id) set(`pt3Ratings/${u}`, { ...P[i], room: null }); });
    set(`pt3Rooms/${id}`, { ...room, status: "void", turn: null, result: { winnerSeat: -1, reason: "void", turns: null, at: Date.now() } }); });
}

// THE LEADERBOARD: the best-rated players who have played RANK.minGames ranked games, and where the caller stands.
// ── BETA FEEDBACK (2026-12-17; Michelle: "a link to report problems") ──
// feedback { text, contact?, context? }: one report, kept in Firestore under pt3Feedback (read it in the Firebase console). The table
// sends the game's state with it unless the tester unticks that. Anyone may send, signed in or not; one report every 20 seconds each.
export async function feedback(who, { text, contact, context } = {}) {
  const words = String(text || "").trim().slice(0, 4000); if (!words) throw Object.assign(new Error("Write a few words first."), { status: 400 });
  const ctx = context && typeof context === "object" ? JSON.stringify(context).slice(0, 60000) : null; // kept as text: Firestore takes no nested lists, and a long game is still under a document's 1 MB
  const at = Date.now(), id = `${at.toString(36)}-${Math.random().toString(36).slice(2, 8)}`, who_ = who.clerk || who.uid || "anon";
  return dtx(async ({ get, set }) => {
    const last = await get(`pt3FeedbackLimits/${String(who_).replace(/\//g, "_")}`);
    if (last && at - (last.at || 0) < 20000) throw Object.assign(new Error("Thank you — one report every 20 seconds, please."), { status: 429 });
    set(`pt3FeedbackLimits/${String(who_).replace(/\//g, "_")}`, { at });
    set(`pt3Feedback/${id}`, { at, text: words, contact: String(contact || "").trim().slice(0, 200) || null, clerk: who.clerk || null, guest: who.uid || null, build: BUILD, context: ctx, summary: context && context.summary ? String(context.summary).slice(0, 300) : null });
    return { sent: true, id };
  });
}
export async function board(who) {
  const all = (await list("pt3Ratings", { orderBy: "rating", desc: true, limit: 300 })).filter((p) => p.name && (p.games || 0) >= RANK.minGames);
  const rows = all.slice(0, RANK.board).map((p, i) => ({ rank: i + 1, name: p.name, rating: p.rating, games: p.games || 0, wins: p.wins || 0, you: !!who.clerk && p.id === who.clerk }));
  const mine = who.clerk ? await doc(`pt3Ratings/${who.clerk}`) : null, at = who.clerk ? all.findIndex((p) => p.id === who.clerk) : -1;
  return { rows, minGames: RANK.minGames, you: mine && mine.name ? { ...profileOut(mine), rank: at >= 0 ? at + 1 : null } : null, signedIn: !!who.clerk };
}

// OFF PRODUCTION ONLY: clear away the test accounts (x-pt3-dev-user) and what they left: their ratings, names and queue places.
export async function devClean() {
  if (process.env.NODE_ENV === "production") throw fail(404, "unknown op");
  const rows = (await list("pt3Ratings", { orderBy: "rating", desc: true, limit: 500 })).filter((p) => p.id.startsWith("user_dev_"));
  for (const p of rows) await dtx(async ({ get, del }) => { await get(`pt3Ratings/${p.id}`); del(`pt3Ratings/${p.id}`); del(`pt3Queue/${p.id}`); if (p.nameKey) del(`pt3Names/${p.nameKey}`); });
  return { cleared: rows.map((p) => p.name) };
}

// OFF PRODUCTION ONLY: end a room as void, whatever state it is in, and free its players. No rating moves.
export async function devVoid(roomId) {
  if (process.env.NODE_ENV === "production") throw fail(404, "unknown op");
  const id = cleanId(roomId);
  return dtx(async ({ get, set }) => { const [room, game] = await Promise.all([get(`pt3Rooms/${id}`), get(`pt3Rooms/${id}/private/game`)]); if (!room || !game) throw fail(404, "no such room");
    const P = await Promise.all(game.players.map((u) => get(`pt3Ratings/${u}`)));
    game.players.forEach((u, i) => { if (P[i] && P[i].room === id) set(`pt3Ratings/${u}`, { ...P[i], room: null }); });
    const was = room.status; set(`pt3Rooms/${id}`, { ...room, status: "void", turn: null, rated: room.rated || null, result: { winnerSeat: -1, reason: "void", turns: null, at: Date.now() } }); return { was, rated: !!room.rated, names: room.seats.map((s) => s.name) }; });
}
