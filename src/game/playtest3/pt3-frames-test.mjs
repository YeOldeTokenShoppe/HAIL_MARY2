#!/usr/bin/env node
// ONLINE PLAY, step 4 (the part with no screen): A WHOLE GAME BY FRAMES (2026-12-17). Reads the engine, changes nothing.
// The table's side of an online game is pt3-net.js: frameDriver, fed by a server (here the stand-in, standInServer, which is what
// the routes will do). This plays whole games that way with a bot in the person's chair: the bot sees only the view it is sent,
// laid over one copy of the game that is updated in place, and its answers go back encoded, as the table's will.
// The same seed is also played the old way, both bots on one real game. If the views, the in-place updates, the encoding and
// the server's loop are all faithful, the bot in the chair makes the same choices and the two games end the same.
//   node pt3-frames-test.mjs [--games 100] [--seed 1]
import { Game, GreedyBot } from './pt3-sim.js';
import { shapeOf, standInServer, frameDriver, stateHash } from './pt3-net.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const GAMES = +arg('games', 100), SEED = +arg('seed', 1);
const PAIRS = [['devotion', 'degen'], ['degen', 'devotion'], ['shuffle', 'shuffle']];
const person = () => Object.assign(new GreedyBot(), { human: true }); // a bot, marked as the table marks a person
const T = { n: 0, ok: 0, fail: [], ms: [], moves: 0, ids: 0 };
for (const pair of PAIRS) for (const chair of [0, 1]) for (let n = 0; n < GAMES; n++) {
  const seed = SEED + n, tag = `${pair.join(' v ')} seed ${seed}, the person in seat ${chair}`; T.n++;
  const seats = (pol) => pair.map((recipe, i) => ({ name: 'AB'[i], recipe, starter: null, policy: pol(i) }));
  const direct = new Game({ players: seats((i) => (i === chair ? person() : new GreedyBot())), seed }); const want = await direct.run();
  try {
    const setup = { seed, seats: pair.map((recipe, i) => ({ name: 'AB'[i], recipe, starter: null, shape: shapeOf(i === chair ? person() : new GreedyBot()) })) };
    const server = standInServer({ Game, setup, bots: { [1 - chair]: new GreedyBot() } }), driver = frameDriver({ Game, server, seat: chair });
    const t0 = performance.now(); const g = await driver.deal(), me = g.players[chair], rival = g.players[1 - chair]; let hooked = 0;
    g.hooks = { render: () => { hooked++; if (g.players[chair] !== me || g.players[1 - chair] !== rival) throw new Error('a seat became a different object'); }, beforeAction: () => ({ cash: g.players.map((q) => q.cash) }), onAction: (p, a, before) => { if (!before || !before.cash) throw new Error('onAction did not get the table\'s own "before"'); } };
    const got = await driver.run(new GreedyBot()); T.ms.push((performance.now() - t0) / Math.max(1, server.count)); T.moves += server.count;
    if (!hooked) throw new Error('no render frame reached the table');
    if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`the games ended differently\n    direct ${JSON.stringify(want).slice(0, 200)}\n    frames ${JSON.stringify(got).slice(0, 200)}`);
    if (rival.hand.some((c) => !c.hidden) && !g.lines.some((l) => /audit/i.test(l))) throw new Error('the table holds a rival hand card face up at the end');
    T.ok++;
  } catch (err) { T.fail.push(`${tag}: ${err.message}`); }
}
const sorted = [...T.ms].sort((a, b) => a - b);
console.log(`${T.n} games by frames, a bot in the person's chair (each deck pairing, each seat; seeds ${SEED} to ${SEED + GAMES - 1})`);
console.log(`ended exactly as the same seed played directly: ${T.ok}/${T.n}` + (T.fail.length ? `  FAILED ${T.fail.length}` : ''));
console.log(`answers: ${T.moves} · server time an answer (replays, views, the Bot's replies): ${(sorted[Math.floor(sorted.length / 2)] || 0).toFixed(1)} ms median, ${(sorted.at(-1) || 0).toFixed(1)} ms at worst`);
for (const f of T.fail.slice(0, 10)) console.log('  ✗ ' + f);
process.exit(T.fail.length ? 1 : 0);
