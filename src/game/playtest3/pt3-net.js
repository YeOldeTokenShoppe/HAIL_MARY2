// ONLINE PLAY, the shared part (2026-12-17). Step 1 of the build brief ("Playtest 3 online play: build brief"): the replay proof.
// The server never stores a game. It stores the setup, the seed and the answers the players gave, and rebuilds the game by
// playing the answers back into a fresh engine. This file holds what that needs, and nothing here touches the engine:
//
//   encodeAnswer / decodeAnswer   an answer as plain JSON. A policy answers with live objects (a card, an action, a player), which
//                                 mean nothing in another game object; they are sent by position instead.
//   recording(policy, log)        wraps a policy so every answer it gives is written to `log`, encoded
//   replayPolicy(shape, tape)     a policy that answers from a log, and stops the engine (NeedAnswer) at the first unanswered question
//   shapeOf(policy)               which questions a policy answers. The engine asks `if (p.policy.pickDraw)` before some questions,
//                                 so a replay must offer exactly the methods the original did.
//   stateHash(g)                  a short fingerprint of everything in the game, for the tests
//
//
// Step 3, views and frames (the second half of this file):
//   tagCards(g)                   gives every card of a new game a number (uid), so a card can be followed from one view to the next
//   capture(g, extra, who)        the game as one seat may see it, as JSON: the rival's hand and every deck face down, no dice, no policies
//   rebuild(Game, view)           that JSON as a real Game object again, so render(), the Coach and legalActions work on it unchanged
//   replayFor({...})              what a server request does: replay the log for one seat and hand back the frames it has not seen yet
//
// Read by pt3-net-test.mjs and pt3-view-test.mjs today; by the server routes (src/app/api/pt3-*) and the table's online driver later.
import { byKey } from './pt3-sim.js';

// ── where a game object lives ──
// Every card is in exactly one place: a zone of a seat, or one of the Market piles. A reference is [seat, zone, index].
const SEAT_ZONES = ['hand', 'invest', 'hazards', 'artifacts', 'seeds', 'standing', 'shorts', 'discard', 'deck'];
const SEAT_SLOTS = ['trader', 'location'];
function locate(g, o) {
  for (const p of g.players) {
    for (const z of SEAT_ZONES) { const i = (p[z] || []).indexOf(o); if (i >= 0) return [p.idx, z, i]; }
    for (const z of SEAT_SLOTS) if (p[z] === o) return [p.idx, z, 0];
  }
  for (const z of ['fates', 'fatesGone']) { const i = (g[z] || []).indexOf(o); if (i >= 0) return [-1, z, i]; }
  if (g.fateNow && g.fateNow.card === o) return [-1, 'fateNow', 0];
  return null;
}
function resolve(g, [seat, z, i]) {
  if (seat < 0) return z === 'fateNow' ? g.fateNow.card : g[z][i];
  const p = g.players[seat]; return SEAT_SLOTS.includes(z) ? p[z] : p[z][i];
}
const isObj = (v) => v !== null && typeof v === 'object';
const isRef = (g, v) => isObj(v) && (g.players.includes(v) || !!locate(g, v));

// ── a value as JSON, and back ──
// stats.loose counts objects that are neither a player nor a card in a zone nor a plain literal the engine can rebuild: they
// arrive as a copy, so anything that compares them by identity would miss. The tests report the count; it should be 0.
export function encodeValue(g, v, stats) {
  if (v === undefined || v === null) return null;
  if (!isObj(v)) return v;
  if (g.players.includes(v)) return { $p: v.idx };
  const at = locate(g, v); if (at) return { $c: at };
  if (Array.isArray(v)) return v.map((x) => encodeValue(g, x, stats));
  if (stats && (v.key || v.type)) stats.loose = (stats.loose || 0) + 1; // looks like a card, but is in no zone
  return { $o: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, encodeValue(g, x, stats)])) };
}
export function decodeValue(g, v) {
  if (!isObj(v)) return v;
  if (Array.isArray(v)) return v.map((x) => decodeValue(g, x));
  if ('$p' in v) return g.players[v.$p];
  if ('$c' in v) return resolve(g, v.$c);
  if ('$o' in v) return Object.fromEntries(Object.entries(v.$o).map(([k, x]) => [k, decodeValue(g, x)]));
  throw new Error('pt3-net: unknown encoded value ' + JSON.stringify(v));
}

