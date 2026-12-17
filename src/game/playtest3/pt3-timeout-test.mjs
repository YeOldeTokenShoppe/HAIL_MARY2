#!/usr/bin/env node
// ONLINE PLAY, step 6: THE ANSWER GIVEN FOR AN ABSENT PLAYER (2026-12-17). Reads the engine, changes nothing.
// When a player's time runs out the server answers for them (pt3-net.js: defaultAnswer): end the turn, say no, let go of the newest
// card. This plays games in which one seat is never there, every one of its answers the default, against a bot. Each default
// must be an answer the server's own check allows (answerAllowed), the engine must take it, and the game must still reach its end.
//   node pt3-timeout-test.mjs [--games 200] [--seed 1]
import { Game, GreedyBot } from './pt3-sim.js';
import { defaultAnswer, answerAllowed, decodeAnswer, shapeOf } from './pt3-net.js';
import { readFileSync } from 'node:fs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const GAMES = +arg('games', 200), SEED = +arg('seed', 1);
const human = JSON.parse(readFileSync(new URL('./pt3-online.gen.json', import.meta.url), 'utf8')).human; // a person's seat answers these questions
const T = { n: 0, ok: 0, fail: [], asks: {}, wonByAbsent: 0, turns: [] };
for (const absent of [0, 1]) for (let n = 0; n < GAMES; n++) {
  const seed = SEED + n; T.n++;
  const gone = { human: true }; for (const ask of human.asks) gone[ask] = (g, p, ...args) => { const v = defaultAnswer(g, p, ask, args); answerAllowed(g, p, ask, args, v); T.asks[ask] = (T.asks[ask] || 0) + 1; return decodeAnswer(g, p, ask, args, v); };
  try { const g = new Game({ players: [0, 1].map((i) => ({ name: 'AB'[i], recipe: 'shuffle', starter: null, policy: i === absent ? gone : new GreedyBot() })), seed });
    const r = await g.run(); if (!r.winner) throw new Error(`no winner after ${r.turns} rounds`); if (r.winnerIdx === absent) T.wonByAbsent++; T.turns.push(r.turns); T.ok++;
  } catch (err) { T.fail.push(`seed ${seed}, seat ${absent} absent: ${err.message}`); }
}
console.log(`${T.n} games with one seat never answering (General shuffle; seeds ${SEED} to ${SEED + GAMES - 1}; the questions a person's seat is asked: ${shapeOf(human).asks.length ? '' : ''}${human.asks.length})`);
console.log(`reached the end with every default allowed and taken: ${T.ok}/${T.n}` + (T.fail.length ? `  FAILED ${T.fail.length}` : ''));
console.log(`rounds: ${(T.turns.reduce((s, x) => s + x, 0) / Math.max(1, T.turns.length)).toFixed(1)} on average, ${Math.max(0, ...T.turns)} at most · won by the absent seat: ${T.wonByAbsent}`);
console.log('defaults given: ' + Object.entries(T.asks).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(' · '));
for (const f of T.fail.slice(0, 10)) console.log('  ✗ ' + f);
process.exit(T.fail.length ? 1 : 0);
