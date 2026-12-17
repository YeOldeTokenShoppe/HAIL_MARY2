#!/usr/bin/env node
// ONLINE PLAY, step 3: VIEWS AND FRAMES (2026-12-17). Reads the engine, changes nothing.
// The server sends each seat the game as that seat may see it (pt3-net.js: capture), and the table turns it back into a Game
// (rebuild). For each seed, deck pairing and seat, a recorded bot game is replayed as the server would for that seat, and:
//   same game   marking a seat's policy human (which words the log) must not change the game: fingerprints are checked at every answer
//   no leak     no frame may hold the number (uid) of a card that seat cannot see: the rival's hand, either deck, the Market pile;
//               and no log line may name a card the rival drew
//   same moves  at every main action put to the seat, the rebuilt view must list the same legal moves, in the same order, as the real game
//   same table  what the seat can see (its hand, both portfolios, cash, the piles' sizes) must be the same in the view as in the real game
// It also reports how big a frame is and how many a request carries.
//   node pt3-view-test.mjs [--games 200] [--seed 1] [--bots greedy|random|both]
import { Game, GreedyBot, RandomBot, makeRng } from './pt3-sim.js';
import { recording, shapeOf, stateHash, replayFor, rebuild, hiddenFrom, tagCards, replayPolicy, capture } from './pt3-net.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const GAMES = +arg('games', 200), SEED = +arg('seed', 1), BOTS = arg('bots', 'both');
const PAIRS = [['devotion', 'degen'], ['degen', 'devotion'], ['shuffle', 'shuffle']], KINDS = BOTS === 'both' ? ['greedy', 'random'] : [BOTS];
const bot = (kind, seed, i) => (kind === 'random' ? new RandomBot(makeRng(seed * 31 + i)) : new GreedyBot());
const T = { games: 0, seats: 0, ok: 0, fail: [], frames: 0, bytes: 0, maxBytes: 0, asks: 0, mains: 0, kinds: {}, perReq: [] };
const ref = (g, v) => (v && typeof v === 'object' ? (g.players.includes(v) ? 'P' + v.idx : v.hidden ? 'H' : v.uid != null ? 'c' + v.uid : Array.isArray(v) ? v.map((x) => ref(g, x)) : Object.fromEntries(Object.keys(v).sort().map((k) => [k, ref(g, v[k])]))) : v ?? null);
const moves = (g, p) => JSON.stringify(g.legalActions(p).map((a) => ref(g, a)));
const table = (g, seat) => JSON.stringify(g.players.map((q) => ({ cash: q.cash, liq: q.liq, deeds: q.deeds, miracles: q.miracles, trader: q.trader ? [q.trader.uid, q.trader.credNow ?? null] : null,
  hand: q.idx === seat ? q.hand.map((c) => c.uid) : q.hand.length, deck: q.deck.length, invest: q.invest.map((c) => c.uid), discard: q.discard.map((c) => c.uid), hazards: q.hazards.map((c) => c.uid),
  artifacts: q.artifacts.map((c) => c.uid), seeds: q.seeds.map((c) => c.uid), shorts: q.shorts.map((c) => c.uid) })).concat([g.turnNo, g.fates ? g.fates.length : 0, (g.fatesGone || []).map((c) => c.uid)]));