// ── a main action against the engine's own list ──
// legalActions(p) builds fresh objects on every call, so an action is matched by what it says: same `t`, same card, same choice.
// A player may add to a legal action (the drink they pressed on a pull, the Asset a Short is put on): those ride along as `x`.
function covers(g, legal, got) { // every field of the legal action is in the answer, and equal
  for (const k of Object.keys(legal)) {
    const a = legal[k], b = got[k];
    if (a === b) continue;
    if (a == null && b == null) continue;
    if (isObj(a) && isObj(b) && !isRef(g, a) && !isRef(g, b) && !Array.isArray(a)) { if (!covers(g, a, b)) return false; continue; }
    return false;
  }
  return true;
}
function extras(g, legal, got, stats) { // what the answer adds to the legal action, encoded; null when it adds nothing
  let out = null;
  for (const k of Object.keys(got)) {
    const a = legal[k], b = got[k];
    if (!(k in legal) || (a == null && b != null)) { if (b !== undefined) (out ||= {})[k] = encodeValue(g, b, stats); continue; }
    if (isObj(a) && isObj(b) && a !== b && !isRef(g, a) && !isRef(g, b)) { const inner = extras(g, a, b, stats); if (inner) (out ||= {})[k] = { $x: inner }; }
  }
  return out;
}
const countKeys = (x) => (x ? Object.values(x).reduce((n, v) => n + (v && v.$x ? countKeys(v.$x) : 1), 0) : 0);
function merge(g, legal, x) {
  const out = { ...legal };
  for (const [k, v] of Object.entries(x || {})) out[k] = v && v.$x ? merge(g, legal[k] || {}, v.$x) : decodeValue(g, v);
  return out;
}

// ── one answer ──
// main:            { i, x? }     the index into g.legalActions(p), and what the player added to it
//                  { raw }       an action that is not on the list (the tests count these: the server must refuse them)
// a pick from a list the engine offered:  { l: [argument, index] }
// anything else:   { v }         true / false / null, a drink's key, or a card by its place
export function encodeAnswer(g, p, ask, args, res, stats) {
  const note = (k) => { if (stats) { const s = (stats.kinds ||= {}); s[k] = (s[k] || 0) + 1; } };
  if (ask === 'main') {
    const act = res || { t: 'pass' }, L = g.legalActions(p); let best = -1, bx = null, bn = Infinity;
    for (let i = 0; i < L.length; i++) { if (!covers(g, L[i], act)) continue; const x = extras(g, L[i], act, null), n = countKeys(x); if (n < bn) { best = i; bx = x; bn = n; if (!n) break; } }
    if (best < 0) { note('main:raw:' + act.t); return { raw: encodeValue(g, act, stats) }; }
    if (!bx) { note('main:exact'); return { i: best }; }
    const x = extras(g, L[best], act, stats); note('main:extra:' + act.t + ':' + Object.keys(x).map((k) => (x[k].$x ? k + '.' + Object.keys(x[k].$x).join('+') : k)).join('+'));
    return { i: best, x };
  }
  if (isObj(res)) for (let a = 0; a < args.length; a++) if (Array.isArray(args[a])) { const i = args[a].indexOf(res); if (i >= 0) { note(ask + ':list'); return { l: [a, i] }; } }
  note(ask + ':' + (isObj(res) ? 'ref' : typeof res));
  return { v: encodeValue(g, res, stats) };
}
export function decodeAnswer(g, p, ask, args, e) {
  if (ask === 'main') {
    if ('raw' in e) return decodeValue(g, e.raw);
    const L = g.legalActions(p); if (!(e.i >= 0 && e.i < L.length)) throw new Desync(`main: option ${e.i} of ${L.length}`);
    return e.x ? merge(g, L[e.i], e.x) : L[e.i];
  }
  if ('l' in e) { const list = args[e.l[0]]; if (!Array.isArray(list) || !(e.l[1] >= 0 && e.l[1] < list.length)) throw new Desync(`${ask}: pick ${e.l[1]} of a list of ${list && list.length}`); return list[e.l[1]]; }
  return decodeValue(g, e.v);
}

