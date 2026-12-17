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
import { getAdminDb } from "@/lib/firebaseAdmin";
import { Game, ROSTER, byKey } from "@/game/playtest3/pt3-sim.js";
import { replayFor, answerAllowed, decodeAnswer, defaultAnswer } from "@/game/playtest3/pt3-net.js";
import gen from "@/game/playtest3/pt3-online.gen.json";

export const BUILD = gen.build;
// THE CLOCK (step 6; the times were decided 2026-12-17). A question on your own turn: three minutes. A yes or no on your rival's
// turn: 45 seconds. A player whose time has just run out is given 20 seconds for each question until they answer one themselves,
// so one walk to the kettle does not cost the other player three minutes a question. A table that has not been heard from for
// three minutes has left: its rival may claim the game.
// The first question of a game is given a minute more: the Trader roll and the opening roll are shown before anyone can answer.
export const LIMITS = { turn: 180000, reply: 45000, slow: 20000, gone: 180000, beat: 15000, intro: 60000 };
const ROOM_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O, no 1/I
const TRADERS = [...ROSTER.devotion, ...ROSTER.degen].filter((k) => byKey[k] && byKey[k].type === "trader"); // The Octobot is BOT's
const fail = (status, error) => Object.assign(new Error(error), { status });

// ── identity ──
function guestKey() {
  const secret = process.env.PT3_GUEST_SECRET || process.env.CLERK_SECRET_KEY;
  if (!secret) throw fail(500, "no secret to sign guest ids with (PT3_GUEST_SECRET)");
  return createHash("sha256").update("pt3-guest:" + secret).digest();
}
export async function whoIs(req) {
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
const seatOf = (priv, uid) => (priv.players || []).indexOf(uid);
// Whose answer is awaited, since when, and how long they have: worked out from the game at the question.
const limitsOf = (room) => ({ ...LIMITS, ...(room.limits || {}) }); // room.limits: shorter times, for trying the clock; never set in production
const turnOf = (room, r) => { const L = limitsOf(room); return r.pending ? { seat: r.pending.seat, ask: r.pending.ask, since: Date.now(),
  limit: room.slow && room.slow[r.pending.seat] ? L.slow : r.game.active && r.game.active.idx === r.pending.seat ? L.turn : L.reply } : null; };
const shown = (id, pub, seat) => ({ id, you: seat, mode: pub.mode, status: pub.status, build: pub.build, count: pub.count, turn: pub.turn || null, result: pub.result || null,
  next: pub.next || null, now: Date.now(), seen: [0, 1].map((i) => (pub.seen && pub.seen[i]) || pub.startedAt || null), gone: limitsOf(pub).gone,
  seats: pub.seats.map((s) => ({ name: s.name, starter: s.starter || null, ready: !!s.ready, lastSeen: s.lastSeen || null })) });

export async function createRoom(uid, { name, starter, limits }) {
  for (let tries = 0; tries < 6; tries++) {
    const id = Array.from({ length: 6 }, () => ROOM_LETTERS[randomInt(ROOM_LETTERS.length)]).join("");
    const made = await txn(id, ({ room }) => { if (room) return { out: null };
      const fresh = { mode: "friend", status: "lobby", build: BUILD, count: 0, createdAt: Date.now(), turn: null, result: null, seats: [{ name: cleanName(name), starter: cleanStarter(starter), ready: false, lastSeen: Date.now() }] };
      if (limits && process.env.NODE_ENV !== "production") fresh.limits = Object.fromEntries(["turn", "reply", "slow", "gone"].filter((k) => limits[k] > 0).map((k) => [k, +limits[k]]));
      return { room: fresh, game: { players: [uid], seed: null, moves: [] }, out: shown(id, fresh, 0) }; });
    if (made) return made;
  }
  throw fail(503, "could not open a room; try again");
}

// One call for everything that changes a room before the deal: sitting down, the name, the Trader, Ready.
// When both are ready the server picks the seed and the game is on.
export async function sit(uid, roomId, { name, starter, ready } = {}) {
  const id = cleanId(roomId);
  return txn(id, async ({ room, game }) => {
    if (!room || !game) throw fail(404, "no such room"); let seat = seatOf(game, uid);
    if (seat < 0) { if (room.status !== "lobby" || game.players.length >= 2) throw fail(409, "this table is full");
      seat = game.players.length; game.players.push(uid); room.seats.push({ name: cleanName(name), starter: null, ready: false, lastSeen: Date.now() }); }
    if (room.status === "lobby") { const me = room.seats[seat];
      if (name !== undefined) me.name = cleanName(name);
      if (starter !== undefined) { const k = cleanStarter(starter); if (k && room.seats.some((s, i) => i !== seat && s.starter === k)) throw fail(409, "your rival has taken that Trader"); me.starter = k; }
      if (ready !== undefined) me.ready = !!ready;
      if (room.build !== BUILD) room.build = BUILD; // a room opened before a deploy is dealt on the rules now live
      if (room.seats.length === 2 && room.seats.every((s) => s.ready)) { game.seed = 1 + randomInt(2 ** 31 - 2); room.status = "playing"; room.startedAt = Date.now();
        room.seen = { 0: Date.now(), 1: Date.now() }; room.slow = {};
        const r = await replayFor({ Game, setup: setupOf(room, game), log: [], seat: -1, since: Infinity }); room.turn = turnOf(room, r); if (room.turn) room.turn.limit += LIMITS.intro; }
    }
    room.seats[seat].lastSeen = Date.now();
    return { out: shown(id, room, seat) };
  });
}

// Where the room stands, and (once it is dealt) the caller's frames from answer `since` on. `resume`: a table coming back.
// Every look is also a heartbeat: it is how the server knows a table is still there (noted at most every LIMITS.beat).
export async function look(uid, roomId, { since = 0, resume = false, brief = false } = {}) {
  const id = cleanId(roomId), { room, game } = await read(id);
  if (!room || !game) throw fail(404, "no such room");
  const seat = seatOf(game, uid);
  if (seat < 0) return { room: { ...shown(id, room, -1), full: game.players.length >= 2 || room.status !== "lobby" }, frames: null };
  if (room.status === "playing" && Date.now() - ((room.seen && room.seen[seat]) || 0) > LIMITS.beat) { room.seen = { ...(room.seen || {}), [seat]: Date.now() }; await touch(id, seat, room.seen[seat]); }
  if (room.status === "lobby" || brief) return { room: shown(id, room, seat), frames: null }; // brief: only how the room stands
  if (room.build !== BUILD) throw fail(409, "this table was started on an older version of the game");
  const forfeit = room.status === "over" && room.result && room.result.reason === "forfeit" ? room.result.winnerSeat : null;
  if (forfeit == null && room.count < since) return { room: shown(id, room, seat), frames: null }; // nothing new
  const r = await replayFor({ Game, setup: setupOf(room, game), log: logOf(game), seat, since: forfeit != null && !resume ? Infinity : Math.max(0, since | 0), resume: !!resume, forfeit });
  return { room: shown(id, room, seat), frames: r.frames };
}

// One answer. Refused unless it is the caller's answer to give and one the engine is offering. Returns the caller's next frames.
export async function move(uid, roomId, { v, n }) {
  const id = cleanId(roomId);
  return txn(id, async ({ room, game }) => {
    if (!room || !game) throw fail(404, "no such room");
    const seat = seatOf(game, uid); if (seat < 0) throw fail(403, "you are not at this table");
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
}

// THE WAITING PLAYER ASKS THE SERVER TO ACT. The server looks at its own clock and does one of three things:
//   the rival's table has not been heard from for LIMITS.gone   the game ends, and the caller has won it (a forfeit)
//   the rival's time for this question has run out              the server answers for them (defaultAnswer), and the game goes on
//   neither                                                     refused: "not yet"
export async function claim(uid, roomId) {
  const id = cleanId(roomId);
  return txn(id, async ({ room, game }) => {
    if (!room || !game) throw fail(404, "no such room");
    const seat = seatOf(game, uid); if (seat < 0) throw fail(403, "you are not at this table");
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
}

// A REMATCH (decided 2026-12-17: both players go back to the choosing screen). Either player of a finished game may ask. A new
// room is opened for the same two people, nobody ready and no Trader chosen, and the old room points to it (`next`), which is how
// the other table learns of it. Asked twice, or by both, it is the same new room.
export async function rematch(uid, roomId) {
  const id = cleanId(roomId), { room, game } = await read(id);
  if (!room || !game) throw fail(404, "no such room");
  const seat = seatOf(game, uid); if (seat < 0) throw fail(403, "you are not at this table");
  if (room.status !== "over") throw fail(409, "this game is not over");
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
