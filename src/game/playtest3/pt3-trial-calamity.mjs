#!/usr/bin/env node
// TRIAL (2026-12-19): DOES ATTACKING PAY? Sim only; reads the engine, changes nothing. General shuffle, two bots.
// The lingering Calamities (the conditions: Scandal, Tax Collector, The Inferno, Liquidity Trap) under four rules:
//   today · a Bonus play (free: one of each a turn, beside the turn's main play) · $10M cheaper · both
//   · a Bonus play, but one Calamity of any kind a turn (three conditions can otherwise land in a single turn)
// The card report's "win played" cannot answer this: the engine's bot plays a condition mostly on a rival who is ahead, so the
// players who play one are the players who were losing. So here one bot is set against another that differs only in this:
//   pacifist   never plays a condition (it keeps the frauds: Rug Pull, Quantum Hack, The Swindle)
//   stock      the engine's bot: plays one when its own sums say so
//   keen       plays one on its rival whenever it may
// "attacker wins" above 50% means that playing conditions is worth doing. Seats and who goes first alternate.
//   node pt3-trial-calamity.mjs --games 6000 [--case 0..3]
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const { Game, GreedyBot, byKey } = await import(pathToFileURL(path.join(HERE, 'pt3-sim.js')).href);
const ARGV = process.argv.slice(2), arg = (k, d) => { const i = ARGV.indexOf('--' + k); return i < 0 ? d : ARGV[i + 1]; };
const GAMES = +arg('games', 6000), ONLY = arg('case', null);
const COND = Object.values(byKey).filter((d) => d.type === 'hazard' && !d.hit).map((d) => d.key), isCond = (a) => a.t === 'play' && a.c.type === 'hazard' && !a.c.hit;
const WAS = Object.fromEntries(COND.map((k) => [k, { cost: byKey[k].cost, free: byKey[k].free }]));
const CASES = [['today', {}], ['a Bonus play', { free: true }], ['$10M cheaper', { off: 1 }], ['a Bonus play, $10M cheaper', { free: true, off: 1 }], ['a Bonus play, one Calamity a turn', { free: true, one: true }], ['a Bonus play, one Calamity a turn, $10M cheaper', { free: true, one: true, off: 1 }]];
let ONE = false;
const set = (o) => { for (const k of COND) { byKey[k].cost = Math.max(0, WAS[k].cost - (o.off || 0)); ONE = !!o.one; if (o.free) byKey[k].free = true; else if (WAS[k].free === undefined) delete byKey[k].free; else byKey[k].free = WAS[k].free; } };
// one player's view of what may be done, narrowed for the length of one choice
const narrowed = (g, p, keep, go) => { const real = g.legalActions; g.legalActions = function (q) { const A = real.call(this, q); return q === p ? A.filter(keep) : A; }; try { return go(); } finally { delete g.legalActions; } };
// one Calamity a turn (a fraud counts): once one has been played this turn, no other may be
class G extends Game { legalActions(p) { const A = super.legalActions(p); return ONE && this._cal === p.name + this.turnNo ? A.filter((a) => !(a.t === 'play' && a.c.type === 'hazard')) : A; } }
class Pacifist extends GreedyBot { main(g, p) { return narrowed(g, p, (a) => !isCond(a), () => super.main(g, p)); } }
class Keen extends GreedyBot { main(g, p) { const hit = g.legalActions(p).find(isCond); return hit || super.main(g, p); } }
const BOTS = { pacifist: Pacifist, stock: GreedyBot, keen: Keen };
async function match(A, B, seed0) { const R = { n: 0, aWon: 0, rounds: 0, first: 0, conds: [0, 0], most: 0 };
  for (let i = 0; i < GAMES; i++) { const players = [[A, 'A'], [B, 'B']].map(([k, name]) => ({ name, recipe: 'shuffle', starter: null, policy: new BOTS[k]() })); if (i % 2) players.push(players.shift());
    const g = new G({ players, seed: seed0 + i }); const first = g.players[0]; let turnKey = '', inTurn = 0;
    g.hooks = { onAction: (p, a, _b, ok) => { if (ok !== false && a.t === 'play' && a.c.type === 'hazard') g._cal = p.name + g.turnNo; if (ok === false || !isCond(a)) return; R.conds[p.name === 'A' ? 0 : 1]++; const k = p.name + g.turnNo; inTurn = k === turnKey ? inTurn + 1 : 1; turnKey = k; R.most = Math.max(R.most, inTurn); } };
    await g.run(); if (!g.winner) continue; R.n++; R.rounds += g.turnNo; if (g.winner.name === 'A') R.aWon++; if (g.winner === first) R.first++; }
  return R; }
console.log(`${GAMES} General shuffle games a row · the conditions: ${COND.map((k) => byKey[k].name + ' $' + WAS[k].cost * 10 + 'M').join(', ')}`);
for (const [ci, [label, o]] of CASES.entries()) { if (ONLY != null && +ONLY !== ci) continue; set(o); console.log(`\n${label.toUpperCase()}`);
  for (const [A, B] of [['stock', 'pacifist'], ['keen', 'pacifist'], ['keen', 'stock'], ['stock', 'stock']]) { const R = await match(A, B, 515100);
    const pc = (x) => (x / R.n * 100).toFixed(1), se = (Math.sqrt(0.25 / R.n) * 100).toFixed(1);
    console.log(`  ${(A + ' v ' + B).padEnd(18)} ${A === B ? 'first player wins ' + pc(R.first) + '%' : A + ' wins ' + pc(R.aWon) + '% (±' + se + ')'} · conditions a game ${(R.conds[0] / GAMES).toFixed(2)} v ${(R.conds[1] / GAMES).toFixed(2)} · most in one turn ${R.most} · rounds ${(R.rounds / R.n).toFixed(2)}`); } }
set({});