// IS THIS AN ANSWER A PLAYER MAY SEND? The server's check, on the real game, before an answer is written to the log.
// decodeAnswer already refuses an index off the end of a list. This refuses the rest: an action that is not on the list at all,
// additions the table never makes, and a card named by its place that is not the asked seat's to name. (The engine trusts its
// policies: discardOne's answer is spliced out of the hand unchecked, so a rival's card named there would be moved.)
const YESNO = new Set(['useEnigma', 'useHeart', 'acceptRose', 'useLimit', 'takeOffer', 'acceptCan', 'openCan', 'acceptTrade', 'useMiracle', 'acceptGift', 'dueDiligence', 'beforeDraw', 'buryFate']); // buryFate: the Coffee's choice (2026-12-19)
const OWN_ZONE = { discardOne: ['hand'], pawnCard: ['hand'], coldMove: ['invest'] }; // a card of the asked seat's own, by its place
export function answerAllowed(g, p, ask, args, e) {
  const no = (why) => { throw new Desync(`${ask}: ${why}`); };
  if (!isObj(e) || Array.isArray(e)) no('not an answer');
  const plain = (v) => v === null || ['boolean', 'number', 'string'].includes(typeof v);
  const rivalAsset = (v) => isObj(v) && Array.isArray(v.$c) && v.$c[0] >= 0 && v.$c[0] !== p.idx && v.$c[1] === 'invest' && g.players[v.$c[0]] && v.$c[2] >= 0 && v.$c[2] < g.players[v.$c[0]].invest.length;
  if (ask === 'main') {
    if ('raw' in e) no('an action that is not on the list');
    const L = g.legalActions(p); if (!Number.isInteger(e.i) || e.i < 0 || e.i >= L.length) no(`option ${e.i} of ${L.length}`);
    if (e.x == null) return true; const t = L[e.i].t, keys = Object.keys(e.x);
    for (const k of keys) {
      if (t === 'pull' && k === 'pick' && typeof e.x.pick === 'string' && g.rules.slot && g.rules.slot.drinks && e.x.pick in g.rules.slot.drinks) continue; // the drink pressed
      if (t === 'play' && k === 'choice' && L[e.i].c && L[e.i].c.short) { const c = e.x.choice, inner = c && c.$x ? c.$x : c && c.$o; // The Short: the Asset it is put on
        if (inner && Object.keys(inner).every((q) => q === 'asset') && rivalAsset(inner.asset)) continue; }
      if (t === 'play' && k === 'choice' && L[e.i].c && L[e.i].c.type === 'artifact') { const c = e.x.choice, inner = c && c.$x ? c.$x : c && c.$o, d = inner && inner.drop; // a Relic played onto a full tray: which of your own Relics makes room (2026-12-19; the bot names one, and a seat's own Relic is its to name)
        if (inner && Object.keys(inner).every((q) => q === 'drop') && isObj(d) && Array.isArray(d.$c) && d.$c[0] === p.idx && d.$c[1] === 'artifacts' && d.$c[2] >= 0 && d.$c[2] < p.artifacts.length) continue; }
      no(`"${k}" added to a ${t}`);
    }
    return true;
  }
  if ('l' in e) { const [a, i] = Array.isArray(e.l) ? e.l : []; if (!Array.isArray(args[a]) || !Number.isInteger(i) || i < 0 || i >= args[a].length) no('a pick off the list'); return true; }
  if (!('v' in e)) no('not an answer');
  const v = e.v;
  if (YESNO.has(ask)) { if (!plain(v)) no('wants yes or no'); return true; }
  if (OWN_ZONE[ask]) { if (v === null && ask !== 'discardOne') return true;
    if (!(isObj(v) && Array.isArray(v.$c) && v.$c[0] === p.idx && OWN_ZONE[ask].includes(v.$c[1]) && v.$c[2] >= 0 && v.$c[2] < p[v.$c[1]].length)) no('not a card of yours'); return true; }
  if (ask === 'shortPick') { if (v !== null && !rivalAsset(v)) no('not a rival\'s Asset'); return true; }
  if (ask === 'holdPick') { if (v === null) return true; const o = isObj(v) && v.$o; // { a: the Asset } and, from a bot, a number or two beside it
    if (!o || !Object.entries(o).every(([k, x]) => (k === 'a' ? x === null || rivalAsset(x) : plain(x)))) no('not a rival\'s Asset'); return true; }
  if (plain(v)) return true; // a number off a list of numbers (the Prediction Market's odds), or nothing: the engine checks these itself
  no('names something that is not on offer');
}

// THE ANSWER GIVEN FOR A PLAYER WHO DOES NOT ANSWER (step 6: the turn timer). The least that can be done: end the turn, say no,
// let go of the newest card. Encoded, as a table would send it; the server logs it like any other answer.
export function defaultAnswer(g, p, ask, args) {
  if (ask === 'main') { const L = g.legalActions(p), i = L.findIndex((a) => a.t === 'pass'); return { i: i < 0 ? L.length - 1 : i }; }
  if (ask === 'discardOne') return { v: { $c: [p.idx, 'hand', p.hand.length - 1] } };
  if (ask === 'pickDraw') return { l: [0, 0] }; // the top card, as if there had been no choice
  if (ask === 'auditPick') return Array.isArray(args[0]) && args[0].length ? { l: [0, 0] } : { v: null };
  return { v: YESNO.has(ask) && ask !== 'beforeDraw' ? false : null };
}
// The engine's result for a game that ends without the engine ending it (a forfeit): the same shape Game.run() returns.
export function resultOf(g, winnerIdx, extra = {}) {
  const w = g.players[winnerIdx] || null;
  return { winner: w ? w.name : null, winnerIdx: w ? w.idx : -1, turns: g.turnNo, ...extra,
    players: g.players.map((q) => ({ name: q.name, recipe: q.recipe, trader: q.trader ? q.trader.key : null, starter: q.starter || null, pros: q.pros, cash: q.cash, paper: q.invest.reduce((s, a) => s + g.paperValue(a), 0), ...q.stats })) };
}

