#!/usr/bin/env node
// ONLINE PLAY, step 1: THE REPLAY PROOF (2026-12-17). Reads the engine, changes nothing.
// Can a game be rebuilt from its seed and the answers its players gave? For each seed and each pairing of decks:
//   1  play bot against bot with a recorder round each policy (pt3-net.js: recording), every answer encoded as the server would store it
//   2  send the log through JSON, as the database would
//   3  play it back into a fresh game whose seats only read the log (replayPolicy); before every answer the two games' fingerprints
//      must match (stateHash), and at the end the results must be the same
//   4  cut the log at a random point and play it back: the engine must stop there, asking the seat and the question that came next
// It also reports what the answers looked like (how many main actions were straight off legalActions, how many added something,
// how many were not on the list at all) and how long a full replay takes, which is what every server request will cost.
//   node pt3-net-test.mjs [--games 1000] [--seed 1] [--bots greedy|random|both] [--decks all|devotion,degen|shuffle,shuffle]
import { Game, GreedyBot, RandomBot, makeRng } from './pt3-sim.js';
import { recording, replayPolicy, shapeOf, stateHash, NeedAnswer } from './pt3-net.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const GAMES = +arg('games', 1000), SEED = +arg('seed', 1), BOTS = arg('bots', 'both'), DECKS = arg('decks', 'all');
const PAIRS = DECKS === 'all' ? [['devotion', 'degen'], ['degen', 'devotion'], ['shuffle', 'shuffle']] : [DECKS.split(',')];
const KINDS = BOTS === 'both' ? ['greedy', 'random'] : [BOTS];
const bot = (kind, seed, i) => (kind === 'random' ? new RandomBot(makeRng(seed * 31 + i)) : new GreedyBot());
const seats = (pair, policies) => pair.map((recipe, i) => ({ name: 'AB'[i], recipe, starter: null, policy: policies[i] }));

const T = { games: 0, answers: 0, ok: 0, fail: [], stops: 0, stopFail: [], ms: [], kinds: {}, loose: 0, maxAnswers: 0, noWin: 0 };
for (const kind of KINDS) for (const pair of PAIRS) for (let n = 0; n < GAMES; n++) {
  const seed = SEED + n, tag = `${kind} ${pair.join(' v ')} seed ${seed}`; T.games++;
  // 1: the game as played, recorded
  const log = [], stats = { kinds: T.kinds }, bots = pair.map((_, i) => bot(kind, seed, i)), shapes = bots.map(shapeOf);
  const A = new Game({ players: seats(pair, bots.map((b) => recording(b, log, { hash: true, stats }))), seed });
  const ra = await A.run(); T.loose += stats.loose || 0; T.answers += log.length; T.maxAnswers = Math.max(T.maxAnswers, log.length); if (!ra.winner) T.noWin++;
  // 2: through JSON
  const stored = JSON.parse(JSON.stringify(log));
  // 3: played back
  try {
    const tape = { log: stored, i: 0, check: (g, e, i) => { const h = stateHash(g); if (h !== e.h) throw new Error(`fingerprints differ before answer ${i} (seat ${e.seat} "${e.ask}")`); } };
    const B = new Game({ players: seats(pair, shapes.map((s) => replayPolicy(s, tape))), seed });
    const t0 = performance.now(); const rb = await B.run(); T.ms.push(performance.now() - t0);
    if (tape.i !== stored.length) throw new Error(`the replay used ${tape.i} of ${stored.length} answers`);
    if (JSON.stringify(ra) !== JSON.stringify(rb)) throw new Error('the results differ');
    if (stateHash(A) !== stateHash(B)) throw new Error('the final fingerprints differ');
    T.ok++;
  } catch (err) { T.fail.push(`${tag}: ${err.message}`); continue; }
  // 4: stopped at a question
  if (stored.length) { const cut = Math.floor(makeRng(seed * 7 + 3)() * stored.length), next = stored[cut];
    const tape = { log: stored.slice(0, cut), i: 0 }; const C = new Game({ players: seats(pair, shapes.map((s) => replayPolicy(s, tape))), seed });
    try { await C.run(); T.stopFail.push(`${tag}: cut at ${cut}, the engine ran to the end`); }
    catch (err) { if (err instanceof NeedAnswer && err.seat === next.seat && err.ask === next.ask) T.stops++; else T.stopFail.push(`${tag}: cut at ${cut}, wanted seat ${next.seat} "${next.ask}", got ${err.message}`); } }
}
const sorted = [...T.ms].sort((a, b) => a - b), at = (q) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] : 0);
console.log(`${T.games} games (${KINDS.join(', ')} bots; ${PAIRS.map((p) => p.join(' v ')).join(', ')}; seeds ${SEED} to ${SEED + GAMES - 1})`);
console.log(`replayed to the same game: ${T.ok}/${T.games}` + (T.fail.length ? `  FAILED ${T.fail.length}` : ''));
console.log(`stopped at the right question: ${T.stops}/${T.ok}` + (T.stopFail.length ? `  FAILED ${T.stopFail.length}` : ''));
console.log(`answers a game: ${(T.answers / Math.max(1, T.games)).toFixed(0)} on average, ${T.maxAnswers} at most · games with no winner: ${T.noWin}`);
console.log(`a full replay: ${at(0.5).toFixed(1)} ms median, ${at(0.99).toFixed(1)} ms at the 99th percentile, ${(sorted.at(-1) || 0).toFixed(1)} ms at worst`);
const K = Object.entries(T.kinds).sort((a, b) => b[1] - a[1]), main = K.filter(([k]) => k.startsWith('main:')), mainN = main.reduce((s, [, n]) => s + n, 0);
console.log(`main actions: ${mainN}` + main.map(([k, n]) => `\n  ${k.slice(5).padEnd(34)} ${String(n).padStart(8)}  ${(n / mainN * 100).toFixed(2)}%`).join(''));
console.log('other questions:' + K.filter(([k]) => !k.startsWith('main:')).map(([k, n]) => `\n  ${k.padEnd(34)} ${String(n).padStart(8)}`).join(''));
console.log(`objects sent as a copy (should be 0): ${T.loose}`);
for (const f of [...T.fail, ...T.stopFail].slice(0, 12)) console.log('  ✗ ' + f);
process.exit(T.fail.length || T.stopFail.length ? 1 : 0);
