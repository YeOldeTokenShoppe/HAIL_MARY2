#!/usr/bin/env node
// TRIAL (2026-12-19): DOES BOT USE LIMIT ORDER? Sim only; reads the engine, changes nothing. General shuffle, two bots.
// The card report shows Limit Order "played 0%". It counts playCard, and a Limit Order is not played that way: it is spent on an
// offer, inside the sale (pt3-sim.js: useLimit). So this counts the fills themselves, and tries the bot holding out for a worse offer.
//   node pt3-trial-limit.mjs --games 12000
import { Game, GreedyBot, RULES } from './pt3-sim.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }; const GAMES = +arg('games', 12000);
class G extends Game { async draw(p, silent) { const c = await super.draw(p, silent); if (c && p.hand.includes(c) && c.limit) p._lim = true; return c; } }
// Part 2 (Michelle: "yes, let's test it at 25M over"): the fill pays more than the price (rules.limitBonus).
const CASES = [['the bot today: on any offer under the price', null], ['only on $50M under or worse', -50], ['only on $100M under', -100], ['fills at $25M over the price', null, 25], ['fills at $50M over the price', null, 50], ['fills at $75M over the price', null, 75]];
for (const [label, floor, over = 0] of CASES) { class B extends GreedyBot { useLimit(g, p, a, o) { return super.useLimit(g, p, a, o) && (floor == null || o.dice <= floor); } }
  const R = { held: 0, heldWon: 0, used: 0, gain: 0, fills: 0, by: {} };
  for (let i = 0; i < GAMES; i++) { const players = [0, 1].map((j) => ({ name: 'AB'[j], recipe: 'shuffle', starter: null, policy: new B() })); if (i % 2) players.push(players.shift());
    const g = new G({ players, seed: 626200 + i, rules: { ...RULES, limitBonus: over } }); await g.run();
    for (const p of g.players) { if (!p._lim) continue; R.held++; if (g.winner === p) R.heldWon++; if (p.stats.limits) { R.used++; R.fills += p.stats.limits; R.gain += p.stats.limitGain || 0; } } }
  console.log(`${label.padEnd(46)} held it ${R.held} · used it ${(R.used / R.held * 100).toFixed(0)}% · gained $${(R.gain / Math.max(1, R.fills)).toFixed(0)}M a fill · holder wins ${(R.heldWon / R.held * 100).toFixed(1)}% (±${(Math.sqrt(0.25 / R.held) * 100).toFixed(1)})`); }