// ── policies ──
export class NeedAnswer extends Error { constructor(seat, ask, args = []) { super(`pt3-net: seat ${seat} is asked "${ask}"`); this.seat = seat; this.ask = ask; this.args = args; } }
export class Desync extends Error {}

// Which questions a policy answers, and its plain flags (`human` words a few log lines). Symbols and the constructor are not questions.
export function shapeOf(policy) {
  const asks = new Set(), flags = {};
  for (let o = policy; o && o !== Object.prototype; o = Object.getPrototypeOf(o)) for (const k of Object.getOwnPropertyNames(o)) {
    if (k === 'constructor') continue; const d = Object.getOwnPropertyDescriptor(o, k);
    if (typeof d.value === 'function') asks.add(k); else if (o === policy && ['boolean', 'number', 'string'].includes(typeof d.value)) flags[k] = d.value;
  }
  return { asks: [...asks].sort(), flags };
}

// Every answer the policy gives goes to `log` as { seat, ask, v, h? }. The engine sees the policy's own answer, untouched.
// `picks` is called without an await (Game.pull), so an answer that is not a promise is passed back as it is.
export function recording(policy, log, { hash = false, stats = null } = {}) {
  return new Proxy(policy, { get(target, prop) {
    const val = target[prop]; if (typeof val !== 'function' || typeof prop !== 'string') return val;
    return (g, p, ...args) => {
      const done = (res) => { const e = { seat: p.idx, ask: prop, v: encodeAnswer(g, p, prop, args, res, stats) }; if (hash) e.h = stateHash(g); log.push(e); return res; };
      const r = val.call(target, g, p, ...args); return r && typeof r.then === 'function' ? r.then(done) : done(r);
    };
  } });
}

// A policy that answers from the tape. One tape is shared by every seat of a game: { log, i, check? }.
// When the tape runs out the engine is stopped where it stands, by a NeedAnswer that names the seat and the question.
export function replayPolicy(shape, tape) {
  const policy = { ...shape.flags };
  for (const ask of shape.asks) policy[ask] = (g, p, ...args) => {
    if (tape.onAsk) tape.onAsk(g, p, ask, args);
    if (tape.i >= tape.log.length) throw new NeedAnswer(p.idx, ask, args);
    const e = tape.log[tape.i];
    if (e.seat !== p.idx || e.ask !== ask) throw new Desync(`answer ${tape.i} is seat ${e.seat} "${e.ask}", but the engine asks seat ${p.idx} "${ask}"`);
    if (tape.check) tape.check(g, e, tape.i);
    tape.i++; return decodeAnswer(g, p, ask, args, e.v);
  };
  return policy;
}

