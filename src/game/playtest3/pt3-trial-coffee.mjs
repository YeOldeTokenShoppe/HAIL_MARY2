#!/usr/bin/env node
// TRIAL (2026-12-19): A COFFEE YOU CAN ACT ON. Michelle: the Coffee "doesn't seem actionable compared to the energy drink that definitely gives me
// an instant payoff". rules.coffeeBury: having read the next Market Report, the drinker may put it at the bottom of the Market deck.
// Each line: a player who always presses Coffee against one who always presses RL80 Energy (same Traders, seats swapped), and how often
// each player's Coffee buried a report; then the usual table (both bots choosing for themselves), each of the eight against The Octobot.
//   node pt3-trial-coffee.mjs [--games 8000]
import { Game, GreedyBot, ROSTER, RULES } from './pt3-sim.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const GAMES = +arg('games', 8000), pct = (a, b) => (100 * a / b).toFixed(1) + '%';
class Wants extends GreedyBot { constructor(k) { super(); this.k = k; } picks(g, p) { return this.k; } }
for (const bury of [false, true]) { RULES.coffeeBury = bury;
  let n = 0, cw = 0, buried = 0, coffees = 0;
  for (let i = 0; i < GAMES; i++) { const a = ROSTER.shuffle[i % 8], b = ROSTER.shuffle[(i * 3 + 1) % 8 === i % 8 ? (i + 1) % 8 : (i * 3 + 1) % 8];
    const players = [{ name: 'C', recipe: 'shuffle', starter: a, policy: new Wants('coffee') }, { name: 'E', recipe: 'shuffle', starter: b, policy: new Wants('energy') }]; if (i % 2) players.push(players.shift());
    const g = new Game({ players, seed: 1 + i }), r = await g.run(); if (!r.winner) continue; n++; if (g.winner.name === 'C') cw++;
    const C = g.players.find((q) => q.name === 'C'); buried += C.stats.fateBuried || 0; coffees += C.stats.coffeeDraws || 0; }
  let m = 0, w = 0; for (let i = 0; i < GAMES; i++) { const a = ROSTER.shuffle[i % 8];
    const players = [{ name: 'A', recipe: 'shuffle', starter: a, policy: new GreedyBot() }, { name: 'B', recipe: 'shuffle', starter: ROSTER.house, policy: new GreedyBot() }]; if ((i >> 3) % 2) players.push(players.shift());
    const g = new Game({ players, seed: 1 + i }), r = await g.run(); if (!r.winner) continue; m++; if (g.winner.name === 'A') w++; }
  console.log(`bury ${bury ? 'on ' : 'off'}: Coffee-only beats Energy-only ${pct(cw, n)} · Coffees ${(coffees / n).toFixed(2)} a game, ${coffees ? pct(buried, coffees) : '-'} of them buried a report · Traders v Octobot ${pct(w, m)}`); }
