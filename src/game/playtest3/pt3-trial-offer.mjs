#!/usr/bin/env node
// TRIAL (2026-11-30): THE SALE DIE AS AN OFFER (rules.sellRoll.offer in pt3-sim.js). Sim only. Roll the d8 when you go to sell: that
// is the market's price for this Asset this turn. Take it, or hold (the Asset stays; your sale for the turn is spent).
// Habits: take (always sells) · noloss (holds any offer under the printed price) · nobad (holds only the worst face or two:
// under `floor` $M below the printed price). All of them take an offer that wins the game. Each line: the habit as B against `take` as A.
// --shop: holding does not spend the turn's sale; you may ask for an offer on another Asset (one offer an Asset a turn).
//   node pt3-trial-offer.mjs --games 2000 [--shop]
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); const { Game, GreedyBot, RULES } = await import(pathToFileURL(path.join(HERE, 'pt3-sim.js')).href);
const ARGV = process.argv.slice(2); const GAMES = +(ARGV[ARGV.indexOf('--games') + 1] || 2000);
class Bot extends GreedyBot { constructor(m, floor) { super(); this.m = m; this.floor = floor; }
  takeOffer(g, p, a, o) { if (this.m === 'take' || p.cash + o.price >= g.winAt) return true; return this.m === 'noloss' ? o.dice >= 0 : o.dice > -this.floor; } }
const TABLES = [['mild  -50 -25 0 0 0 0 +25 +50', { flat: [-50, -25, 0, 0, 0, 0, 25, 50] }, 50], ['wide  -100 -50 -25 0 0 +25 +50 +100', { flat: [-100, -50, -25, 0, 0, 25, 50, 100] }, 100], ['boom or bust  x0 x0.5 x1 x1 x1 x1 x1.5 x2', { mult: [0, 0.5, 1, 1, 1, 1, 1.5, 2] }, 60]];
async function run(sellRoll, ma, mb, floor) { const R = { won: 0, B: 0, rounds: 0, comeback: 0, lucky: 0, decided: 0, held: 0, offers: 0 };
  for (let i = 0; i < GAMES; i++) { const recs = i & 2 ? ['degen', 'devotion'] : ['devotion', 'degen'];
    const players = [['A', ma], ['B', mb]].map(([name, m], j) => ({ name, recipe: recs[j], starter: null, policy: new Bot(m, floor) })); if (i % 2) players.push(players.shift());
    const g = new Game({ players, seed: 818100 + i, rules: { ...RULES, sellRoll } }); let lead = null, at3 = null;
    g.hooks = { onFate: () => { const [a, b] = g.players; lead = a.cash === b.cash ? lead : a.cash > b.cash ? a : b; if (g.turnNo === 4) at3 = lead; } };
    await g.run(); if (!g.winner) continue; R.won++; R.rounds += g.turnNo; if (g.winner.name === 'B') R.B++; if (at3 && at3 !== g.winner) R.comeback++;
    const w = g.winner, l = g.players.find((q) => q !== w), lw = w.stats.sellLuck || 0, ll = l.stats.sellLuck || 0; if (lw !== ll) { R.decided++; if (lw > ll) R.lucky++; }
    const b = g.players.find((q) => q.name === 'B'); R.held += b.stats.offersHeld || 0; R.offers += b.stats.offers || 0; }
  return R; }
console.log(`${GAMES} games a line. B's habit against a rival who always takes the offer.`);
for (const [label, T, floor] of TABLES) { console.log('-- ' + label);
  for (const [m, extra, note] of [['take', {}, ''], ['noloss', {}, ''], ['nobad', {}, ` (holds at -$${floor}M or worse)`], ['nobad', { twice: 4 }, ' + Logos 4 rolls two, keeps the better']]) { const sr = { ...T, offer: true, shop: ARGV.includes('--shop'), ...extra }, r = await run(sr, 'take', m, floor), both = await run(sr, m, m, floor);
    console.log(`   ${(m + note).padEnd(52)} B wins ${(r.B / r.won * 100).toFixed(1)}% · holds ${(r.held / r.offers * 100).toFixed(0)}% of offers (${(r.held / GAMES).toFixed(1)} a game) · if both play this way: rounds ${(both.rounds / both.won).toFixed(2)} · comebacks ${(both.comeback / both.won * 100).toFixed(0)}% · luckier wins ${(both.lucky / both.decided * 100).toFixed(0)}%`); } }