// ── a fingerprint of the whole game ──
// Every card of every zone by key and order, the money, the Market piles, the turn. Two games with the same hash are, for
// the engine's purposes, the same game. (FNV-1a over the JSON; eight hex digits.)
export function stateShape(g) {
  const keys = (a) => (a || []).map((c) => (c && c.key) || '?').join(',');
  return { t: g.turnNo, over: !!g.over, win: g.winner ? g.winner.idx : -1, active: g.active ? g.active.idx : -1,
    fates: keys(g.fates), gone: keys(g.fatesGone), now: g.fateNow && g.fateNow.card ? g.fateNow.card.key : null, fx: Object.keys(g.fx || {}).sort().join(','),
    seats: g.players.map((p) => ({ cash: p.cash, liq: p.liq, pros: p.pros, deeds: p.deeds, miracles: p.miracles, hail: !!p.hailUsed, can: p.can || null, purse: p.purse ?? null,
      trader: p.trader ? [p.trader.key, p.trader.credNow ?? null, !!p.trader.earned, !!p.trader.disgraced] : null, location: p.location ? p.location.key : null,
      ...Object.fromEntries(SEAT_ZONES.map((z) => [z, keys(p[z])])) })) };
}
export function stateHash(g) {
  const s = JSON.stringify(stateShape(g)); let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

// ══ STEP 3: VIEWS AND FRAMES ══

// Every card of a new game gets a number, in a fixed order, straight after `new Game(...)`. No card is made after the deal.
export function tagCards(g) {
  let n = 0; const tag = (c) => { if (c && c.uid == null) c.uid = ++n; };
  for (const p of g.players) { for (const z of SEAT_ZONES) (p[z] || []).forEach(tag); for (const z of SEAT_SLOTS) tag(p[z]); }
  for (const z of ['fates', 'fatesGone']) (g[z] || []).forEach(tag);
  return n;
}
const isCard = (o) => isObj(o) && o.uid != null && typeof o.key === 'string' && !!byKey[o.key];
const HIDDEN = () => ({ hidden: true, key: 'hidden', type: 'hidden', name: 'Face-down card' });

// What one seat may not see. `seen`: cards of a rival's hand this seat has been shown (The Audit), for as long as they stay there.
// `shown`: cards the question in front of this seat puts on the table (the cards a draw chooses between, a card offered in a trade).
export function hiddenFrom(g, seat, { seen = null, shown = null } = {}) {
  const me = g.players[seat], H = new Set(), open = (c) => (shown && shown.has(c)) || false;
  for (const q of g.players) {
    if (q !== me) for (const c of q.hand) if (!(seen && seen.has(c)) && !open(c)) H.add(c);
    for (const c of q.deck) if (!open(c)) H.add(c);
  }
  const peek = me && g.fates && g.foresees(me); // the next Market Report, to a seat that may read it
  (g.fates || []).forEach((c, i) => { if (!(i === 0 && peek) && !open(c)) H.add(c); });
  for (const c of H) if (!isCard(c)) H.delete(c);
  return H;
}
const SKIP = new Set(['policy', 'hooks', 'rng', 'verbose']);
const same = (a, b) => a === b || (isObj(a) && isObj(b) && JSON.stringify(a) === JSON.stringify(b));

// EVERY OBJECT KEEPS ITS NUMBER. The table holds on to things between redraws (the seat whose turn it was, the Market Report
// already shown, the cards The Audit laid open) and compares them by identity. So each object of a game has one number (oid) for
// the whole game, and the table's copy of it is updated in place (applyView) instead of being made again.
// The numbers are given in the order the objects are first met, walking the whole game (hidden cards too, so the order does not
// depend on the seat) at the deal, at every hook and at every question: the same in every replay of the same log.
export const newIdentity = () => ({ map: new WeakMap(), next: 1 });
function children(g, v) { // what an object holds, as capture() writes it: a card by what differs from its design
  if (Array.isArray(v)) return v;
  if (v instanceof Set) return [...v];
  if (isCard(v)) { const D = byKey[v.key], out = []; for (const k of Object.keys(v)) if (isObj(v[k]) && !(k in D && same(D[k], v[k]))) out.push(v[k]); return out; }
  const out = []; for (const k of Object.keys(v)) if (!SKIP.has(k) && isObj(v[k])) out.push(v[k]); return out;
}
export function stamp(g, extra, idn) {
  const went = new Set(), walk = (v) => { if (!isObj(v) || went.has(v)) return; went.add(v); if (!idn.map.has(v)) idn.map.set(v, idn.next++); for (const c of children(g, v)) walk(c); };
  walk(g); walk(extra);
}

// The game (and anything else that points into it: a hook's arguments, a question's) as one graph of plain JSON.
// Every object is written once, under its number, so what was one object is one object again in the table.
// A card is written as its key and whatever differs from its design; a hidden card as { $h: 1 } wherever it is referred to.
export function capture(g, extra, { seat, seen = null, shown = null, idn = newIdentity() } = {}) {
  stamp(g, extra, idn);
  const hidden = hiddenFrom(g, seat, { seen, shown }), done = new Set(), objs = {};
  const enc = (v) => {
    if (v === null || v === undefined || typeof v === 'function' || typeof v === 'symbol') return null;
    if (!isObj(v)) return typeof v === 'number' && !Number.isFinite(v) ? null : v;
    if (hidden.has(v)) return { $h: 1 };
    const id = idn.map.get(v); if (done.has(v)) return { $r: id }; done.add(v);
    if (Array.isArray(v)) objs[id] = { a: v.map(enc) };
    else if (v instanceof Set) objs[id] = { a: [...v].map(enc) };
    else if (isCard(v)) { const D = byKey[v.key], d = {}, gone = [];
      for (const k of Object.keys(v)) if (typeof v[k] !== 'function' && v[k] !== undefined && !(k in D && same(D[k], v[k]))) d[k] = enc(v[k]);
      for (const k of Object.keys(D)) if (!(k in v)) gone.push(k);
      objs[id] = gone.length ? { c: v.key, d, x: gone } : { c: v.key, d }; }
    else { const o = {}; for (const k of Object.keys(v)) { if (SKIP.has(k) || typeof v[k] === 'function' || v[k] === undefined) continue; o[k] = enc(v[k]); }
      if (g.players.includes(v)) o.policy = { $pol: v.idx === seat };
      objs[id] = { o }; }
    return { $r: id };
  };
  const root = enc(g), ex = enc(extra);
  return { seat, root, extra: ex, objs };
}

// A view laid over the table's copy of the game. `reg` is the table's objects by number (a Map; a new one makes a new game).
// What is already there is emptied and refilled, never replaced: `g`, each seat and each card stay the same objects from the
// deal to the end. The game it returns has the engine's own methods, no dice and no policies of its own; a seat's policy, the
// hooks and the dice are left as the table set them. Returns { g, extra }.
const KEEP = new Set(['policy', 'hooks', 'rng']);
export function applyView(Game, view, reg = new Map()) {
  const fresh = [];
  for (const [id, e] of Object.entries(view.objs)) if (!reg.has(+id)) { reg.set(+id, e.a ? [] : {}); fresh.push(+id); }
  const dec = (v) => { if (!isObj(v)) return v; if ('$r' in v) return reg.get(v.$r); if ('$h' in v) return HIDDEN(); if ('$pol' in v) return { human: v.$pol }; return v; };
  for (const [id, e] of Object.entries(view.objs)) { const o = reg.get(+id);
    if (e.a) { o.length = 0; for (const x of e.a) o.push(dec(x)); continue; }
    const next = e.c ? { ...byKey[e.c] } : {}; for (const [k, x] of Object.entries(e.c ? e.d : e.o)) { if (KEEP.has(k) && k in o) continue; next[k] = dec(x); }
    if (e.x) for (const k of e.x) delete next[k];
    for (const k of Object.keys(o)) if (!(k in next) && !KEEP.has(k)) delete o[k];
    Object.assign(o, next);
  }
  const g = dec(view.root);
  if (Object.getPrototypeOf(g) !== Game.prototype) { Object.setPrototypeOf(g, Game.prototype); g.rng = () => { throw new Error('pt3-net: a view has no dice'); }; g.hooks = g.hooks || null; }
  // liq and pros are accessors the engine hangs on each seat (Game.oneMoney), so they are not in the JSON: hang them once.
  if (typeof g.oneMoney === 'function') for (const p of g.players) if (!Object.getOwnPropertyDescriptor(p, 'liq')) { const cash = p.cash; g.oneMoney(p); p.cash = cash; }
  // forget what is no longer on the table, except cards: a card that goes face down comes back as itself
  const live = new Set(Object.keys(view.objs).map(Number)); for (const [id, o] of reg) if (!live.has(id) && !(o && o.uid != null)) reg.delete(id);
  return { g, extra: dec(view.extra) };
}
export const rebuild = (Game, view) => applyView(Game, view, new Map()); // a view as a Game of its own (the tests)

// The cards a question shows the seat it is put to: a card among the arguments, or one level inside a list or a small record.
// A player among the arguments is not opened: being asked about a rival shows nothing of their hand, except by The Audit.
function shownBy(g, ask, args) {
  const S = new Set(), add = (x) => { if (isCard(x)) S.add(x); };
  for (const a of args) { if (!isObj(a) || g.players.includes(a)) continue; add(a);
    if (Array.isArray(a)) for (const x of a) { add(x); if (isObj(x) && !isCard(x) && !g.players.includes(x)) Object.values(x).forEach(add); }
    else if (!isCard(a)) Object.values(a).forEach(add); }
  if (ask === 'auditPick') for (const a of args) if (g.players.includes(a)) a.hand.forEach(add); // the person is shown the hand
  return S;
}

// WHAT A SERVER REQUEST DOES. Rebuild the game from its setup and log, as `seat` sees it, and return the frames from answer `since` on.
//   setup   { seed, rules?, you?, seats: [{ name, recipe, starter, shape }] }   shape: shapeOf(the policy that seat answers with)
//           you: the seat being served is named YOU in its own copy, as the table's words expect ("You draw", "YOU WIN"); the
//           rival keeps their name. A name words log lines and nothing else.
//   resume  a table coming back to a game in progress: one 'deal' frame of the table as it stands, then the question
//   forfeit a seat: the game was ended where it stands, and that seat won. The last frame is 'over' in place of a question.
//   returns { frames, pending: { seat, ask } | null, over, result, count }  (and, for the server's own use: game, pendingArgs, seen)
// A frame is { n, kind, ...view }. `n`: how many answers had been given. `kind`: 'deal' (the table as dealt, when since is 0); the
// hook the table would have been called with ('render', 'onAction', ...; its arguments are the frame's `extra`); 'ask', the question
// now in front of this seat (its arguments are `extra`); 'wait', when the rival is the one being asked; 'over' (the result is `extra`).
// The seat's own policy is marked human, the rival's is not, so the log lines read as the table's always have: your draws by name,
// the rival's without. (The flag words lines only; pt3-view-test.mjs checks the game is the same game either way.)
export async function replayFor({ Game, setup, log, seat, since = 0, check = null, everyFrame = false, resume = false, forfeit = null }) {
  const tape = { log, i: 0, check }, frames = [], seen = new Set(), idn = newIdentity();
  const prune = (g) => { for (const c of seen) if (!g.players.some((q) => q.idx !== seat && q.hand.includes(c))) seen.delete(c); };
  tape.onAsk = (g, p, ask, args) => { stamp(g, args, idn); if (ask === 'auditPick' && p.idx === seat) for (const a of args) if (g.players.includes(a)) a.hand.forEach((c) => seen.add(c)); };
  // The engine keeps its log lines only when `verbose`, and then prints them all when the game ends: keep them, print nothing.
  class Quiet extends Game { log(t) { this.lines.push(`[T${this.turnNo}] ${t}`); } }
  const g = new Quiet({ seed: setup.seed, rules: setup.rules || {}, players: setup.seats.map((s, i) => ({ name: setup.you && i === seat ? 'YOU' : s.name, recipe: s.recipe, starter: s.starter || null,
    policy: replayPolicy({ asks: s.shape.asks, flags: { ...s.shape.flags, human: i === seat } }, tape) })) });
  Object.setPrototypeOf(g, Game.prototype); g.log = Quiet.prototype.log; // the table's copy is a plain Game: so is this one, but for its log
  tagCards(g); stamp(g, null, idn);
  if (resume) since = Infinity; // a table coming back to a game: only where things stand now
  const live = () => everyFrame || tape.i >= since;
  if (everyFrame || since === 0) frames.push({ n: 0, kind: 'deal', ...capture(g, null, { seat, seen, idn }) });
  g.hooks = new Proxy({}, { get: (_, kind) => (typeof kind !== 'string' ? undefined : (...args) => { stamp(g, args, idn); if (live()) { prune(g); frames.push({ n: tape.i, kind, ...capture(g, args, { seat, seen, idn }) }); } }) });
  let pending = null, pendingArgs = null, result = null;
  try { result = await g.run(); }
  catch (err) { if (!(err instanceof NeedAnswer)) throw err; pending = { seat: err.seat, ask: err.ask }; pendingArgs = err.args; prune(g);
    if (resume) frames.push({ n: tape.i, kind: 'deal', resumed: true, ...capture(g, null, { seat, seen, idn }) });
    if (forfeit != null) { result = resultOf(g, forfeit, { forfeit: true }); frames.push({ n: tape.i, kind: 'over', ...capture(g, result, { seat, seen, idn }) }); } // the game ended here, by a forfeit: no question is put
    else if (err.seat === seat) frames.push({ n: tape.i, kind: 'ask', ask: err.ask, ...capture(g, err.args, { seat, seen, idn, shown: shownBy(g, err.ask, err.args) }) });
    else frames.push({ n: tape.i, kind: 'wait', ask: err.ask, ...capture(g, null, { seat, seen, idn }) }); }
  if (!pending && resume) frames.push({ n: tape.i, kind: 'deal', resumed: true, ...capture(g, null, { seat, seen, idn }) });
  if (!pending) frames.push({ n: tape.i, kind: 'over', ...capture(g, result, { seat, seen, idn }) });
  return { frames, pending, over: !pending, result, count: tape.i, game: g, pendingArgs, seen };
}

// ══ STEP 4: THE STAND-IN SERVER ══
// What the routes will do (src/app/api/pt3-*), in one object, so the table can be driven by frames before any server exists, and
// so a test can play whole games through it. It owns the setup and the log; nobody else sees either.
//   bots    { [seat]: policy }   seats the server answers for itself (the Bot). A bot is asked on the real game, as in a local game.
//   start(seat)        the frames from the deal to that seat's first question
//   move(seat, v)      one encoded answer from that seat; the frames from there to its next question. Refused (an Error) when it is
//                      not that seat's turn to answer, or the answer is not one the engine is offering.
export function standInServer({ Game, setup, bots = {} }) {
  const log = [];
  async function advance(seat, since) {
    for (;;) { const r = await replayFor({ Game, setup, log, seat, since });
      const bot = r.pending && bots[r.pending.seat]; if (!bot) return { frames: r.frames, pending: r.pending, over: r.over, count: log.length };
      const p = r.game.players[r.pending.seat], ask = r.pending.ask, res = await bot[ask](r.game, p, ...r.pendingArgs);
      log.push({ seat: p.idx, ask, v: encodeAnswer(r.game, p, ask, r.pendingArgs, res) }); }
  }
  return {
    get count() { return log.length; },
    start: (seat) => advance(seat, 0),
    async move(seat, v) {
      const r = await replayFor({ Game, setup, log, seat: -1, since: Infinity }); // the real game, at the question
      if (!r.pending || r.pending.seat !== seat) throw new Error('pt3-net: it is not your turn to answer');
      answerAllowed(r.game, r.game.players[seat], r.pending.ask, r.pendingArgs, v); // throws (Desync) if it names nothing on offer
      decodeAnswer(r.game, r.game.players[seat], r.pending.ask, r.pendingArgs, v);
      const n = log.length; log.push({ seat, ask: r.pending.ask, v: JSON.parse(JSON.stringify(v)) });
      return advance(seat, n + 1);
    },
  };
}

// THE TABLE'S SIDE of a game played by frames. `seat`: yours. `policy`: who answers for it (the table's HumanPolicy; a bot in the
// tests). `hooks()`: the table's hooks, asked for at each frame, as the engine would call them. Returns the result at the end.
//   const d = frameDriver({ Game, server, seat }); const g = await d.deal(); ...set g.hooks, the seat's policy...; const r = await d.run(policy);
export function frameDriver({ Game, server, seat }) {
  const reg = new Map(); let g = null, queue = [], before, resumed = false, asking = false;
  const lay = (f) => { const r = applyView(Game, f, reg); g = r.g; return r.extra; };
  return {
    async deal() { const r = await server.start(seat); queue = r.frames; const f = queue.shift(); if (!f || f.kind !== 'deal') throw new Error('pt3-net: no deal'); resumed = !!f.resumed; lay(f); return g; },
    get resumed() { return resumed; },
    get asking() { return asking; }, // a question is in front of the player now // the table came back to a game under way: there is no deal to show
    async run(policy) {
      for (;;) { const f = queue.shift(); if (!f) throw new Error('pt3-net: the frames ran out before a question');
        const extra = lay(f), me = g.players[seat], hooks = g.hooks || {};
        if (f.kind === 'over') return extra;
        if (f.kind === 'wait') { queue = (await server.wait(seat, f.n)).frames; continue; } // a rival who is a person: step 5
        if (f.kind === 'ask') { const args = extra || []; asking = true; let res; try { res = await policy[f.ask](g, me, ...args); } finally { asking = false; } queue = (await server.move(seat, encodeAnswer(g, me, f.ask, args, res))).frames; continue; }
        if (f.kind === 'beforeAction') { before = hooks.beforeAction ? hooks.beforeAction(...(extra || [])) : undefined; continue; } // the table's own note of how things stood
        const args = [...(extra || [])]; if (f.kind === 'onAction') args[2] = before;
        if (typeof hooks[f.kind] === 'function') await hooks[f.kind](...args);
      }
    },
  };
}

// ══ STEP 5: THE REAL SERVER, from the table's side ══
// The same three calls as the stand-in, made over the wire. `api(op, body)` posts to /api/pt3 and returns its JSON (the table's
// pt3Api). The table is not told when its rival answers: while it waits it looks again every `pause` ms.
//   start   waits in the lobby until the game is dealt, then the frames from the deal; a table coming back to a game already
//           under way is given the table as it stands (resume)
export function roomServer({ api, room, pause = 1500, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), onRoom = null }) {
  let last = 0; const took = (out) => { if (out.frames && out.frames.length) last = out.frames.at(-1).n; if (onRoom) onRoom(out.room); return out; };
  return {
    get last() { return last; }, // how many answers this table knows of
    async start() { for (;;) { const seen = await api('look', { room, since: 0, resume: true }); // resume: nothing but where things stand
        if (seen.frames) { if (seen.room.count === 0) return took(await api('look', { room, since: 0 })); return took(seen); } // a fresh game is shown from the deal
        if (onRoom) onRoom(seen.room); await sleep(pause); } },
    // An answer that may or may not have landed (the line dropped, or the server says the table has moved on): look before
    // trying anything again, so the same answer is never given twice.
    async move(seat, v) { try { return took(await api('move', { room, v, n: last })); }
      catch (err) { for (let tries = 0; tries < 4; tries++) { await sleep(pause); try { const out = await api('look', { room, since: last + 1 }); if (out.frames && out.frames.length) return took(out); break; } catch {} } throw err; } },
    async wait(seat, n) { for (let bad = 0; ;) { await sleep(pause); let out; try { out = await api('look', { room, since: n + 1 }); bad = 0; } catch (err) { if (++bad > 20 || (err.status && err.status < 500)) throw err; continue; } // a dropped line is tried again
        if (out.frames && out.frames.length) return took(out); if (onRoom) onRoom(out.room); } },
  };
}