for (const kind of KINDS) for (const pair of PAIRS) for (let n = 0; n < GAMES; n++) {
  const seed = SEED + n, tag = `${kind} ${pair.join(' v ')} seed ${seed}`; T.games++;
  const log = [], bots = pair.map((_, i) => bot(kind, seed, i));
  const A = new Game({ players: pair.map((recipe, i) => ({ name: 'AB'[i], recipe, starter: null, policy: recording(bots[i], log, { hash: true }) })), seed }); await A.run();
  const stored = JSON.parse(JSON.stringify(log)), setup = { seed, seats: pair.map((recipe, i) => ({ name: 'AB'[i], recipe, starter: null, shape: shapeOf(bots[i]) })) };
  for (const seat of [0, 1]) { T.seats++;
    try {
      // the whole game, every frame, as this seat sees it; fingerprints checked against the game as first played
      const check = (g, e, i) => { if (stateHash(g) !== e.h) throw new Error(`marking seat ${seat} human changed the game before answer ${i}`); };
      const all = await replayFor({ Game, setup, log: stored, seat, everyFrame: true, check });
      if (!all.over || all.count !== stored.length) throw new Error('the replay did not reach the end');
      for (const f of all.frames) { const s = JSON.stringify(f); T.frames++; T.bytes += s.length; T.maxBytes = Math.max(T.maxBytes, s.length); T.kinds[f.kind] = (T.kinds[f.kind] || 0) + 1; }
      for (const l of all.game.lines) { const m = l.match(new RegExp(`\\] ${'AB'[1 - seat]} draws (\\S.*)$`)); if (m) throw new Error(`a log line names the rival's draw: "${l}"`); }
      // stop at a sample of the questions put to this seat, and look at the frame the seat would be sent
      const mine = stored.map((e, i) => (e.seat === seat ? i : -1)).filter((i) => i >= 0), rnd = makeRng(seed * 13 + seat + 1), picks = new Set();
      for (let k = 0; k < 12 && k < mine.length; k++) picks.add(mine[Math.floor(rnd() * mine.length)]);
      for (const cut of picks) { T.asks++;
        const r = await replayFor({ Game, setup, log: stored.slice(0, cut), seat, since: Math.max(0, cut - 1) });
        if (!r.pending || r.pending.seat !== seat || r.pending.ask !== stored[cut].ask) throw new Error(`cut at ${cut}: wrong question`);
        T.perReq.push(r.frames.length);
        const real = r.game, f = r.frames.at(-1); if (f.kind !== 'ask') throw new Error(`cut at ${cut}: the last frame is "${f.kind}"`);
        const wire = JSON.stringify(f), { g: v, extra } = rebuild(Game, JSON.parse(wire));
        // no leak: nothing this seat cannot see is in the frame by number
        const shownNow = new Set(Object.values(JSON.parse(wire).objs).filter((o) => o.c && o.d.uid != null).map((o) => o.d.uid));
        for (const q of real.players) if (q.idx !== seat) for (const c of q.hand) if (shownNow.has(c.uid) && !r.seen.has(c)) throw new Error(`cut at ${cut}: the rival's hand card ${c.key} is in the frame, and no Audit showed it`);
        const asked = new Set(), went = new Set(); (function walk(x, d) { if (!x || typeof x !== 'object' || went.has(x) || d > 3) return; went.add(x); if (x.uid != null) asked.add(x.uid); else if (!x.hand) Object.values(x).forEach((y) => walk(y, d + 1)); })(extra, 0);
        for (const q of real.players) for (const c of q.deck) if (shownNow.has(c.uid) && !asked.has(c.uid)) throw new Error(`cut at ${cut}: deck card ${c.key} is in the frame`);
        (real.fates || []).forEach((c, i) => { if (shownNow.has(c.uid) && !(i === 0 && real.foresees(real.players[seat]))) throw new Error(`cut at ${cut}: Market Report ${c.key} is in the frame`); });
        if (/"seed"|"rng"/.test(wire)) throw new Error(`cut at ${cut}: the frame mentions the seed or the dice`);
        // same table, same moves
        if (table(real, seat) !== table(v, seat)) throw new Error(`cut at ${cut}: the view's table differs from the real one`);
        if (stored[cut].ask === 'main') { T.mains++; const a = moves(real, real.players[seat]), b = moves(v, v.players[seat]); if (a !== b) throw new Error(`cut at ${cut}: legal moves differ\n    real ${a.slice(0, 300)}\n    view ${b.slice(0, 300)}`); }
      }
      T.ok++;
    } catch (err) { T.fail.push(`${tag} seat ${seat}: ${err.message}`); }
  }
}
const avg = (a) => (a.reduce((s, x) => s + x, 0) / Math.max(1, a.length));
console.log(`${T.games} games, each seen from both seats (${KINDS.join(', ')} bots; seeds ${SEED} to ${SEED + GAMES - 1})`);
console.log(`seats that passed every check: ${T.ok}/${T.seats}` + (T.fail.length ? `  FAILED ${T.fail.length}` : ''));
console.log(`questions looked at: ${T.asks} (${T.mains} main actions, legal moves compared)`);
console.log(`frames: ${T.frames} · ${(T.bytes / Math.max(1, T.frames) / 1024).toFixed(1)} KB each on average, ${(T.maxBytes / 1024).toFixed(1)} KB at most · ${avg(T.perReq).toFixed(1)} frames a request on average, ${Math.max(0, ...T.perReq)} at most`);
console.log('frame kinds: ' + Object.entries(T.kinds).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(' · '));
for (const f of T.fail.slice(0, 12)) console.log('  ✗ ' + f);
process.exit(T.fail.length ? 1 : 0);
